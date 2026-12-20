/**
 * /api/cron/post-sale — Régua de Pós-Venda Inteligente
 *
 * Chamada diariamente via Vercel Crons.
 * Busca pedidos entregues há exatamente 7 dias e envia um e-mail de
 * pós-venda gerado por IA com feedback + sugestão de produto complementar (upsell).
 */

import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  // ── Proteção por token secreto ───────────────────────────────────────────
  const authHeader = req.headers.get("authorization");
  if (!authHeader || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    // ── 1. Busca pedidos entregues há 7 dias sem e-mail de pós-venda ─────
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);

    const deliveredOrders = await (prisma.order.findMany as any)({
      where: {
        status: "DELIVERED",
        postSaleSent: false,
        deliveredAt: {
          gte: eightDaysAgo, // Entregues entre 7 e 8 dias atrás (janela de 24h)
          lte: sevenDaysAgo,
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, price: true, category: { select: { name: true } } },
            },
          },
        },
        user: { select: { name: true, email: true } },
      },
      take: 30,
    });

    if (deliveredOrders.length === 0) {
      return NextResponse.json({ success: true, processed: 0, message: "Nenhum pedido para pós-venda." });
    }

    // ── 2. Busca um produto de upsell do catálogo ─────────────────────────
    const upsellProduct = await prisma.product.findFirst({
      where: { isFeatured: true, stock: { gt: 0 } },
      select: { name: true, price: true },
    });

    let processed = 0;

    for (const order of deliveredOrders) {
      try {
        const productNames = order.items.map((i: any) => i.product.name).join(", ");
        const customerName = (order as any).user?.name ?? "cliente";
        const upsellName = upsellProduct?.name ?? "nossa nova coleção";
        const upsellPrice = upsellProduct?.price
          ? `R$ ${upsellProduct.price.toFixed(2)}`
          : "";

        // ── 3. Gera e-mail de pós-venda com IA ───────────────────────────
        let emailBody = "";

        if (process.env.OPENAI_API_KEY) {
          const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            max_tokens: 350,
            messages: [
              {
                role: "system",
                content: `Você é a FEMMI, consultora de semijoias premium. 
Escreva um e-mail pós-venda elegante e sofisticado.
Tom: caloroso, exclusivo, premium.
Máximo 3 parágrafos curtos.
Estrutura: 1) agradecimento e pergunta sobre a experiência, 2) sugestão de produto complementar, 3) CTA.`,
              },
              {
                role: "user",
                content: `A cliente ${customerName} comprou: ${productNames} há 7 dias.
Sugira como produto complementar: "${upsellName}" (${upsellPrice}).
Escreva o e-mail de pós-venda com upsell.`,
              },
            ],
          });
          emailBody = completion.choices[0]?.message?.content ?? "";
        } else {
          emailBody = `Olá, ${customerName}! Esperamos que você esteja amando suas peças FEMMI Joias!
Como está sendo a experiência com seus novos tesouros?
Que tal completar seu conjunto com ${upsellName}? Uma peça que combina perfeitamente com sua escolha anterior!
💎 Acesse femmijoias.com.br e use BEMVINDA10 para 10% OFF.`;
        }

        // ── 4. Envia o e-mail (simulado — TODO: integrar Resend) ──────────
        const recipientEmail = order.user?.email ?? "cliente@femmijoias.com.br";

        console.log(`
==========================================
📧 [E-MAIL PÓS-VENDA — 7 DIAS]
Para: ${recipientEmail}
Assunto: Como estão suas joias FEMMI? 💎 Temos uma surpresa para você
------------------------------------------
${emailBody}
------------------------------------------
Pedido: #${order.id}
==========================================
        `);

        // TODO: Integrar Resend aqui (mesmo padrão do recover-carts)

        // ── 5. Marca pós-venda como enviado ──────────────────────────────
        await (prisma.order.update as any)({
          where: { id: order.id },
          data: { postSaleSent: true },
        });

        processed++;
      } catch (orderErr) {
        console.error(`[Cron Post-Sale] Erro no pedido ${order.id}:`, orderErr);
      }
    }

    return NextResponse.json({
      success: true,
      processed,
      message: `${processed} e-mail(s) de pós-venda enviado(s).`,
    });
  } catch (error) {
    console.error("[Cron Post-Sale] Erro geral:", error);
    return NextResponse.json(
      { error: "Erro interno no cron de pós-venda." },
      { status: 500 }
    );
  }
}
