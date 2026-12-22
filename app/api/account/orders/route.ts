import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const userId = session.user.id;
    const email = session.user.email.toLowerCase();

    const whereConditions: any[] = [{ customerEmail: email }];
    if (userId && userId !== "admin") {
      whereConditions.push({ userId });
    }

    const orders = await prisma.order.findMany({
      where: {
        OR: whereConditions,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                images: { take: 1, select: { url: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      user: {
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
      },
      orders,
    });
  } catch (error) {
    console.error("Erro em GET /api/account/orders:", error);
    return NextResponse.json(
      { error: "Erro ao carregar histórico de pedidos." },
      { status: 500 }
    );
  }
}
