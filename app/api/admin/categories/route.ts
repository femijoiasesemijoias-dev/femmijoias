import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

const CreateCategorySchema = z.object({
  name: z.string().trim().min(2, "O nome da categoria deve ter pelo menos 2 caracteres.").max(80),
  description: z.string().trim().max(300).optional().nullable(),
});

const PatchCategorySchema = z.object({
  id: z.string().uuid("ID de categoria inválido."),
  name: z.string().trim().min(2, "O nome da categoria deve ter pelo menos 2 caracteres.").max(80),
  description: z.string().trim().max(300).optional().nullable(),
});

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(categories);
  } catch (error) {
    console.error("[GET /api/admin/categories] Erro:", error);
    return NextResponse.json({ error: "Erro ao listar categorias." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const { name, description } = parsed.data;
    const slug = toSlug(name);
    if (!slug) {
      return NextResponse.json({ error: "Nome de categoria inválido." }, { status: 400 });
    }

    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: `Já existe uma categoria cadastrada com o nome/slug "${existing.name}".` },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: description || `Coleção de ${name} da loja FEMMI.`,
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error) {
    console.error("[POST /api/admin/categories] Erro:", error);
    return NextResponse.json({ error: "Erro interno ao criar categoria." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = PatchCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const { id, name, description } = parsed.data;
    const slug = toSlug(name);
    if (!slug) {
      return NextResponse.json({ error: "Nome de categoria inválido." }, { status: 400 });
    }

    const conflict = await prisma.category.findFirst({
      where: {
        slug,
        NOT: { id },
      },
    });
    if (conflict) {
      return NextResponse.json(
        { error: `Já existe outra categoria com o nome "${conflict.name}".` },
        { status: 400 }
      );
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        name,
        slug,
        description: description ?? null,
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error) {
    console.error("[PATCH /api/admin/categories] Erro:", error);
    return NextResponse.json({ error: "Erro interno ao atualizar categoria." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID da categoria é obrigatório." }, { status: 400 });
    }

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { products: true } },
      },
    });

    if (!category) {
      return NextResponse.json({ error: "Categoria não encontrada." }, { status: 404 });
    }

    if (category._count.products > 0) {
      return NextResponse.json(
        {
          error: `Não é possível excluir "${category.name}" porque há ${category._count.products} produto(s) vinculado(s). Altere a categoria desses produtos primeiro.`,
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Categoria excluída com sucesso!" });
  } catch (error) {
    console.error("[DELETE /api/admin/categories] Erro:", error);
    return NextResponse.json({ error: "Erro interno ao excluir categoria." }, { status: 500 });
  }
}
