import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const PatchReviewSchema = z.object({
  id: z.string().uuid("ID de avaliação inválido."),
  isVerified: z.boolean(),
});

export async function GET() {
  try {
    const reviews = await prisma.productReview.findMany({
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(reviews);
  } catch (error) {
    console.error("Erro em GET /api/admin/reviews:", error);
    return NextResponse.json(
      { error: "Erro ao listar avaliações." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = PatchReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const updated = await prisma.productReview.update({
      where: { id: parsed.data.id },
      data: { isVerified: parsed.data.isVerified },
    });

    return NextResponse.json({ success: true, review: updated });
  } catch (error) {
    console.error("Erro em PATCH /api/admin/reviews:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar avaliação." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID obrigatório." }, { status: 400 });
    }

    await prisma.productReview.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro em DELETE /api/admin/reviews:", error);
    return NextResponse.json(
      { error: "Erro ao excluir avaliação." },
      { status: 500 }
    );
  }
}
