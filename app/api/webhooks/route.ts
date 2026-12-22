import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { validateAsaasWebhook } from "@/lib/payment";
import { createShippingLabel } from "@/lib/shipping";
import { sendCapiEvent } from "@/lib/metaCapi";

export async function POST(req: Request) {
  try {
    // ── 1. Validação de segurança do webhook ──────────────────────────────
    // O Asaas envia o token configurado no header "asaas-access-token"
    const webhookToken = req.headers.get("asaas-access-token");

    // Só valida a assinatura se o token de webhook estiver configurado no .env
    if ((process.env.ASAAS_WEBHOOK_TOKEN || process.env.ASAAS_WEBHOOK) && !validateAsaasWebhook(webhookToken)) {
      console.warn("[Webhook] Requisição rejeitada: token inválido.");
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const body = await req.json();

    // ── 2. Normaliza o evento (suporta formato Asaas e formato de teste interno) ──
    let event: string;
    let orderId: string;

    if (body.event && body.payment) {
      // Formato real do Asaas: { event: "PAYMENT_RECEIVED", payment: { externalReference: "...", ... } }
      event = body.event;
      orderId = body.payment?.externalReference ?? "";
    } else if (body.event === "payment.success" && body.data?.orderId) {
      // Formato de teste interno (compatibilidade retroativa)
      event = "PAYMENT_RECEIVED";
      orderId = body.data.orderId;
    } else {
      return NextResponse.json(
        { error: "Evento inválido ou dados de pedido ausentes." },
        { status: 400 }
      );
    }

    // Processa apenas eventos de pagamento confirmado
    const PAID_EVENTS = ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED", "payment.success"];
    if (!PAID_EVENTS.includes(event)) {
      console.log(`[Webhook] Evento '${event}' recebido mas não processado.`);
      return NextResponse.json({ success: true, message: "Evento ignorado." });
    }

    if (!orderId) {
      return NextResponse.json({ error: "ID do pedido não encontrado." }, { status: 400 });
    }

    // ── 3. Busca o pedido ─────────────────────────────────────────────────
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: true, // Cast as any abaixo cobre os novos campos (weightGrams etc.)
          },
        },
      },
    }) as any;

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    // Idempotência: evita reprocessamento
    if (order.status === "PAID") {
      return NextResponse.json({ success: true, message: "Pedido já consta como pago." });
    }

    // ── 4. Transação atômica: atualiza status + decrementa estoque ────────
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: "PAID" },
      });

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    });

    // ── 5. Emissão de etiqueta de frete (Melhor Envio) ────────────────────
    // Só tenta emitir se o token do Melhor Envio estiver configurado
    if (process.env.MELHOR_ENVIO_TOKEN && order.items.length > 0) {
      try {
        const shippingProducts = order.items.map((item: any) => ({
          weightGrams: item.product.weightGrams,
          heightCm: item.product.heightCm,
          widthCm: item.product.widthCm,
          lengthCm: item.product.lengthCm,
          quantity: item.quantity,
        }));

        // Usa os dados reais de entrega salvos no pedido (com fallback seguro)
        const buyerAddress = {
          name: order.customerName || "Cliente FEMMI",
          email: order.customerEmail || "contato@femmijoias.com.br",
          zipcode: order.shippingZipcode || "70040010",
          address: order.shippingAddress || "Endereço a confirmar",
          number: order.shippingNumber || "S/N",
          city: order.shippingCity || "Brasília",
          state: order.shippingState || "DF",
        };

        const label = await createShippingLabel(order as any, buyerAddress, shippingProducts);

        await prisma.order.update({
          where: { id: orderId },
          data: {
            trackingCode: label.trackingCode,
          } as any, // Campos novos adicionados na migração Sprint 1.2
        });

        console.log(`[Webhook] Etiqueta emitida para pedido ${orderId}: ${label.trackingCode}`);
      } catch (shippingErr) {
        // Não bloqueia o fluxo se a emissão falhar — será retentada manualmente
        console.error("[Webhook] Erro ao emitir etiqueta Melhor Envio:", shippingErr);
      }
    }

    // ── 6. Meta CAPI — Evento de Purchase ────────────────────────────────
    try {
      await sendCapiEvent(
        {
          eventName: "Purchase",
          eventId: `purchase-${orderId}`,
          orderId,
          value: order.totalAmount,
          currency: "BRL",
        },
        req
      );
    } catch (capiErr) {
      console.error("[Webhook] Erro ao enviar evento CAPI Purchase:", capiErr);
    }

    return NextResponse.json({
      success: true,
      message: "Webhook processado com sucesso. Pedido pago, estoque decrementado.",
    });
  } catch (error) {
    console.error("Erro na rota /api/webhooks:", error);
    return NextResponse.json(
      { error: "Erro interno no servidor ao processar webhook." },
      { status: 500 }
    );
  }
}
