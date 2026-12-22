import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawDays = Number(searchParams.get("days")) || 30;
    const days = [7, 30, 90].includes(rawDays) ? rawDays : 30;

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [events, orders] = await Promise.all([
      prisma.analyticsEvent.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.order.findMany({
        where: { createdAt: { gte: since } },
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, sku: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    // 1. Funil de conversão
    const pageViewEvents = events.filter((e) => e.eventType === "PAGE_VIEW");
    const uniqueSessions = new Set(
      pageViewEvents.map((e) => e.sessionId).filter(Boolean)
    );
    const totalPageViews = pageViewEvents.length;
    const uniqueVisitors =
      uniqueSessions.size > 0 ? uniqueSessions.size : totalPageViews;
    const productViews = events.filter((e) => e.eventType === "PRODUCT_VIEW").length;
    const addToCarts = events.filter((e) => e.eventType === "ADD_TO_CART").length;
    const checkoutStarts = events.filter(
      (e) => e.eventType === "CHECKOUT_START"
    ).length;
    const totalOrders = orders.length;

    const paidOrders = orders.filter((o) =>
      ["PAID", "SHIPPED", "DELIVERED"].includes(o.status)
    );
    const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
    const avgTicket = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
    const conversionRate =
      uniqueVisitors > 0 ? Number(((totalOrders / uniqueVisitors) * 100).toFixed(2)) : 0;

    // 2. Série diária (últimos N dias — mostra até 14 barras mais recentes no gráfico para legibilidade)
    const chartDays = Math.min(days, 14);
    const dailyMap: Record<
      string,
      { date: string; label: string; views: number; orders: number; revenue: number }
    > = {};

    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      dailyMap[iso] = { date: iso, label, views: 0, orders: 0, revenue: 0 };
    }

    for (const e of pageViewEvents) {
      const iso = new Date(e.createdAt).toISOString().slice(0, 10);
      if (dailyMap[iso]) dailyMap[iso].views += 1;
    }

    for (const o of orders) {
      const iso = new Date(o.createdAt).toISOString().slice(0, 10);
      if (dailyMap[iso]) {
        dailyMap[iso].orders += 1;
        if (["PAID", "SHIPPED", "DELIVERED"].includes(o.status)) {
          dailyMap[iso].revenue += o.totalAmount;
        }
      }
    }

    // 3. Origens de tráfego (UTM / Instagram Bio / Direto)
    const sourcesMap: Record<
      string,
      { source: string; views: number; orders: number; revenue: number }
    > = {};

    const normalizeSource = (utm?: string | null, path?: string | null) => {
      if (utm && utm.trim()) return utm.trim().toLowerCase();
      if (path === "/instagram") return "instagram_bio";
      return "direto / orgânico";
    };

    for (const e of pageViewEvents) {
      const key = normalizeSource(e.utmSource, e.path);
      if (!sourcesMap[key]) {
        sourcesMap[key] = { source: key, views: 0, orders: 0, revenue: 0 };
      }
      sourcesMap[key].views += 1;
    }

    for (const o of orders) {
      const key = normalizeSource(o.utmSource, null);
      if (!sourcesMap[key]) {
        sourcesMap[key] = { source: key, views: 0, orders: 0, revenue: 0 };
      }
      sourcesMap[key].orders += 1;
      if (["PAID", "SHIPPED", "DELIVERED"].includes(o.status)) {
        sourcesMap[key].revenue += o.totalAmount;
      }
    }

    const trafficSources = Object.values(sourcesMap)
      .sort((a, b) => b.revenue - a.revenue || b.views - a.views)
      .slice(0, 8);

    // 4. Ranking de Peças (Mais Vistas vs. Mais Vendidas)
    const productStatsMap: Record<
      string,
      { id: string; name: string; views: number; addToCarts: number; sold: number; revenue: number }
    > = {};

    for (const e of events) {
      if (
        (e.eventType === "PRODUCT_VIEW" || e.eventType === "ADD_TO_CART") &&
        e.productId
      ) {
        if (!productStatsMap[e.productId]) {
          productStatsMap[e.productId] = {
            id: e.productId,
            name: e.productName || e.productId,
            views: 0,
            addToCarts: 0,
            sold: 0,
            revenue: 0,
          };
        }
        if (e.eventType === "PRODUCT_VIEW") productStatsMap[e.productId].views += 1;
        if (e.eventType === "ADD_TO_CART") productStatsMap[e.productId].addToCarts += 1;
      }
    }

    for (const o of orders) {
      const isPaid = ["PAID", "SHIPPED", "DELIVERED"].includes(o.status);
      for (const item of o.items) {
        const pid = item.productId;
        if (!productStatsMap[pid]) {
          productStatsMap[pid] = {
            id: pid,
            name: item.product?.name || pid,
            views: 0,
            addToCarts: 0,
            sold: 0,
            revenue: 0,
          };
        }
        productStatsMap[pid].sold += item.quantity;
        if (isPaid) productStatsMap[pid].revenue += item.price * item.quantity;
      }
    }

    const topProducts = Object.values(productStatsMap)
      .sort((a, b) => b.sold - a.sold || b.views - a.views)
      .slice(0, 8);

    // 5. Performance de Cupons & Meios de Pagamento
    const couponsMap: Record<string, { code: string; uses: number; revenue: number }> = {};
    const paymentMap = { pix: { count: 0, revenue: 0 }, card: { count: 0, revenue: 0 } };

    for (const o of orders) {
      const isPaid = ["PAID", "SHIPPED", "DELIVERED"].includes(o.status);
      const pm = o.paymentMethod === "card" ? "card" : "pix";
      paymentMap[pm].count += 1;
      if (isPaid) paymentMap[pm].revenue += o.totalAmount;

      if (o.couponCode) {
        const code = o.couponCode.toUpperCase();
        if (!couponsMap[code]) couponsMap[code] = { code, uses: 0, revenue: 0 };
        couponsMap[code].uses += 1;
        if (isPaid) couponsMap[code].revenue += o.totalAmount;
      }
    }

    const topCoupons = Object.values(couponsMap)
      .sort((a, b) => b.uses - a.uses)
      .slice(0, 8);

    return NextResponse.json({
      days,
      summary: {
        totalPageViews,
        uniqueVisitors,
        totalOrders,
        paidOrdersCount: paidOrders.length,
        totalRevenue,
        avgTicket,
        conversionRate,
      },
      funnel: [
        { label: "Visitas Únicas", count: uniqueVisitors },
        { label: "Peças Visualizadas", count: productViews },
        { label: "Adições à Sacola", count: addToCarts },
        { label: "Início de Checkout", count: checkoutStarts },
        { label: "Pedidos Criados", count: totalOrders },
      ],
      dailySeries: Object.values(dailyMap),
      trafficSources,
      topProducts,
      topCoupons,
      paymentMethods: paymentMap,
    });
  } catch (error) {
    console.error("Erro em GET /api/admin/analytics:", error);
    return NextResponse.json(
      { error: "Erro ao carregar analytics da loja." },
      { status: 500 }
    );
  }
}
