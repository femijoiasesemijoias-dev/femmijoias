import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [customers, newsletterLeads, contactMessages] = await Promise.all([
      prisma.user.findMany({
        where: { role: "CLIENT" },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          orders: {
            select: {
              id: true,
              totalAmount: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.newsletterLead.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const formattedCustomers = customers.map((c) => {
      const totalSpent = c.orders
        .filter((o) => ["PAID", "SHIPPED", "DELIVERED"].includes(o.status))
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return {
        id: c.id,
        name: c.name || "Cliente FEMMI",
        email: c.email,
        createdAt: c.createdAt,
        ordersCount: c.orders.length,
        totalSpent,
      };
    });

    return NextResponse.json({
      customers: formattedCustomers,
      newsletterLeads,
      contactMessages,
    });
  } catch (error) {
    console.error("Erro em GET /api/admin/customers:", error);
    return NextResponse.json(
      { error: "Erro ao carregar clientes e leads." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    if (!id || (type !== "lead" && type !== "contact")) {
      return NextResponse.json(
        { error: "Parâmetros type (lead|contact) e id são obrigatórios." },
        { status: 400 }
      );
    }

    if (type === "lead") {
      await prisma.newsletterLead.delete({ where: { id } });
    } else {
      await prisma.contactMessage.delete({ where: { id } });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro em DELETE /api/admin/customers:", error);
    return NextResponse.json(
      { error: "Erro ao excluir registro." },
      { status: 500 }
    );
  }
}
