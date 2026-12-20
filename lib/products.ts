import prisma from "@/lib/prisma";
import {
  DEFAULT_FREE_SHIPPING_MIN,
  ProductDetailData,
  PIX_DISCOUNT_PERCENT,
  MAX_INSTALLMENTS,
  getPixPrice,
  getProductPath,
} from "@/lib/product-utils";

export {
  DEFAULT_FREE_SHIPPING_MIN,
  PIX_DISCOUNT_PERCENT,
  MAX_INSTALLMENTS,
  getPixPrice,
  getProductPath,
};
export type { ProductDetailData };

export const FALLBACK_PRODUCTS: ProductDetailData[] = [
  {
    id: "ring-eden",
    name: "Anel Solitário Éden",
    price: 489.0,
    sku: "ring-eden",
    stock: 10,
    isFeatured: true,
    isNew: true,
    weightGrams: 30,
    heightCm: 2,
    widthCm: 5,
    lengthCm: 5,
    description:
      "Banhado em ouro 18k com acabamento polido e cravação artesanal de zircônias premium. Hipoalergênico, livre de níquel e finalizado com verniz de proteção italiano.",
    category: { id: "c1", name: "Anéis", slug: "aneis" },
    images: [{ id: "img1", url: "/ring_gold.png" }],
    variants: [
      { id: "v-14", name: "Tamanho", value: "14", stockAdjustment: 0, priceAdjustment: 0 },
      { id: "v-16", name: "Tamanho", value: "16", stockAdjustment: 0, priceAdjustment: 0 },
      { id: "v-18", name: "Tamanho", value: "18", stockAdjustment: 0, priceAdjustment: 0 },
    ],
  },
  {
    id: "necklace-emerald",
    name: "Colar Esmeralda Imperial",
    price: 620.0,
    sku: "necklace-emerald",
    stock: 10,
    isFeatured: true,
    isNew: true,
    weightGrams: 45,
    heightCm: 2,
    widthCm: 6,
    lengthCm: 6,
    description:
      "Pingente gota lapidado em esmeralda sintética com corrente veneziana fina banhada a ouro 18k. Acompanha extensor de 5cm para compor mix de colares.",
    category: { id: "c2", name: "Colares", slug: "colares" },
    images: [{ id: "img2", url: "/necklace_emerald.png" }],
    variants: [
      { id: "v-45", name: "Comprimento", value: "45 cm", stockAdjustment: 0, priceAdjustment: 0 },
      { id: "v-50", name: "Comprimento", value: "50 cm", stockAdjustment: 0, priceAdjustment: 0 },
    ],
  },
  {
    id: "earrings-celeste",
    name: "Brincos Pérola Celeste",
    price: 389.0,
    sku: "earrings-celeste",
    stock: 10,
    isFeatured: true,
    isNew: true,
    weightGrams: 25,
    heightCm: 2,
    widthCm: 5,
    lengthCm: 5,
    description:
      "Pérolas barrocas naturais selecionadas com pinos e sustentação em ouro 18k. Leveza e sofisticação para uso diário ou ocasiões especiais.",
    category: { id: "c3", name: "Brincos", slug: "brincos" },
    images: [{ id: "img3", url: "/earrings_pearl.png" }],
    variants: [],
  },
  {
    id: "bracelet-iris",
    name: "Pulseira Elo Íris",
    price: 310.0,
    sku: "bracelet-iris",
    stock: 10,
    isFeatured: true,
    isNew: true,
    weightGrams: 25,
    heightCm: 2,
    widthCm: 5,
    lengthCm: 5,
    description:
      "Corrente minimalista texturizada com pingentes flutuantes banhados a ouro 18k. Ideal para usar sozinha ou em composição com relógio e braceletes.",
    category: { id: "c4", name: "Pulseiras", slug: "pulseiras" },
    images: [{ id: "img4", url: "/bracelet_minimal.png" }],
    variants: [],
  },
];

export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL ||
    "https://femmijoias.com.br";
  return envUrl.replace(/\/+$/, "");
}

export async function getProductBySlugOrId(
  slugOrId: string
): Promise<ProductDetailData | null> {
  const decoded = decodeURIComponent(slugOrId).trim();

  try {
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ sku: decoded }, { id: decoded }],
      },
      include: {
        category: true,
        images: true,
        variants: true,
      },
    });

    if (product) {
      return product;
    }
  } catch (err) {
    console.warn("[lib/products] Falha ao consultar banco, usando fallback:", err);
  }

  return (
    FALLBACK_PRODUCTS.find(
      (p) => p.sku.toLowerCase() === decoded.toLowerCase() || p.id === decoded
    ) || null
  );
}

export async function getRelatedProducts(
  excludeId: string,
  limit = 4
): Promise<ProductDetailData[]> {
  try {
    const products = await prisma.product.findMany({
      where: {
        id: { not: excludeId },
        stock: { gt: 0 },
      },
      include: {
        category: true,
        images: true,
        variants: true,
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: limit,
    });

    if (products.length > 0) {
      return products;
    }
  } catch (err) {
    console.warn("[lib/products] Falha ao buscar relacionados, usando fallback:", err);
  }

  return FALLBACK_PRODUCTS.filter((p) => p.id !== excludeId).slice(0, limit);
}

export async function getStoreSettingsMap(): Promise<Record<string, string>> {
  const defaults: Record<string, string> = {
    domain: "femmijoias.com.br",
    instagram: "@femmijoias.oficial",
    pix_key: "contato@femmijoias.com.br",
    active_coupon: "BEMVINDA10",
    coupon_discount: "10",
    free_shipping_min: String(DEFAULT_FREE_SHIPPING_MIN),
    contact_email: "contato@femmijoias.com.br",
    contact_phone: "(11) 99999-9999",
  };

  try {
    const settings = await prisma.siteSetting.findMany();
    const map: Record<string, string> = { ...defaults };
    for (const s of settings) {
      map[s.key] = s.value;
    }
    return map;
  } catch {
    return defaults;
  }
}
