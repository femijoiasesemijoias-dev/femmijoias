export const PIX_DISCOUNT_PERCENT = 5;
export const MAX_INSTALLMENTS = 6;
export const DEFAULT_FREE_SHIPPING_MIN = 350;

export interface ProductDetailData {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  sku: string;
  isFeatured: boolean;
  isNew: boolean;
  weightGrams?: number;
  heightCm?: number;
  widthCm?: number;
  lengthCm?: number;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  images: { id: string; url: string }[];
  videoUrl?: string | null;
  variants: {
    id: string;
    name: string;
    value: string;
    stockAdjustment: number;
    priceAdjustment: number;
  }[];
}

export function getPixPrice(price: number): number {
  return Number((price * (1 - PIX_DISCOUNT_PERCENT / 100)).toFixed(2));
}

export function getProductPath(product: { id: string; sku?: string | null }): string {
  const identifier = product.sku?.trim() || product.id;
  return `/produto/${encodeURIComponent(identifier)}`;
}

/**
 * Converte data:image/... salvo no banco em URL HTTP leve e cacheável (/api/media/product-image/[id])
 * para evitar payloads gigantes no SSR e na API pública da vitrine.
 */
export function toPublicImageUrl(img: { id: string; url: string }): string {
  if (!img?.url) return "/ring_gold.png";
  if (img.url.startsWith("data:image/")) {
    return `/api/media/product-image/${encodeURIComponent(img.id)}`;
  }
  return img.url;
}
