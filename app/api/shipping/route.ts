import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateMultiCarrierShipping } from "@/lib/shipping";
import prisma from "@/lib/prisma";

const ShippingSchema = z.object({
  zipcode: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido. Use o formato 00000-000."),
  items: z
    .array(z.object({ productId: z.string().min(1), quantity: z.number().int().positive() }))
    .optional(),
  amount: z.number().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ShippingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { zipcode, items, amount } = parsed.data;

    // Busca dimensões reais no banco + valor mínimo de frete grátis configurado no /admin
    let shippingProducts = [
      { weightGrams: 100, heightCm: 3, widthCm: 11, lengthCm: 16, quantity: 1 },
    ];
    let freeShippingMin = Number(process.env.FREE_SHIPPING_MIN ?? 350);

    try {
      const setting = await prisma.siteSetting.findUnique({
        where: { key: "free_shipping_min" },
      });
      if (setting?.value && Number(setting.value) > 0) {
        freeShippingMin = Number(setting.value);
      }

      if (items && items.length > 0) {
        const productIds = items.map((i) => i.productId);
        const dbProducts = await prisma.product.findMany({
          where: {
            OR: [{ id: { in: productIds } }, { sku: { in: productIds } }],
          },
        });

        if (dbProducts.length > 0) {
          shippingProducts = items.map((item) => {
            const product = dbProducts.find(
              (p) => p.id === item.productId || p.sku === item.productId
            );
            return {
              weightGrams: product?.weightGrams ?? 50,
              heightCm: product?.heightCm ?? 2.0,
              widthCm: product?.widthCm ?? 11.0,
              lengthCm: product?.lengthCm ?? 16.0,
              quantity: item.quantity,
            };
          });
        }
      }
    } catch {
      // mantém dimensões e valor mínimo padrão caso banco oscile
    }

    const orderAmount = Number(amount ?? 0);

    // Multi-cotação paralela (SuperFrete + Melhor Envio)
    if (process.env.SUPERFRETE_TOKEN || process.env.MELHOR_ENVIO_TOKEN) {
      try {
        const options = await calculateMultiCarrierShipping(zipcode, shippingProducts);

        if (options.length > 0) {
          // Aplica Frete Grátis na opção mais econômica se atingir o valor mínimo
          if (orderAmount >= freeShippingMin) {
            options[0].price = 0;
          }
          return NextResponse.json(options);
        }
      } catch (apiErr) {
        console.error("[Shipping] Erro na multi-cotação, usando fallback:", apiErr);
      }
    }

    // Fallback elegante quando nenhum token de frete está configurado ainda
    const fallbackOptions = [
      {
        id: "mini_envios",
        name: "Mini Envios (Correios)",
        provider: "fallback",
        providerLabel: "Econômico",
        price: orderAmount >= freeShippingMin ? 0 : 14.9,
        deliveryDays: 7,
        deliveryTime: "5 a 8 dias úteis",
        carrierId: 0,
        serviceId: 17,
        isCheapest: true,
      },
      {
        id: "pac",
        name: "PAC (Correios)",
        provider: "fallback",
        providerLabel: "Padrão",
        price: orderAmount >= freeShippingMin ? 0 : 21.9,
        deliveryDays: 6,
        deliveryTime: "4 a 7 dias úteis",
        carrierId: 0,
        serviceId: 1,
      },
      {
        id: "sedex",
        name: "SEDEX (Envio Expresso)",
        provider: "fallback",
        providerLabel: "Expresso",
        price: orderAmount >= 500 ? 14.9 : 34.9,
        deliveryDays: 2,
        deliveryTime: "1 a 3 dias úteis",
        carrierId: 0,
        serviceId: 2,
      },
    ];

    return NextResponse.json(fallbackOptions);
  } catch (error) {
    console.error("Erro na rota /api/shipping:", error);
    return NextResponse.json(
      { error: "Erro interno ao calcular frete." },
      { status: 500 }
    );
  }
}
