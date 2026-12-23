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

export type MetalFamily = "prata" | "rodio" | "ouro";

export function detectMetalFamily(product: {
  name?: string;
  description?: string;
}): MetalFamily {
  const raw = `${product.name || ""} ${product.description || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (raw.includes("prata 925") || raw.includes("prata925") || /\bprata\b/.test(raw)) {
    return "prata";
  }
  if (raw.includes("rodio")) {
    return "rodio";
  }
  return "ouro";
}

/**
 * Calcula sugestão clara de parcelamento no cartão compatível com a faixa de preço
 * (sem prometer "sem juros" caso o checkout aplique taxas).
 */
export function getInstallmentInfo(price: number): {
  count: number;
  value: number;
  label: string;
} {
  const count = price >= 300 ? 6 : price >= 90 ? 3 : 2;
  const value = price / count;
  return {
    count,
    value,
    label: `em até ${count}x de R$ ${value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} no cartão`,
  };
}
