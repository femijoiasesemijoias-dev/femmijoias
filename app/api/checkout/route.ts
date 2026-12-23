import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { createPixCharge, createCardCheckoutCharge } from "@/lib/payment";
import { calculateCardInstallment } from "@/lib/product-utils";

const CheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "ID de produto inválido."),
        quantity: z
          .number()
          .int()
          .positive()
          .max(99, "Quantidade máxima é 99 por item."),
      })
    )
    .min(1, "O carrinho está vazio.")
    .max(50, "Muitos itens no carrinho."),
  name: z.string().trim().min(2).max(120).optional(),
  cpf: z.string().trim().max(20).optional(),
  email: z.string().email("E-mail inválido.").max(254).toLowerCase().trim(),
  phone: z.string().trim().max(30).optional(),
  zipcode: z.string().trim().max(15).optional(),
  address: z.string().trim().max(200).optional(),
  number: z.string().trim().max(20).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(10).optional(),
  couponCode: z.string().max(30).trim().optional(),
  shippingPrice: z.number().min(0).optional().default(0),
  shippingService: z.string().max(50).optional(),
  paymentMethod: z.enum(["pix", "card"]).optional().default("pix"),
  installments: z.number().int().min(1).max(12).optional().default(1),
  utmSource: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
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

    const {
      items,
      name,
      cpf,
      email,
      phone,
      zipcode,
      address,
      number,
      city,
      state,
      couponCode,
      shippingPrice,
      shippingService,
      paymentMethod,
      installments,
      utmSource,
      utmCampaign,
    } = parsed.data;

    // Vincula ao usuário logado ou a usuário existente com o mesmo e-mail
    const session = await getServerSession(authOptions);
    let resolvedUserId: string | null = null;
    if (session?.user?.id && session.user.id !== "admin") {
      resolvedUserId = session.user.id;
    } else {
      const existingUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (existingUser) resolvedUserId = existingUser.id;
    }

    // Busca os produtos correspondentes no banco para validação real de preços
    const productIds = items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: {
        OR: [{ id: { in: productIds } }, { sku: { in: productIds } }],
      },
    });

    if (dbProducts.length === 0) {
      return NextResponse.json(
        { error: "Nenhum produto correspondente foi encontrado." },
        { status: 404 }
      );
    }

    let subtotal = 0;
    let totalUnits = 0;
    const orderItemsData: {
      productId: string;
      quantity: number;
      price: number;
    }[] = [];

    for (const item of items) {
      const product = dbProducts.find(
        (p) => p.id === item.productId || p.sku === item.productId
      );
      if (!product) continue;

      subtotal += product.price * item.quantity;
      totalUnits += item.quantity;

      orderItemsData.push({
        productId: product.id,
        quantity: item.quantity,
        price: product.price,
      });
    }

    if (orderItemsData.length === 0) {
      return NextResponse.json(
        { error: "Itens inválidos no carrinho." },
        { status: 400 }
      );
    }

    // Desconto progressivo por quantidade (2 peças = 5%, 3+ peças = 10%)
    const progressivePercent = totalUnits >= 3 ? 10 : totalUnits === 2 ? 5 : 0;
    const afterProgressive = subtotal * (1 - progressivePercent / 100);

    // Cupom de desconto validado no servidor
    let couponPercent = 0;
    const normalizedCoupon = couponCode
      ? couponCode.toUpperCase().trim()
      : undefined;
    if (normalizedCoupon) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: normalizedCoupon },
      });
      if (coupon && coupon.isActive && new Date(coupon.expiresAt) > new Date()) {
        couponPercent = coupon.discountPercent;
      } else {
        const activeSetting = await prisma.siteSetting.findUnique({
          where: { key: "active_coupon" },
        });
        const discountSetting = await prisma.siteSetting.findUnique({
          where: { key: "coupon_discount" },
        });
        const configuredCode = (activeSetting?.value || "BEMVINDA10")
          .toUpperCase()
          .trim();
        if (normalizedCoupon === configuredCode) {
          couponPercent = Number(discountSetting?.value) || 10;
        }
      }
    }

    const afterCoupon = afterProgressive * (1 - couponPercent / 100);
    const pixDiscountPercent = paymentMethod === "pix" ? 5 : 0;
    const afterPix = afterCoupon * (1 - pixDiscountPercent / 100);
    const baseTotalAmount = Number((afterPix + (shippingPrice ?? 0)).toFixed(2));
    const safeInstallments =
      paymentMethod === "card" ? Math.max(1, Math.min(12, Number(installments) || 1)) : 1;
    const installmentCalc =
      paymentMethod === "card"
        ? calculateCardInstallment(baseTotalAmount, safeInstallments)
        : null;
    const totalAmount = installmentCalc ? installmentCalc.totalWithInterest : baseTotalAmount;

    // Cria o pedido completo no banco
    const order = await prisma.order.create({
      data: {
        userId: resolvedUserId,
        totalAmount,
        couponCode: normalizedCoupon || null,
        status: "PENDING",
        shippingPrice: shippingPrice ?? 0,
        shippingService: shippingService || null,
        paymentMethod: paymentMethod ?? "pix",
        customerName: name || null,
        customerEmail: email,
        customerPhone: phone || null,
        shippingZipcode: zipcode || null,
        shippingAddress: address || null,
        shippingNumber: number || null,
        shippingCity: city || null,
        shippingState: state || null,
        utmSource: utmSource || null,
        utmCampaign: utmCampaign || null,
        items: {
          create: orderItemsData,
        },
      },
    });

    // Registra conversão PURCHASE no Analytics First-Party (server-side)
    try {
      await prisma.analyticsEvent.create({
        data: {
          eventType: "PURCHASE",
          path: "/checkout",
          value: totalAmount,
          utmSource: utmSource || null,
          utmCampaign: utmCampaign || null,
        },
      });
    } catch {}

    if (!process.env.ASAAS_API_KEY) {
      return NextResponse.json(
        { error: "Gateway de pagamento Asaas não está configurado neste ambiente." },
        { status: 503 }
      );
    }

    // Gera cobrança 100% real no Asaas (PIX dinâmico ou Checkout Seguro Cartão)
    let pixCopyPaste: string | undefined;
    let pixQrCode: string | undefined;
    let invoiceUrl: string | undefined;

    try {
      if (paymentMethod === "card") {
        const cardData = await createCardCheckoutCharge(
          { id: order.id, totalAmount: order.totalAmount },
          email,
          name || "Cliente FEMMI",
          cpf,
          safeInstallments
        );
        invoiceUrl = cardData.invoiceUrl;
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentId: cardData.paymentId,
          },
        });
      } else {
        const pixData = await createPixCharge(
          { id: order.id, totalAmount: order.totalAmount },
          email,
          name || "Cliente FEMMI",
          cpf
        );
        pixCopyPaste = pixData.pixCopyPaste;
        pixQrCode = pixData.pixQrCode;
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentId: pixData.paymentId,
            pixCopyPaste: pixData.pixCopyPaste,
            pixExpiresAt: pixData.expiresAt,
          },
        });
      }
    } catch (asaasErr: any) {
      console.error("[Checkout] Erro ao gerar cobrança no Asaas:", asaasErr);
      await prisma.order
        .update({ where: { id: order.id }, data: { status: "CANCELLED" } })
        .catch(() => {});
      return NextResponse.json(
        {
          error:
            "Não foi possível gerar o pagamento no Asaas. Verifique se o CPF informado é válido e tente novamente.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      totalAmount,
      progressivePercent,
      couponPercent,
      pixDiscountPercent,
      paymentMethod: paymentMethod ?? "pix",
      pixCopyPaste,
      pixQrCode,
      invoiceUrl,
      realPayment: true,
    });
  } catch (error) {
    console.error("Erro na rota /api/checkout:", error);
    return NextResponse.json(
      { error: "Erro interno no servidor ao processar checkout." },
      { status: 500 }
    );
  }
}
