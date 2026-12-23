import prisma from "@/lib/prisma";
import {
  DEFAULT_FREE_SHIPPING_MIN,
  ProductDetailData,
  PIX_DISCOUNT_PERCENT,
  MAX_INSTALLMENTS,
  getPixPrice,
  getProductPath,
  toPublicImageUrl,
  detectMetalFamily,
} from "@/lib/product-utils";

export {
  DEFAULT_FREE_SHIPPING_MIN,
  PIX_DISCOUNT_PERCENT,
  MAX_INSTALLMENTS,
  getPixPrice,
  getProductPath,
};
export type { ProductDetailData };

// Sem produtos demo hardcoded: a vitrine e o catálogo Meta exibem exclusivamente o acervo real cadastrado no /admin.
export const FALLBACK_PRODUCTS: ProductDetailData[] = [];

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
      return {
        ...product,
        images: product.images.map((img) => ({ id: img.id, url: toPublicImageUrl(img) })),
      };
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
  limit = 4,
  targetProduct?: { name?: string; description?: string; categoryId?: string }
): Promise<ProductDetailData[]> {
  try {
    const candidates = await prisma.product.findMany({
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
      take: 40,
    });

    if (candidates.length > 0) {
      let ordered = candidates;

      if (targetProduct) {
        const targetMetal = detectMetalFamily(targetProduct);
        const targetIsCool = targetMetal === "prata" || targetMetal === "rodio";
        const targetText = `${targetProduct.name || ""} ${targetProduct.description || ""}`.toLowerCase();
        const stoneKeywords = ["morganita", "topazio", "esmeralda", "turmalina", "perola", "ametista", "paraiba", "zirconia"];
        const targetStones = stoneKeywords.filter((k) => targetText.includes(k));

        ordered = [...candidates].sort((a, b) => {
          const score = (item: typeof a) => {
            let s = 0;
            const m = detectMetalFamily(item);
            if (m === targetMetal) s += 120;
            else if (targetIsCool && (m === "prata" || m === "rodio")) s += 90;
            if (targetProduct.categoryId && item.categoryId !== targetProduct.categoryId) s += 25;
            const itemText = `${item.name} ${item.description}`.toLowerCase();
            if (targetStones.some((k) => itemText.includes(k))) s += 15;
            return s;
          };
          return score(b) - score(a);
        });
      }

      return ordered.slice(0, limit).map((p) => ({
        ...p,
        images: p.images.map((img) => ({ id: img.id, url: toPublicImageUrl(img) })),
      }));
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
    contact_email: "femijoiasesemijoias@gmail.com",
    contact_phone: "6192295814",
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
