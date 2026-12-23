import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import InstagramBioClient from "@/components/InstagramBioClient";
import {
  FALLBACK_PRODUCTS,
  getStoreSettingsMap,
  ProductDetailData,
} from "@/lib/products";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Compre o Look | FEMMI Joias no Instagram",
  description:
    "Escolha suas semijoias favoritas vistas no Instagram da FEMMI Joias. 5% OFF no PIX, 1 ano de garantia e envio para todo o Brasil.",
};

async function getActiveProducts(): Promise<ProductDetailData[]> {
  try {
    const dbProducts = await prisma.product.findMany({
      include: {
        category: true,
        images: true,
        variants: true,
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    });

    if (dbProducts.length > 0) {
      return dbProducts;
    }
  } catch (err) {
    console.warn("[/instagram] Banco indisponível, usando fallback:", err);
  }
  return FALLBACK_PRODUCTS;
}

export default async function InstagramBioPage() {
  const [products, siteSettings] = await Promise.all([
    getActiveProducts(),
    getStoreSettingsMap(),
  ]);

  return <InstagramBioClient products={products} siteSettings={siteSettings} />;
}
