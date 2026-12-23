import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSiteUrl, getProductPath } from "@/lib/products";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toMetaImageUrl(img: { id: string; url: string } | undefined, siteUrl: string): string {
  if (!img?.url) return `${siteUrl}/ring_gold.png`;
  const raw = img.url.trim();
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  // Converte base64 (data:image/...) para endpoint HTTP real exigido pelo Meta Commerce Manager
  if (raw.startsWith("data:image/")) {
    return `${siteUrl}/api/media/product-image/${encodeURIComponent(img.id)}`;
  }
  return `${siteUrl}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

export async function GET() {
  const rawSiteUrl = getSiteUrl().replace(/\/+$/, "");
  const siteUrl = rawSiteUrl.includes("://femmijoias.com.br")
    ? rawSiteUrl.replace("://femmijoias.com.br", "://www.femmijoias.com.br")
    : rawSiteUrl;

  let products: {
    id: string;
    sku: string;
    name: string;
    description: string;
    price: number;
    stock: number;
    category?: { name: string } | null;
    images: { id: string; url: string }[];
  }[] = [];

  try {
    products = await prisma.product.findMany({
      include: {
        category: true,
        images: true,
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.warn("[/api/catalog/meta] Falha ao consultar banco:", error);
  }

  const itemsXml = products
    .map((product) => {
      const id = escapeXml(product.sku || product.id);
      const title = escapeXml(product.name.slice(0, 150));
      const description = escapeXml(
        (
          product.description ||
          "Semijoia premium FEMMI Joias com banho de ouro 18k ou Prata 925 e 1 ano de garantia."
        ).slice(0, 5000)
      );
      const link = escapeXml(`${siteUrl}${getProductPath(product)}`);
      const primaryImage = toMetaImageUrl(product.images?.[0], siteUrl);
      const additionalImages = (product.images || [])
        .slice(1, 5)
        .map(
          (img) =>
            `      <g:additional_image_link>${escapeXml(
              toMetaImageUrl(img, siteUrl)
            )}</g:additional_image_link>`
        )
        .join("\n");

      const availability = product.stock > 0 ? "in stock" : "out of stock";
      const price = `${product.price.toFixed(2)} BRL`;
      const productType = escapeXml(product.category?.name || "Semijoias");

      return `    <item>
      <g:id>${id}</g:id>
      <g:title>${title}</g:title>
      <g:description>${description}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${escapeXml(primaryImage)}</g:image_link>
${additionalImages ? `${additionalImages}\n` : ""}      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${price}</g:price>
      <g:brand>FEMMI Joias</g:brand>
      <g:google_product_category>Apparel &amp; Accessories &gt; Jewelry</g:google_product_category>
      <g:product_type>${productType}</g:product_type>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>FEMMI Joias — Catálogo Oficial</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Semijoias premium em banho de ouro 18k, ródio nobre e Prata 925 com 1 ano de garantia.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
