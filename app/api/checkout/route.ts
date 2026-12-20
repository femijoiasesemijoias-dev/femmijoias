import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const CheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid("ID de produto inválido."),
        quantity: z.number().int().positive().max(99, "Quantidade máxima é 99 por item."),
      })
    )
    .min(1, "O carrinho está vazio.")
    .max(50, "Muitos itens no carrinho."),
  email: z.string().email("E-mail inválido.").max(254).toLowerCase().trim(),
  couponCode: z.string().max(30).trim().optional(),
  shippingPrice: z.number().min(0).optional().default(0),
  paymentMethod: z.enum(["pix", "card"]).optional().default("pix"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CheckoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { items, email, couponCode, shippingPrice, paymentMethod } = parsed.data;

    // Busca os produtos correspondentes no banco para validação de preços
    const productIds = items.map((i: any) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds }
      }
    });

    if (dbProducts.length === 0) {
      return NextResponse.json({ error: "Nenhum produto correspondente foi encontrado." }, { status: 404 });
    }

    // Calcula o subtotal e estrutura itens de pedido
    let subtotal = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = dbProducts.find((p) => p.id === item.productId);
      if (!product) continue;
      
      const itemPrice = product.price;
      subtotal += itemPrice * item.quantity;

      orderItemsData.push({
        productId: product.id,
        quantity: item.quantity,
        price: itemPrice,
      });
    }

    // Aplica cupom de desconto se fornecido (normalizado em maiúsculas)
    let discountPercent = 0;
    const normalizedCoupon = couponCode ? couponCode.toUpperCase().trim() : undefined;
    if (normalizedCoupon) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: normalizedCoupon }
      });
      if (coupon && coupon.isActive && new Date(coupon.expiresAt) > new Date()) {
        discountPercent = coupon.discountPercent;
      } else {
        // Fallback para cupom ativo nas configurações da loja
        const activeSetting = await prisma.siteSetting.findUnique({
          where: { key: "active_coupon" },
        });
        const discountSetting = await prisma.siteSetting.findUnique({
          where: { key: "coupon_discount" },
        });
        const configuredCode = (activeSetting?.value || "BEMVINDA10").toUpperCase().trim();
        if (normalizedCoupon === configuredCode) {
          discountPercent = Number(discountSetting?.value) || 10;
        }
      }
    }

    const afterCoupon = subtotal * (1 - discountPercent / 100);
    // Desconto comercial padrão de 5% no PIX validado no servidor
    const pixDiscountPercent = paymentMethod === "pix" ? 5 : 0;
    const afterPix = afterCoupon * (1 - pixDiscountPercent / 100);
    const totalAmount = Number((afterPix + (shippingPrice ?? 0)).toFixed(2));

    // Cria o pedido no banco de dados via Prisma com status PENDING
    const order = await prisma.order.create({
      data: {
        totalAmount,
        couponCode: normalizedCoupon || null,
        status: "PENDING",
        shippingPrice: shippingPrice ?? 0,
        paymentMethod: paymentMethod ?? "pix",
        items: {
          create: orderItemsData,
        },
      } as any, // Campos novos adicion. na migração Sprint 1.2; remover cast após npx prisma generate
    });

    // TODO Sprint 2.1: Chamar Asaas aqui para gerar PIX dinâmico real
    // const pixData = await createPixCharge(order, email);
    // await prisma.order.update({ where: { id: order.id }, data: { paymentId: pixData.paymentId, pixCopyPaste: pixData.pixCopyPaste, pixExpiresAt: pixData.expiresAt }});

    const checkoutUrl = `/checkout/payment?orderId=${order.id}&amount=${totalAmount}`;

    // Simulação rica de envio de e-mail de confirmação de pedido
    console.log(`
=========================================
📧 [E-MAIL SIMULADO - NOVO PEDIDO FEMMI]
Destinatário: ${email}
Assunto: Pedido Recebido com Sucesso! | FEMMI Joias #ID:${order.id}
-----------------------------------------
Olá!

Recebemos o seu pedido em nosso ateliê com sucesso.
Aqui estão os detalhes do seu pedido:

📦 Nº do Pedido: ${order.id}
💰 Valor Total: R$ ${totalAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
🔗 Link de Pagamento: ${checkoutUrl}

Estamos preparando o envio das suas joias autorais com muito carinho.
Obrigado por escolher a FEMMI!
=========================================
    `);

    return NextResponse.json({
      orderId: order.id,
      totalAmount,
      checkoutUrl,
    });
  } catch (error) {
    console.error("Erro na rota /api/checkout:", error);
    return NextResponse.json({ error: "Erro interno no servidor ao processar checkout." }, { status: 500 });
  }
}
