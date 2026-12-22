import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const UpdateOrderSchema = z.object({
  id: z.string().uuid("ID de pedido inválido."),
  status: z.enum(["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"]),
  trackingCode: z.string().trim().max(80).optional().nullable(),
});

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Erro em GET /api/admin/orders:", error);
    return NextResponse.json(
      { error: "Erro ao listar pedidos." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = UpdateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { id, status, trackingCode } = parsed.data;

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status,
        trackingCode: trackingCode !== undefined ? trackingCode || null : undefined,
        deliveredAt: status === "DELIVERED" ? new Date() : undefined,
      },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error) {
    console.error("Erro em PATCH /api/admin/orders:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar pedido." },
      { status: 500 }
    );
  }
}
