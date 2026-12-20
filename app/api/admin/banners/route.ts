import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "15mb"
    }
  }
};

export async function GET() {
  try {
    const banners = await prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json(banners);
  } catch (error) {
    console.error("Erro ao listar banners:", error);
    return NextResponse.json({ error: "Erro ao buscar banners." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { title, subtitle, imageUrl, linkUrl } = await req.json();

    if (!title || !imageUrl) {
      return NextResponse.json({ error: "Título e imagem são obrigatórios para o banner." }, { status: 400 });
    }

    const banner = await prisma.banner.create({
      data: {
        title,
        subtitle,
        imageUrl,
        linkUrl: linkUrl || "#destaques"
      }
    });

    return NextResponse.json({ success: true, banner });
  } catch (error) {
    console.error("Erro ao criar banner:", error);
    return NextResponse.json({ error: "Erro ao criar o banner." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID do banner é obrigatório." }, { status: 400 });
    }

    await prisma.banner.delete({
      where: { id }
    });

    return NextResponse.json({ success: true, message: "Banner excluído com sucesso!" });
  } catch (error) {
    console.error("Erro ao excluir banner:", error);
    return NextResponse.json({ error: "Erro ao excluir o banner." }, { status: 500 });
  }
}
