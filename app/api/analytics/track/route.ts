import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const TrackEventSchema = z.object({
  eventType: z.enum([
    "PAGE_VIEW",
    "PRODUCT_VIEW",
    "ADD_TO_CART",
    "CHECKOUT_START",
    "PURCHASE",
  ]),
  path: z.string().trim().max(300).optional(),
  productId: z.string().trim().max(100).optional(),
  productName: z.string().trim().max(200).optional(),
  value: z.number().min(0).max(1_000_000).optional(),
  utmSource: z.string().trim().max(100).optional(),
  utmCampaign: z.string().trim().max(100).optional(),
  sessionId: z.string().trim().max(100).optional(),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = TrackEventSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const d = parsed.data;
    await prisma.analyticsEvent.create({
      data: {
        eventType: d.eventType,
        path: d.path || null,
        productId: d.productId || null,
        productName: d.productName || null,
        value: d.value ?? null,
        utmSource: d.utmSource || null,
        utmCampaign: d.utmCampaign || null,
        sessionId: d.sessionId || null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    // Nunca quebra a experiência do usuário por erro de telemetria
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
