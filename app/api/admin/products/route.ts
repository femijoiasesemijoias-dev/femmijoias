import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { toPublicImageUrl } from "@/lib/product-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        images: true,
        category: true,
        variants: true,
      },
      orderBy: {
        createdAt: "desc"
      }
    });
    const lightweight = products.map((p) => ({
      ...p,
      images: p.images.map((img) => ({
        ...img,
        url: toPublicImageUrl(img),
      })),
    }));
    return NextResponse.json(lightweight);
  } catch (error) {
    console.error("Erro ao listar produtos:", error);
    return NextResponse.json({ error: "Erro interno ao listar os produtos." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const {
      name,
      price,
      description,
      sku,
      categoryName,
      image,
      images,
      videoUrl,
      stock,
      variants,
      weightGrams,
      heightCm,
      widthCm,
      lengthCm,
    } = await req.json();

    const imagesArray = Array.isArray(images) 
      ? images.filter(url => typeof url === "string" && url.trim() !== "") 
      : (image && typeof image === "string" && image.trim() !== "" ? [image] : []);

    if (!name || !price || !description || !sku || !categoryName || imagesArray.length === 0) {
      return NextResponse.json({ error: "Todos os campos (nome, preço, descrição, SKU, categoria e pelo menos uma imagem) são obrigatórios." }, { status: 400 });
    }

    const cleanCategoryName = categoryName.trim();
    const slug = cleanCategoryName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    // Busca ou cria a categoria associada
    let category = await prisma.category.findUnique({
      where: { slug }
    });

    if (!category) {
      category = await prisma.category.create({
        data: {
          name: cleanCategoryName,
          slug,
          description: `Coleção de ${cleanCategoryName} da loja FEMMI.`
        }
      });
    }

    const initialStock = stock !== undefined && stock !== "" ? Number(stock) : 10;
    const parsedWeight = Math.max(10, Math.round(Number(weightGrams) || 50));
    const parsedHeight = Math.max(1, Number(heightCm) || 3);
    const parsedWidth = Math.max(10, Number(widthCm) || 12);
    const parsedLength = Math.max(15, Number(lengthCm) || 16);

    // Cria o produto e vincula à categoria
    const product = await prisma.product.create({
      data: {
        name,
        price: Number(price),
        description,
        sku,
        categoryId: category.id,
        stock: initialStock,
        videoUrl: typeof videoUrl === "string" && videoUrl.trim() ? videoUrl.trim() : null,
        weightGrams: parsedWeight,
        heightCm: parsedHeight,
        widthCm: parsedWidth,
        lengthCm: parsedLength,
        isNew: true
      }
    });

    // Cria os registros das imagens do produto
    await prisma.productImage.createMany({
      data: imagesArray.map(url => ({
        url,
        productId: product.id
      }))
    });

    // Cria variantes (se informadas)
    if (Array.isArray(variants) && variants.length > 0) {
      const validVariants = variants
        .filter((v: any) => v?.name?.trim() && v?.value?.trim())
        .map((v: any) => ({
          name: String(v.name).trim(),
          value: String(v.value).trim(),
          priceAdjustment: Number(v.priceAdjustment) || 0,
          stockAdjustment: 0,
          productId: product.id,
        }));
      if (validVariants.length > 0) {
        await prisma.productVariant.createMany({ data: validVariants });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Produto cadastrado com sucesso!",
      product
    });
  } catch (error: any) {
    console.error("Erro na rota POST /api/admin/products:", error);

    // Trata erro de SKU duplicado
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Já existe um produto cadastrado com este SKU." }, { status: 400 });
    }

    return NextResponse.json({ error: "Erro interno ao cadastrar o produto." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const {
      id,
      name,
      price,
      description,
      sku,
      categoryName,
      images,
      videoUrl,
      stock,
      variants,
      weightGrams,
      heightCm,
      widthCm,
      lengthCm,
    } = await req.json();

    if (!id || !name || !price || !description || !sku || !categoryName || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: "Todos os campos e pelo menos uma imagem são obrigatórios para alteração." }, { status: 400 });
    }

    const cleanCategoryName = categoryName.trim();
    const slug = cleanCategoryName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    // Busca ou cria a categoria associada
    let category = await prisma.category.findUnique({
      where: { slug }
    });

    if (!category) {
      category = await prisma.category.create({
        data: {
          name: cleanCategoryName,
          slug,
          description: `Coleção de ${cleanCategoryName} da loja FEMMI.`
        }
      });
    }

    const targetStock = stock !== undefined && stock !== "" ? Number(stock) : 0;
    const parsedWeight = Math.max(10, Math.round(Number(weightGrams) || 50));
    const parsedHeight = Math.max(1, Number(heightCm) || 3);
    const parsedWidth = Math.max(10, Number(widthCm) || 12);
    const parsedLength = Math.max(15, Number(lengthCm) || 16);

    // Atualiza o produto no banco
    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        price: Number(price),
        description,
        sku,
        categoryId: category.id,
        stock: targetStock,
        videoUrl: typeof videoUrl === "string" && videoUrl.trim() ? videoUrl.trim() : null,
        weightGrams: parsedWeight,
        heightCm: parsedHeight,
        widthCm: parsedWidth,
        lengthCm: parsedLength,
      }
    });

    // Preserva os dados originais de imagens já existentes caso venham como /api/media/product-image/[id]
    const existingImages = await prisma.productImage.findMany({
      where: { productId: id },
    });
    const existingMap = new Map(existingImages.map((img) => [img.id, img.url]));
    const resolvedImages = images.map((url: string) => {
      const m = typeof url === "string" ? url.match(/^\/api\/media\/product-image\/([^/?#]+)$/) : null;
      if (m?.[1] && existingMap.has(decodeURIComponent(m[1]))) {
        return existingMap.get(decodeURIComponent(m[1]))!;
      }
      return url;
    });

    // Limpa as imagens antigas
    await prisma.productImage.deleteMany({
      where: { productId: id }
    });

    // Cria as novas imagens do produto
    await prisma.productImage.createMany({
      data: resolvedImages.map((url: string) => ({
        url,
        productId: id
      }))
    });

    // Atualiza variantes se o campo foi enviado
    if (Array.isArray(variants)) {
      await prisma.productVariant.deleteMany({ where: { productId: id } });
      const validVariants = variants
        .filter((v: any) => v?.name?.trim() && v?.value?.trim())
        .map((v: any) => ({
          name: String(v.name).trim(),
          value: String(v.value).trim(),
          priceAdjustment: Number(v.priceAdjustment) || 0,
          stockAdjustment: 0,
          productId: id,
        }));
      if (validVariants.length > 0) {
        await prisma.productVariant.createMany({ data: validVariants });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Produto atualizado com sucesso!",
      product
    });
  } catch (error: any) {
    console.error("Erro na rota PUT /api/admin/products:", error);

    if (error.code === "P2002") {
      return NextResponse.json({ error: "Já existe um produto cadastrado com este SKU." }, { status: 400 });
    }

    return NextResponse.json({ error: "Erro interno ao atualizar o produto." }, { status: 555 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID do produto é obrigatório." }, { status: 400 });
    }

    // Deleta o produto. O onDelete: Cascade cuidará das imagens.
    await prisma.product.delete({
      where: { id }
    });

    return NextResponse.json({
      success: true,
      message: "Produto excluído com sucesso do acervo!"
    });
  } catch (error) {
    console.error("Erro na rota DELETE /api/admin/products:", error);
    return NextResponse.json({ error: "Erro interno ao excluir o produto do acervo." }, { status: 500 });
  }
}
