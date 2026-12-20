import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const wishlists = await prisma.wishlist.findMany({
      where: { userId: session.user.id },
      include: { product: true }
    });

    return NextResponse.json({ wishlists });
  } catch (error) {
    return NextResponse.json({ error: "Erro ao buscar favoritos" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { productId } = await req.json();

    if (!productId) {
      return NextResponse.json({ error: "ID do produto é obrigatório" }, { status: 400 });
    }

    // Verifica se já existe para não duplicar (mesmo com a constraint @@unique)
    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_productId: {
          userId: session.user.id,
          productId: productId
        }
      }
    });

    if (existing) {
      // Se existir, nós removemos (Toggle)
      await prisma.wishlist.delete({
        where: { id: existing.id }
      });
      return NextResponse.json({ success: true, message: "Removido dos favoritos", action: "removed" });
    } else {
      // Se não existir, nós adicionamos
      const newWishlist = await prisma.wishlist.create({
        data: {
          userId: session.user.id,
          productId: productId
        }
      });
      return NextResponse.json({ success: true, message: "Adicionado aos favoritos", action: "added", data: newWishlist });
    }
  } catch (error) {
    console.error("Erro no toggle de wishlist:", error);
    return NextResponse.json({ error: "Erro interno no servidor" }, { status: 500 });
  }
}
