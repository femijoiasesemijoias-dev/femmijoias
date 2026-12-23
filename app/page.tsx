import React from "react";
import prisma from "@/lib/prisma";
import HomeClient from "@/components/HomeClient";
import { toPublicImageUrl } from "@/lib/product-utils";

export const revalidate = 60;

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
  pix_key: "44761507000133",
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

export default async function HomePage() {
  let initialProducts: any[] = [];
  let initialCategories: { id: string; name: string; slug: string }[] = [];
  let initialBanners: any[] = [];
  const initialSettings: Record<string, string> = { ...DEFAULT_SETTINGS };

  try {
    const [products, categories, banners, settingsRows] = await Promise.all([
      prisma.product.findMany({
        include: {
          images: true,
          category: true,
        },
        orderBy: { createdAt: "desc" },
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

    initialCategories = categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    }));

    initialProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      description: p.description,
      sku: p.sku,
      stock: p.stock,
      videoUrl: p.videoUrl,
      category: {
        id: p.category.id,
        name: p.category.name,
        slug: p.category.slug,
      },
      images: p.images.map((img) => ({ id: img.id, url: toPublicImageUrl(img) })),
    }));

    initialBanners = banners.map((b) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: b.imageUrl,
      videoUrl: b.videoUrl,
      linkUrl: b.linkUrl,
      isActive: b.isActive,
    }));

    for (const row of settingsRows) {
      if (PUBLIC_SETTING_KEYS.has(row.key)) {
        initialSettings[row.key] = row.value;
      }
    }
  } catch (err) {
    console.warn("[HomePage SSR] Falha ao pré-carregar vitrine:", err);
  }

  return (
    <HomeClient
      initialProducts={initialProducts}
      initialCategories={initialCategories}
      initialBanners={initialBanners}
      initialSettings={initialSettings}
    />
  );
}
