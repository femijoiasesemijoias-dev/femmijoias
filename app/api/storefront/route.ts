import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { toPublicImageUrl } from "@/lib/product-utils";

const PUBLIC_SETTING_KEYS = new Set([
  "domain",
  "instagram",
  "pix_key",
  "active_coupon",
  "coupon_discount",
  "free_shipping_min",
  "contact_email",
  "contact_phone",
  "badge1_title",
  "badge1_desc",
  "badge2_title",
  "badge2_desc",
  "badge3_title",
  "badge3_desc",
  "footer_copyright",
]);

const DEFAULT_SETTINGS: Record<string, string> = {
  domain: "femmijoias.com.br",
  instagram: "@femmijoias.oficial",
  pix_key: "contato@femmijoias.com.br",
  active_coupon: "BEMVINDA10",
  coupon_discount: "10",
  free_shipping_min: "350",
  contact_email: "femijoiasesemijoias@gmail.com",
  contact_phone: "6192295814",
  badge1_title: "Frete Segurado Express",
  badge1_desc: "Entrega rápida com seguro total para todo o Brasil",
  badge2_title: "Garantia FEMMI Premium",
  badge2_desc: "1 ano de garantia com certificado de autenticidade",
  badge3_title: "Embalagem Especial FEMMI",
  badge3_desc: "Suas peças enviadas em embalagem exclusiva pronta para presentear",
  footer_copyright:
    "© 2026 Femmijoias Premium. Todos os direitos reservados | femmijoias.com.br",
};

export async function GET() {
  try {
    const [products, categories, banners, settingsRows] = await Promise.all([
      prisma.product.findMany({
        include: {
          images: true,
          category: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.category.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.banner.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.siteSetting.findMany(),
    ]);

    const settings: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const row of settingsRows) {
      if (PUBLIC_SETTING_KEYS.has(row.key)) {
        settings[row.key] = row.value;
      }
    }

    const optimizedProducts = products.map((p) => ({
      ...p,
      images: p.images.map((img) => ({
        ...img,
        url: toPublicImageUrl(img),
      })),
    }));

    return NextResponse.json({
      products: optimizedProducts,
      categories,
      banners,
      settings,
    });
  } catch (error) {
    console.warn("[GET /api/storefront] Falha ao consultar banco:", error);
    return NextResponse.json(
      {
        products: [],
        categories: [],
        banners: [],
        settings: DEFAULT_SETTINGS,
        fallback: true,
      },
      { status: 200 }
    );
  }
}
