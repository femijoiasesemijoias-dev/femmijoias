import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const PatchBannerSchema = z.object({
  id: z.string().uuid("ID de banner inválido."),
  title: z.string().trim().min(1).max(160).optional(),
  subtitle: z.string().trim().max(400).optional().nullable(),
  imageUrl: z.string().trim().min(1).optional(),
  linkUrl: z.string().trim().max(300).optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  try {
    const banners = await prisma.banner.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(banners);
  } catch (error) {
    console.error("Erro ao listar banners:", error);
    return NextResponse.json({ error: "Erro ao buscar banners." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { title, subtitle, imageUrl, linkUrl, isActive } = await req.json();

    if (!title || !imageUrl) {
      return NextResponse.json(
        { error: "Título e imagem são obrigatórios para o banner." },
        { status: 400 }
      );
    }

    const banner = await prisma.banner.create({
      data: {
        title,
        subtitle: subtitle || null,
        imageUrl,
        linkUrl: linkUrl || "#destaques",
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    return NextResponse.json({ success: true, banner });
  } catch (error) {
    console.error("Erro ao criar banner:", error);
    return NextResponse.json({ error: "Erro ao criar o banner." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = PatchBannerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { id, title, subtitle, imageUrl, linkUrl, isActive } = parsed.data;

    const banner = await prisma.banner.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(subtitle !== undefined ? { subtitle } : {}),
        ...(imageUrl !== undefined ? { imageUrl } : {}),
        ...(linkUrl !== undefined ? { linkUrl: linkUrl || "#destaques" } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    return NextResponse.json({ success: true, banner });
  } catch (error) {
    console.error("Erro ao atualizar banner:", error);
    return NextResponse.json({ error: "Erro ao atualizar banner." }, { status: 500 });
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
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Banner excluído com sucesso!" });
  } catch (error) {
    console.error("Erro ao excluir banner:", error);
    return NextResponse.json({ error: "Erro ao excluir o banner." }, { status: 500 });
  }
}
