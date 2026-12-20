import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateShipping } from "@/lib/shipping";
import prisma from "@/lib/prisma";

const ShippingSchema = z.object({
  zipcode: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido. Use o formato 00000-000."),
  items: z
    .array(z.object({ productId: z.string().uuid(), quantity: z.number().int().positive() }))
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

    // Se tiver productIds, busca as dimensões reais do banco para cálculo preciso
    let shippingProducts = [];

    if (items && items.length > 0) {
      const productIds = items.map((i) => i.productId);
      const dbProducts = await prisma.product.findMany({
        where: { id: { in: productIds } },
      });

      shippingProducts = items.map((item) => {
        const product = dbProducts.find((p) => p.id === item.productId) as any;
        return {
          weightGrams: product?.weightGrams ?? 50,
          heightCm: product?.heightCm ?? 2.0,
          widthCm: product?.widthCm ?? 5.0,
          lengthCm: product?.lengthCm ?? 5.0,
          quantity: item.quantity,
        };
      });
    } else {
      // Fallback: produto genérico quando não há lista de itens
      shippingProducts = [{ weightGrams: 100, heightCm: 3, widthCm: 8, lengthCm: 8, quantity: 1 }];
    }

    // Se as variáveis de ambiente do Melhor Envio estiverem configuradas, usa a API real
    if (process.env.MELHOR_ENVIO_TOKEN) {
      try {
        const options = await calculateShipping(zipcode, shippingProducts);

        // Aplica frete grátis para PAC se o valor do pedido for >= ao mínimo configurado
        const freeShippingMin = Number(process.env.FREE_SHIPPING_MIN ?? 350);
        if (amount && amount >= freeShippingMin) {
          const pacOption = options.find((o) => o.name.toLowerCase().includes("pac"));
          if (pacOption) pacOption.price = 0;
        }

        return NextResponse.json(options);
      } catch (apiErr) {
        console.error("[Shipping] Erro na API Melhor Envio, usando fallback:", apiErr);
        // Cai no fallback abaixo
      }
    }

    // ── Fallback (sem credenciais ou erro na API) ──────────────────────────
    const orderAmount = Number(amount ?? 0);
    const freeShippingMin = Number(process.env.FREE_SHIPPING_MIN ?? 350);

    const fallbackOptions = [
      {
        id: "pac",
        name: "PAC (Envio Econômico)",
        price: orderAmount >= freeShippingMin ? 0 : 18.9,
        deliveryDays: 7,
        deliveryTime: "5 a 8 dias úteis",
        carrierId: 0,
        serviceId: 1,
      },
      {
        id: "sedex",
        name: "SEDEX (Envio Expresso)",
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
    return NextResponse.json({ error: "Erro interno ao calcular frete." }, { status: 500 });
  }
}
