import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { callGeminiJson, hasGeminiKey } from "@/lib/gemini";

interface AiInsightsPayload {
  executiveSummary: string;
  healthScore: number;
  mainBottleneck: {
    stage: string;
    diagnosis: string;
    fix: string;
  };
  productInsights: string[];
  channelInsights: string[];
  actionPlan7Days: {
    priority: "ALTA" | "MÉDIA";
    title: string;
    detail: string;
  }[];
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawDays = Number(body.days) || 30;
    const days = [7, 30, 90].includes(rawDays) ? rawDays : 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [events, orders, products, recentUserQuestions, leadsCount] =
      await Promise.all([
        prisma.analyticsEvent.findMany({
          where: { createdAt: { gte: since } },
          select: {
            eventType: true,
            path: true,
            productId: true,
            productName: true,
            utmSource: true,
            utmCampaign: true,
            sessionId: true,
          },
        }),
        prisma.order.findMany({
          where: { createdAt: { gte: since } },
          include: {
            items: {
              include: {
                product: { select: { name: true, sku: true } },
              },
            },
          },
        }),
        prisma.product.findMany({
          select: {
            id: true,
            name: true,
            sku: true,
            price: true,
            stock: true,
          },
          orderBy: { stock: "asc" },
          take: 40,
        }),
        prisma.chatMessage.findMany({
          where: { sender: "USER", createdAt: { gte: since } },
          select: { message: true },
          orderBy: { createdAt: "desc" },
          take: 20,
        }),
        prisma.newsletterLead.count({ where: { createdAt: { gte: since } } }),
      ]);

    const pageViews = events.filter((e) => e.eventType === "PAGE_VIEW");
    const uniqueSessions = new Set(pageViews.map((e) => e.sessionId).filter(Boolean));
    const uniqueVisitors =
      uniqueSessions.size > 0 ? uniqueSessions.size : pageViews.length;
    const productViews = events.filter((e) => e.eventType === "PRODUCT_VIEW").length;
    const addToCarts = events.filter((e) => e.eventType === "ADD_TO_CART").length;
    const checkoutStarts = events.filter((e) => e.eventType === "CHECKOUT_START").length;

    const paidOrders = orders.filter((o) =>
      ["PAID", "SHIPPED", "DELIVERED"].includes(o.status)
    );
    const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
    const conversionRate =
      uniqueVisitors > 0 ? Number(((orders.length / uniqueVisitors) * 100).toFixed(2)) : 0;

    // Origens
    const sourceCounts: Record<string, number> = {};
    for (const e of pageViews) {
      const src = e.utmSource || (e.path === "/instagram" ? "instagram_bio" : "direto");
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;
    }

    // Estoque baixo
    const lowStock = products.filter((p) => p.stock <= 3).map((p) => `${p.name} (${p.stock} un.)`);

    // Cupons usados
    const couponCounts: Record<string, number> = {};
    for (const o of orders) {
      if (o.couponCode) {
        couponCounts[o.couponCode] = (couponCounts[o.couponCode] || 0) + 1;
      }
    }

    const metricsSnapshot = {
      periodoDias: days,
      visitantesUnicos: uniqueVisitors,
      visualizacoesPagina: pageViews.length,
      pecasVisualizadas: productViews,
      adicoesSacola: addToCarts,
      iniciosCheckout: checkoutStarts,
      pedidosTotais: orders.length,
      pedidosPagos: paidOrders.length,
      faturamentoPagoBRL: Number(totalRevenue.toFixed(2)),
      taxaConversaoPercent: conversionRate,
      novosLeadsNewsletter: leadsCount,
      origensVisitas: sourceCounts,
      cuponsUsados: couponCounts,
      totalProdutosNoAcervo: products.length,
      pecasEstoqueBaixo: lowStock.slice(0, 8),
      ultimasDuvidasNoChat: recentUserQuestions.map((q) => q.message).slice(0, 10),
    };

    if (hasGeminiKey()) {
      try {
        const prompt = `Você é o Diretor de Growth e BI (Analytics) do e-commerce **FEMMI Joias** (Semijoias em Banho Ouro 18k/Ródio e Prata 925, Brasília/DF, com 5% OFF no PIX, desconto progressivo 2 peças = 5% / 3+ peças = 10%, e página /instagram para Bio).

Analise os dados REAIS dos últimos ${days} dias abaixo e gere um diagnóstico objetivo, honesto e 100% acionável em português do Brasil (se os números ainda forem baixos ou zerados por ser início de operação, diga claramente que é fase inicial de aquisição de tráfego e dê um plano prático para gerar as primeiras vendas):

DADOS REAIS DA LOJA:
${JSON.stringify(metricsSnapshot, null, 2)}

REGRAS:
- NUNCA invente números que não estão no JSON acima.
- NUNCA mencione Moissanite nem estojo de veludo.
- Seja conciso, direto e focado em ações que aumentam conversão e vendas no Instagram + Meta Ads.

Retorne APENAS JSON válido neste formato exato:
{
  "executiveSummary": "Resumo de 2 a 3 frases sobre o cenário atual da loja.",
  "healthScore": 72,
  "mainBottleneck": {
    "stage": "Nome da etapa do funil (ex: Aquisição de Tráfego, Página de Produto, Checkout)",
    "diagnosis": "Explicação curta baseada nos dados reais.",
    "fix": "Ação prática imediata para destravar essa etapa."
  },
  "productInsights": [
    "Insight real 1 sobre acervo/estoque/mix",
    "Insight real 2"
  ],
  "channelInsights": [
    "Insight real 1 sobre Instagram, UTMs, cupons ou leads",
    "Insight real 2"
  ],
  "actionPlan7Days": [
    { "priority": "ALTA", "title": "Ação 1 curta", "detail": "Como executar em 1 frase." },
    { "priority": "ALTA", "title": "Ação 2 curta", "detail": "Como executar em 1 frase." },
    { "priority": "MÉDIA", "title": "Ação 3 curta", "detail": "Como executar em 1 frase." },
    { "priority": "MÉDIA", "title": "Ação 4 curta", "detail": "Como executar em 1 frase." }
  ]
}`;

        const insights = await callGeminiJson<AiInsightsPayload>({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          temperature: 0.4,
          maxOutputTokens: 1200,
        });

        return NextResponse.json({
          engine: "gemini-2.5-flash",
          generatedAt: new Date().toISOString(),
          insights,
        });
      } catch (err) {
        console.warn("[analytics/ai-insights] Falha no Gemini, usando diagnóstico determinístico:", err);
      }
    }

    // Fallback determinístico baseado nos números reais
    const isEarlyTraffic = uniqueVisitors < 30;
    const fallbackInsights: AiInsightsPayload = {
      executiveSummary: isEarlyTraffic
        ? `Nos últimos ${days} dias a loja registrou ${uniqueVisitors} visitantes únicos e ${orders.length} pedidos. A estrutura técnica está pronta — o foco imediato agora é levar tráfego qualificado do @femmijoias.oficial e Meta Ads para /instagram.`
        : `Nos últimos ${days} dias foram ${uniqueVisitors} visitantes únicos, ${orders.length} pedidos (conversão de ${conversionRate}%) e R$ ${totalRevenue.toFixed(2)} em faturamento confirmado.`,
      healthScore: isEarlyTraffic ? 65 : conversionRate >= 2 ? 85 : 70,
      mainBottleneck: isEarlyTraffic
        ? {
            stage: "Aquisição de Tráfego",
            diagnosis: `Volume atual de ${uniqueVisitors} visitantes ainda é baixo para gerar vendas recorrentes.`,
            fix: "Atualize o link da Bio para /instagram, publique 3 Reels/semana com CTA de Direct e rode remarketing no Meta Ads com UTM.",
          }
        : {
            stage: addToCarts > orders.length * 3 ? "Fechamento / Checkout" : "Descoberta de Peças",
            diagnosis: `${addToCarts} adições à sacola resultaram em ${orders.length} pedidos.`,
            fix: "Destaque o desconto de 5% OFF no PIX, cupom BEMVINDA10 e frete grátis acima de R$ 350 nos anúncios de remarketing.",
          },
      productInsights: [
        lowStock.length > 0
          ? `Atenção ao estoque baixo em: ${lowStock.slice(0, 3).join(", ")}.`
          : `Seu acervo tem ${products.length} peças cadastradas sem alertas críticos de estoque.`,
        "Use a aba IA de Vendas para gerar roteiros de Reels e anúncios das 3 peças mais desejadas.",
      ],
      channelInsights: [
        `Leads capturados no período: ${leadsCount}. Exporte o CSV em Clientes & Leads para criar público semelhante no Meta Ads.`,
        "Utilize o Gerador de Links UTM abaixo para separar claramente o retorno de Reels, Stories, Bio e Influenciadoras.",
      ],
      actionPlan7Days: [
        {
          priority: "ALTA",
          title: "Conectar Link da Bio com UTM",
          detail: "Coloque https://www.femmijoias.com.br/instagram?utm_source=instagram_bio na Bio do @femmijoias.oficial.",
        },
        {
          priority: "ALTA",
          title: "Publicar 3 Reels com gatilho de Direct",
          detail: "Use a aba IA de Vendas para gerar roteiros de 15s e envie o link direto /produto/SKU no Direct.",
        },
        {
          priority: "MÉDIA",
          title: "Ativar 1 campanha de Remarketing no Meta Ads",
          detail: "Segmente quem engajou no Instagram nos últimos 30 dias oferecendo 5% OFF no PIX + cupom BEMVINDA10.",
        },
        {
          priority: "MÉDIA",
          title: "Criar cupom nominal para 2 micro-influenciadoras",
          detail: "Cadastre cupons exclusivos na aba Cupons e acompanhe o faturamento de cada uma aqui no Analytics.",
        },
      ],
    };

    return NextResponse.json({
      engine: "deterministic-fallback",
      generatedAt: new Date().toISOString(),
      insights: fallbackInsights,
    });
  } catch (error) {
    console.error("Erro em POST /api/admin/analytics/ai-insights:", error);
    return NextResponse.json(
      { error: "Erro ao gerar diagnóstico inteligente." },
      { status: 500 }
    );
  }
}
