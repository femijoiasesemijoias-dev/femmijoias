import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [
      orders,
      products,
      usersCount,
      newsletterCount,
      contactsCount,
      reviewsCount,
      activeCouponsCount,
      activeBannersCount,
    ] = await Promise.all([
      prisma.order.findMany({
        select: {
          id: true,
          status: true,
          totalAmount: true,
          customerName: true,
          customerEmail: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.product.findMany({
        select: {
          id: true,
          name: true,
          sku: true,
          stock: true,
          price: true,
          images: { take: 1, select: { url: true } },
        },
        orderBy: { stock: "asc" },
      }),
      prisma.user.count({ where: { role: "CLIENT" } }),
      prisma.newsletterLead.count(),
      prisma.contactMessage.count(),
      prisma.productReview.count(),
      prisma.coupon.count({
        where: { isActive: true, expiresAt: { gt: new Date() } },
      }),
      prisma.banner.count({ where: { isActive: true } }),
    ]);

    const paidOrders = orders.filter((o) =>
      ["PAID", "SHIPPED", "DELIVERED"].includes(o.status)
    );
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingOrdersCount = orders.filter((o) => o.status === "PENDING").length;
    const avgTicket = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

    const lowStockProducts = products.filter((p) => p.stock <= 3).slice(0, 6);
    const recentOrders = orders.slice(0, 5);

    return NextResponse.json({
      kpis: {
        totalRevenue,
        totalOrders: orders.length,
        paidOrdersCount: paidOrders.length,
        pendingOrdersCount,
        avgTicket,
        totalProducts: products.length,
        lowStockCount: products.filter((p) => p.stock <= 3).length,
        outOfStockCount: products.filter((p) => p.stock <= 0).length,
        usersCount,
        newsletterCount,
        contactsCount,
        reviewsCount,
        activeCouponsCount,
        activeBannersCount,
      },
      lowStockProducts,
      recentOrders,
    });
  } catch (error) {
    console.error("Erro em GET /api/admin/dashboard:", error);
    return NextResponse.json(
      { error: "Erro ao carregar resumo executivo." },
      { status: 500 }
    );
  }
}
