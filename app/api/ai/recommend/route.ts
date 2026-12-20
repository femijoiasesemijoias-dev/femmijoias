import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");
    const limit = parseInt(searchParams.get("limit") || "4");

    let products;

    if (categorySlug) {
      products = await prisma.product.findMany({
        where: {
          category: {
            slug: categorySlug,
          },
        },
        take: limit,
        include: {
          images: true,
        },
      });
    } else {
      products = await prisma.product.findMany({
        take: limit,
        include: {
          images: true,
        },
      });
    }

    const formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      sku: p.sku,
      category: categorySlug || "Semijoias Finas",
      image: p.images[0]?.url || "/hero_jewelry.png",
      description: p.description,
    }));

    return NextResponse.json(formattedProducts);
  } catch (error) {
    console.error("Erro na rota /api/ai/recommend:", error);
    return NextResponse.json({ error: "Erro ao carregar recomendações." }, { status: 500 });
  }
}
