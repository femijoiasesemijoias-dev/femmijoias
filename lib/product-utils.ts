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

export const MAX_INTEREST_FREE_INSTALLMENTS = 3;
export const MAX_CARD_INSTALLMENTS = 12;
export const ASAAS_MONTHLY_INTEREST_RATE = 0.0249; // 2,49% a.m. (taxa de parcelamento Asaas a partir de 4x)

/**
 * Calcula tabela real de parcelas:
 * - 1x a 3x: sem juros (cliente paga o preço cheio dividido igualmente)
 * - 4x a 12x: com juros compostos de 2,49% a.m. (Tabela Price — repasse das taxas Asaas)
 */
export function calculateCardInstallment(total: number, count: number): {
  count: number;
  installmentValue: number;
  totalWithInterest: number;
  interestFree: boolean;
} {
  const safeCount = Math.max(1, Math.min(MAX_CARD_INSTALLMENTS, Math.round(count)));
  if (safeCount <= MAX_INTEREST_FREE_INSTALLMENTS) {
    return {
      count: safeCount,
      installmentValue: Number((total / safeCount).toFixed(2)),
      totalWithInterest: Number(total.toFixed(2)),
      interestFree: true,
    };
  }
  const r = ASAAS_MONTHLY_INTEREST_RATE;
  const factor = (r * Math.pow(1 + r, safeCount)) / (Math.pow(1 + r, safeCount) - 1);
  const installmentValue = Number((total * factor).toFixed(2));
  const totalWithInterest = Number((installmentValue * safeCount).toFixed(2));
  return {
    count: safeCount,
    installmentValue,
    totalWithInterest,
    interestFree: false,
  };
}

/**
 * Texto principal de parcelamento na vitrine: até 3x sem juros (parcela mínima R$ 20).
 */
export function getInstallmentInfo(price: number): {
  count: number;
  value: number;
  label: string;
} {
  const count = price >= 60 ? 3 : price >= 40 ? 2 : 1;
  const value = price / count;
  if (count === 1) {
    return {
      count: 1,
      value: price,
      label: `R$ ${price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} no cartão`,
    };
  }
  return {
    count,
    value,
    label: `em até ${count}x de R$ ${value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} sem juros`,
  };
}
