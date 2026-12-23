import prisma from "@/lib/prisma";
import {
  DEFAULT_FREE_SHIPPING_MIN,
  ProductDetailData,
  PIX_DISCOUNT_PERCENT,
  MAX_INSTALLMENTS,
  getPixPrice,
  getProductPath,
  toPublicImageUrl,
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
      return products.map((p) => ({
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
