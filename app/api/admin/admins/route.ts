import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function GET() {
  try {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const dbAdmins = await prisma.user.findMany({
      where: { role: "ADMIN" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const envAdminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase() || null;

    return NextResponse.json({
      admins: dbAdmins,
      envAdminEmail,
      currentUserEmail: (session.user.email ?? "").trim().toLowerCase(),
    });
  } catch (error) {
    console.error("Erro ao listar administradores:", error);
    return NextResponse.json(
      { error: "Erro interno ao listar administradores." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Informe o nome completo do administrador (mínimo 2 caracteres)." },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "A senha deve ter pelo menos 8 caracteres." },
        { status: 400 }
      );
    }

    const envAdminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
    if (envAdminEmail && email === envAdminEmail) {
      return NextResponse.json(
        { error: "Este e-mail já é o Administrador Master configurado na Vercel." },
        { status: 409 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    const hashedPassword = await bcrypt.hash(password, 12);

    if (existing) {
      if (existing.role === "ADMIN") {
        return NextResponse.json(
          { error: "Já existe um administrador cadastrado com este e-mail." },
          { status: 409 }
        );
      }

      // Promove cliente existente para ADMIN com nova senha definida
      const promoted = await prisma.user.update({
        where: { id: existing.id },
        data: {
          name,
          password: hashedPassword,
          role: "ADMIN",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return NextResponse.json(
        {
          admin: promoted,
          message: `Usuário ${promoted.email} promovido a Administrador com sucesso!`,
        },
        { status: 200 }
      );
    }

    const created = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "ADMIN",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        admin: created,
        message: `Administrador ${created.name} cadastrado com sucesso!`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao cadastrar administrador:", error);
    return NextResponse.json(
      { error: "Erro interno ao cadastrar administrador." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!id) {
      return NextResponse.json({ error: "ID do administrador é obrigatório." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing || existing.role !== "ADMIN") {
      return NextResponse.json({ error: "Administrador não encontrado." }, { status: 404 });
    }

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Informe o nome completo (mínimo 2 caracteres)." },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    if (password && password.length < 8) {
      return NextResponse.json(
        { error: "A nova senha deve ter pelo menos 8 caracteres." },
        { status: 400 }
      );
    }

    if (email !== existing.email) {
      const emailOwner = await prisma.user.findUnique({ where: { email } });
      if (emailOwner && emailOwner.id !== id) {
        return NextResponse.json(
          { error: "Já existe outro usuário cadastrado com este e-mail." },
          { status: 409 }
        );
      }
    }

    const updateData: { name: string; email: string; password?: string } = {
      name,
      email,
    };

    if (password) {
      updateData.password = await bcrypt.hash(password, 12);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      admin: updated,
      message: password
        ? `Dados e senha de ${updated.name} atualizados com sucesso!`
        : `Dados de ${updated.name} atualizados com sucesso!`,
    });
  } catch (error) {
    console.error("Erro ao atualizar administrador:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar administrador." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();

    if (!id) {
      return NextResponse.json({ error: "ID do administrador é obrigatório." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            orders: true,
            wishlists: true,
            chatSessions: true,
            abandonedCarts: true,
          },
        },
      },
    });

    if (!target || target.role !== "ADMIN") {
      return NextResponse.json({ error: "Administrador não encontrado." }, { status: 404 });
    }

    const currentEmail = (session.user.email ?? "").trim().toLowerCase();
    if (target.email.toLowerCase() === currentEmail) {
      return NextResponse.json(
        { error: "Você não pode remover o seu próprio acesso enquanto está logado." },
        { status: 400 }
      );
    }

    const envAdminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
    const totalDbAdmins = await prisma.user.count({ where: { role: "ADMIN" } });
    if (totalDbAdmins <= 1 && !envAdminEmail) {
      return NextResponse.json(
        { error: "Não é possível remover o único administrador ativo do sistema." },
        { status: 400 }
      );
    }

    const hasLinkedData =
      target._count.orders > 0 ||
      target._count.wishlists > 0 ||
      target._count.chatSessions > 0 ||
      target._count.abandonedCarts > 0;

    if (hasLinkedData) {
      // Preserva histórico de pedidos/dados, apenas revogando permissão ADMIN
      await prisma.user.update({
        where: { id },
        data: { role: "CLIENT" },
      });
      return NextResponse.json({
        success: true,
        message: `Acesso administrativo de ${target.email} revogado (histórico mantido como cliente).`,
      });
    }

    await prisma.user.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: `Administrador ${target.email} removido com sucesso!`,
    });
  } catch (error) {
    console.error("Erro ao remover administrador:", error);
    return NextResponse.json(
      { error: "Erro interno ao remover administrador." },
      { status: 500 }
    );
  }
}
