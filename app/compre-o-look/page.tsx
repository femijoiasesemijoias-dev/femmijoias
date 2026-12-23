import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import ShopTheLookClient, { CuratedLook } from "@/components/ShopTheLookClient";
import { getStoreSettingsMap } from "@/lib/products";
import { toPublicImageUrl, detectMetalFamily } from "@/lib/product-utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Compre o Look | Composições & Mix FEMMI Joias",
  description:
    "Descubra combinações prontas de colares, brincos, anéis e pulseiras em Prata 925 e Banho Ouro 18k com até 10% OFF progressivo + 5% OFF no PIX.",
};

export default async function ShopTheLookPage() {
  const [products, siteSettings] = await Promise.all([
    prisma.product.findMany({
      where: { stock: { gt: 0 } },
      include: { category: true, images: true },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
    getStoreSettingsMap(),
  ]);

  const normalized = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    price: p.price,
    stock: p.stock,
    categoryName: p.category?.name || "Joias",
    metal: detectMetalFamily(p),
    image: p.images?.[0] ? toPublicImageUrl(p.images[0]) : "/ring_gold.png",
  }));

  // Helper para montar um look variado (preferindo categorias distintas)
  const pickDistinct = (pool: typeof normalized, count: number) => {
    const chosen: typeof normalized = [];
    const usedCats = new Set<string>();
    for (const item of pool) {
      if (chosen.length >= count) break;
      if (!usedCats.has(item.categoryName)) {
        chosen.push(item);
        usedCats.add(item.categoryName);
      }
    }
    for (const item of pool) {
      if (chosen.length >= count) break;
      if (!chosen.some((c) => c.id === item.id)) {
        chosen.push(item);
      }
    }
    return chosen;
  };

  const looks: CuratedLook[] = [];

  const prataPool = normalized.filter((p) => p.metal === "prata");
  if (prataPool.length >= 2) {
    looks.push({
      id: "look-prata-925",
      badge: "Prata 925 Legítima",
      title: "Look Prata 925 Luminosa",
      occasion: "Ideal para uso diário sofisticado, presente especial e peles sensíveis.",
      items: pickDistinct(prataPool, 3),
    });
  }

  const ouroPool = normalized.filter((p) => p.metal === "ouro");
  if (ouroPool.length >= 2) {
    looks.push({
      id: "look-ouro-18k",
      badge: "Banho Ouro 18k",
      title: "Look Dourado Atemporal",
      occasion: "Composição clássica para eventos, jantares e looks elegantes de trabalho.",
      items: pickDistinct(ouroPool, 3),
    });
  }

  const religiousPool = normalized.filter(
    (p) => p.categoryName.toLowerCase().includes("religioso")
  );
  if (religiousPool.length >= 2) {
    looks.push({
      id: "look-fe-protecao",
      badge: "Fé & Significado",
      title: "Look Proteção & Devoção",
      occasion: "Perfeito para presentear mães, madrinhas, batizados e momentos de fé.",
      items: pickDistinct(religiousPool, Math.min(3, religiousPool.length)),
    });
  }

  const budgetPool = normalized.filter((p) => p.price <= 150);
  if (budgetPool.length >= 2) {
    looks.push({
      id: "look-presente-delicado",
      badge: "Presente Inteligente",
      title: "Mix Delicado com Economia",
      occasion: "Combinação versátil de peças delicadas com excelente custo-benefício.",
      items: pickDistinct(budgetPool, 3),
    });
  }

  const rodioPool = normalized.filter((p) => p.metal === "rodio");
  if (rodioPool.length >= 2) {
    looks.push({
      id: "look-rodio-nobre",
      badge: "Ródio Nobre",
      title: "Look Ródio Contemporâneo",
      occasion: "Brilho frio moderno para composições minimalistas e eventos noturnos.",
      items: pickDistinct(rodioPool, Math.min(3, rodioPool.length)),
    });
  }

  return <ShopTheLookClient looks={looks} siteSettings={siteSettings} />;
}
