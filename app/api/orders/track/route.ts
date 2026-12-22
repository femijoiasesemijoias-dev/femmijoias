import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const TrackSchema = z.object({
  orderId: z.string().trim().min(6, "Informe o código do pedido.").max(100),
  email: z
    .string()
    .trim()
    .email("Informe o e-mail usado na compra.")
    .transform((v) => v.toLowerCase()),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = TrackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { orderId, email } = parsed.data;

    // Permite buscar pelo UUID completo ou pelos primeiros 8+ caracteres (exibido no recibo)
    const order = await prisma.order.findFirst({
      where: {
        AND: [
          {
            OR: [{ id: orderId }, { id: { startsWith: orderId } }],
          },
          {
            OR: [
              { customerEmail: email },
              { user: { email } },
            ],
          },
        ],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                images: { take: 1, select: { url: true } },
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        {
          error:
            "Pedido não encontrado. Verifique se o código do pedido e o e-mail estão corretos.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      order: {
        id: order.id,
        status: order.status,
        totalAmount: order.totalAmount,
        shippingPrice: order.shippingPrice,
        shippingService: order.shippingService,
        trackingCode: order.trackingCode,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        deliveredAt: order.deliveredAt,
        shippingCity: order.shippingCity,
        shippingState: order.shippingState,
        items: order.items,
      },
    });
  } catch (error) {
    console.error("Erro em POST /api/orders/track:", error);
    return NextResponse.json(
      { error: "Erro ao consultar pedido." },
      { status: 500 }
    );
  }
}
