import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const CreateCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "O código deve ter pelo menos 3 caracteres.")
    .max(30, "O código deve ter no máximo 30 caracteres.")
    .regex(/^[A-Za-z0-9_-]+$/, "Use apenas letras, números, hífen ou underline.")
    .transform((val) => val.toUpperCase()),
  discountPercent: z
    .number()
    .min(1, "Desconto mínimo de 1%.")
    .max(80, "Desconto máximo permitido é 80%."),
  expiresAt: z.string().datetime({ message: "Data de expiração inválida (ISO 8601)." }),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(coupons);
  } catch (error) {
    console.error("Erro em GET /api/admin/coupons:", error);
    return NextResponse.json(
      { error: "Erro ao listar cupons." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreateCouponSchema.safeParse({
      ...body,
      discountPercent: Number(body.discountPercent),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { code, discountPercent, expiresAt, isActive } = parsed.data;

    const coupon = await prisma.coupon.upsert({
      where: { code },
      update: {
        discountPercent,
        expiresAt: new Date(expiresAt),
        isActive,
      },
      create: {
        code,
        discountPercent,
        expiresAt: new Date(expiresAt),
        isActive,
      },
    });

    return NextResponse.json({ success: true, coupon }, { status: 201 });
  } catch (error) {
    console.error("Erro em POST /api/admin/coupons:", error);
    return NextResponse.json(
      { error: "Erro ao salvar cupom." },
      { status: 500 }
    );
  }
}

const PatchCouponSchema = z.object({
  id: z.string().uuid("ID de cupom inválido."),
  isActive: z.boolean().optional(),
  discountPercent: z.number().min(1).max(80).optional(),
  expiresAt: z.string().datetime().optional(),
});

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = PatchCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { id, isActive, discountPercent, expiresAt } = parsed.data;
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(isActive !== undefined ? { isActive } : {}),
        ...(discountPercent !== undefined ? { discountPercent } : {}),
        ...(expiresAt !== undefined ? { expiresAt: new Date(expiresAt) } : {}),
      },
    });

    return NextResponse.json({ success: true, coupon });
  } catch (error) {
    console.error("Erro em PATCH /api/admin/coupons:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar cupom." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID do cupom é obrigatório." },
        { status: 400 }
      );
    }

    await prisma.coupon.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro em DELETE /api/admin/coupons:", error);
    return NextResponse.json(
      { error: "Erro ao remover cupom." },
      { status: 500 }
    );
  }
}
