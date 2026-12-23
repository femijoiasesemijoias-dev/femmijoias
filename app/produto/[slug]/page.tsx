import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailClient from "@/components/ProductDetailClient";
import {
  getProductBySlugOrId,
  getRelatedProducts,
  getStoreSettingsMap,
  getSiteUrl,
  getProductPath,
} from "@/lib/products";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlugOrId(slug);

  if (!product) {
    return {
      title: "Peça não encontrada | FEMMI Joias",
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}${getProductPath(product)}`;
  const rawImage = product.images?.[0]?.url || "/ring_gold.png";
  const imageUrl = rawImage.startsWith("http")
    ? rawImage
    : `${siteUrl}${rawImage.startsWith("/") ? rawImage : `/${rawImage}`}`;

  const title = `${product.name} | FEMMI Joias`;
  const description = `${product.description.slice(0, 145)} — R$ ${product.price
    .toFixed(2)
    .replace(".", ",")} | 5% OFF no PIX e 1 ano de garantia.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "FEMMI Joias",
      locale: "pt_BR",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 1200,
          alt: product.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlugOrId(slug);

  if (!product) {
    notFound();
  }

  const [relatedProducts, siteSettings] = await Promise.all([
    getRelatedProducts(product.id, 4, {
      name: product.name,
      description: product.description,
      categoryId: product.category?.id,
    }),
    getStoreSettingsMap(),
  ]);

  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}${getProductPath(product)}`;
  const rawImage = product.images?.[0]?.url || "/ring_gold.png";
  const absoluteImage = rawImage.startsWith("http")
    ? rawImage
    : `${siteUrl}${rawImage.startsWith("/") ? rawImage : `/${rawImage}`}`;

  // Dados estruturados Schema.org (Google Shopping + SEO + Meta)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: [absoluteImage],
    description: product.description,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: "FEMMI Joias",
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "BRL",
      price: product.price.toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        relatedProducts={relatedProducts}
        siteSettings={siteSettings}
      />
    </>
  );
}
