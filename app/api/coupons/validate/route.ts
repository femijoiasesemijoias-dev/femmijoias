import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const ValidateCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Digite um código de cupom válido.")
    .max(30, "Código de cupom muito longo.")
    .transform((val) => val.toUpperCase()),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ValidateCouponSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { code } = parsed.data;

    try {
      const coupon = await prisma.coupon.findUnique({
        where: { code },
      });

      if (coupon) {
        if (!coupon.isActive) {
          return NextResponse.json(
            { valid: false, error: "Este cupom não está mais ativo." },
            { status: 400 }
          );
        }

        if (new Date(coupon.expiresAt) <= new Date()) {
          return NextResponse.json(
            { valid: false, error: "Este cupom já expirou." },
            { status: 400 }
          );
        }

        return NextResponse.json({
          valid: true,
          code: coupon.code,
          discountPercent: coupon.discountPercent,
        });
      }

      // Fallback para o cupom de boas-vindas configurado nas SiteSettings (se não cadastrado na tabela Coupon)
      const activeSetting = await prisma.siteSetting.findUnique({
        where: { key: "active_coupon" },
      });
      const discountSetting = await prisma.siteSetting.findUnique({
        where: { key: "coupon_discount" },
      });

      const fallbackCode = (activeSetting?.value || "BEMVINDA10").toUpperCase().trim();
      const fallbackDiscount = Number(discountSetting?.value) || 10;

      if (code === fallbackCode) {
        return NextResponse.json({
          valid: true,
          code: fallbackCode,
          discountPercent: fallbackDiscount,
        });
      }

      return NextResponse.json(
        { valid: false, error: "Cupom inválido ou expirado." },
        { status: 404 }
      );
    } catch (dbError) {
      console.warn("[/api/coupons/validate] Banco indisponível, aplicando fallback controlado:", dbError);
      if (code === "BEMVINDA10") {
        return NextResponse.json({
          valid: true,
          code: "BEMVINDA10",
          discountPercent: 10,
        });
      }
      return NextResponse.json(
        { valid: false, error: "Cupom inválido ou expirado." },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error("Erro em POST /api/coupons/validate:", error);
    return NextResponse.json(
      { valid: false, error: "Erro ao validar cupom." },
      { status: 500 }
    );
  }
}
