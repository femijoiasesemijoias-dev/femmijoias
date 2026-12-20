import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { FALLBACK_PRODUCTS, getSiteUrl, getProductPath } from "@/lib/products";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toAbsoluteUrl(url: string, siteUrl: string): string {
  if (!url) return `${siteUrl}/ring_gold.png`;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${siteUrl}${url.startsWith("/") ? url : `/${url}`}`;
}

export async function GET() {
  const siteUrl = getSiteUrl();

  let products: {
    id: string;
    sku: string;
    name: string;
    description: string;
    price: number;
    stock: number;
    category?: { name: string } | null;
    images: { url: string }[];
  }[] = [];

  try {
    const dbProducts = await prisma.product.findMany({
      include: {
        category: true,
        images: true,
      },
      orderBy: { createdAt: "desc" },
    });

    products = dbProducts.length > 0 ? dbProducts : FALLBACK_PRODUCTS;
  } catch (error) {
    console.warn("[/api/catalog/meta] Banco indisponível, usando catálogo de contingência:", error);
    products = FALLBACK_PRODUCTS;
  }

  const itemsXml = products
    .map((product) => {
      const id = escapeXml(product.sku || product.id);
      const title = escapeXml(product.name.slice(0, 150));
      const description = escapeXml(
        (product.description || "Semijoia premium FEMMI Joias com banho de ouro 18k e 1 ano de garantia.").slice(0, 5000)
      );
      const link = escapeXml(`${siteUrl}${getProductPath(product)}`);
      const primaryImage = toAbsoluteUrl(product.images?.[0]?.url || "/ring_gold.png", siteUrl);
      const additionalImages = (product.images || [])
        .slice(1, 5)
        .map(
          (img) =>
            `      <g:additional_image_link>${escapeXml(
              toAbsoluteUrl(img.url, siteUrl)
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
    <description>Semijoias premium com banho de ouro 18k, ródio nobre e 1 ano de garantia.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
