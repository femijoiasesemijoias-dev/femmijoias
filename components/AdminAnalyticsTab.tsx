"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  ShoppingBag,
  DollarSign,
  RefreshCw,
  Tag,
  Globe,
  CreditCard,
  QrCode,
  Link2,
  Copy,
  Check,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface AnalyticsResponse {
  days: number;
  summary: {
    totalPageViews: number;
    uniqueVisitors: number;
    totalOrders: number;
    paidOrdersCount: number;
    totalRevenue: number;
    avgTicket: number;
    conversionRate: number;
  };
  funnel: { label: string; count: number }[];
  dailySeries: {
    date: string;
    label: string;
    views: number;
    orders: number;
    revenue: number;
  }[];
  trafficSources: {
    source: string;
    views: number;
    orders: number;
    revenue: number;
  }[];
  topProducts: {
    id: string;
    name: string;
    views: number;
    addToCarts: number;
    sold: number;
    revenue: number;
  }[];
  topCoupons: { code: string; uses: number; revenue: number }[];
  paymentMethods: {
    pix: { count: number; revenue: number };
    card: { count: number; revenue: number };
  };
}

export default function AdminAnalyticsTab() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [chartMetric, setChartMetric] = useState<"views" | "revenue">("views");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Agente Analista de Growth & BI (Gemini)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiEngine, setAiEngine] = useState<string>("");
  const [aiInsights, setAiInsights] = useState<{
    executiveSummary: string;
    healthScore: number;
    mainBottleneck: { stage: string; diagnosis: string; fix: string };
    productInsights: string[];
    channelInsights: string[];
    actionPlan7Days: { priority: "ALTA" | "MÉDIA"; title: string; detail: string }[];
  } | null>(null);

  const handleGenerateAiInsights = async () => {
    setAiLoading(true);
    try {
      const res = await fetch("/api/admin/analytics/ai-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days }),
      });
      if (res.ok) {
        const json = await res.json();
        setAiInsights(json.insights);
        setAiEngine(json.engine || "");
      }
    } finally {
      setAiLoading(false);
    }
  };

  // Gerador de Links UTM para Meta Ads / Google Ads / Influenciadoras
  const [utmPath, setUtmPath] = useState("/instagram");
  const [utmSource, setUtmSource] = useState("meta_ads");
  const [utmCampaign, setUtmCampaign] = useState("remarketing_30d");
  const [copiedUtm, setCopiedUtm] = useState(false);

  const generatedUtmUrl = (() => {
    const cleanPath = utmPath.startsWith("/") ? utmPath : `/${utmPath}`;
    const cleanCampaign = utmCampaign
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_-]/g, "");
    const params = new URLSearchParams();
    if (utmSource) params.set("utm_source", utmSource);
    if (cleanCampaign) params.set("utm_campaign", cleanCampaign);
    return `https://www.femmijoias.com.br${cleanPath}?${params.toString()}`;
  })();

  const handleCopyUtm = async () => {
    try {
      await navigator.clipboard.writeText(generatedUtmUrl);
      setCopiedUtm(true);
      setTimeout(() => setCopiedUtm(false), 2000);
    } catch {}
  };

  const loadAnalytics = async (period: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?days=${period}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(days);
  }, [days]);

  if (loading || !data) {
    return (
      <div className="py-16 text-center text-xs text-stone-400">
        Calculando métricas e funil de conversão...
      </div>
    );
  }

  const {
    summary,
    funnel,
    dailySeries,
    trafficSources,
    topProducts,
    topCoupons,
    paymentMethods,
  } = data;

  const maxChartVal = Math.max(
    1,
    ...dailySeries.map((d) => (chartMetric === "views" ? d.views : d.revenue))
  );
  const maxFunnel = Math.max(1, funnel[0]?.count || 1);
  const totalPmCount = paymentMethods.pix.count + paymentMethods.card.count;
  const pixShare =
    totalPmCount > 0 ? Math.round((paymentMethods.pix.count / totalPmCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header + Seletor de Período */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-brand-gold" />
          <div>
            <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
              Analytics &amp; Funil de Conversão
            </h2>
            <p className="text-[11px] text-stone-500">
              Telemetria nativa first-party (sem bloqueio por AdBlock) + dados reais do Supabase.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-0.5">
            {([7, 30, 90] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setDays(p)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  days === p
                    ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                    : "text-stone-500 hover:text-stone-900 dark:text-stone-400"
                }`}
              >
                {p} dias
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => loadAnalytics(days)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-brand-gold cursor-pointer"
            title="Atualizar analytics"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Agente Analista de Growth & BI (Google Gemini) */}
      <div className="rounded-2xl border border-brand-gold/40 bg-gradient-to-br from-[#161412] via-[#1d1916] to-[#161412] text-white p-6 space-y-5 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center text-brand-gold shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold">
                Diretor Comercial IA • Google Gemini
              </span>
              <h3 className="font-serif text-lg font-light text-white">
                Diagnóstico Inteligente dos Últimos {days} Dias
              </h3>
              <p className="text-xs text-stone-300 mt-0.5">
                Cruza seu funil, estoque, origens UTM, cupons e dúvidas da Consultora Femmi para gerar um plano prático de aumento de vendas.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={aiLoading}
            onClick={handleGenerateAiInsights}
            className="shrink-0 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-gold px-5 text-xs font-bold uppercase tracking-wider text-stone-950 hover:bg-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Analisando dados...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />{" "}
                {aiInsights ? "Atualizar Diagnóstico IA" : "Analisar com IA (Gemini)"}
              </>
            )}
          </button>
        </div>

        {aiInsights && (
          <div className="pt-4 border-t border-white/10 space-y-5">
            {/* Resumo + Score + Gargalo Principal */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold">
                    Resumo Executivo ({aiEngine === "gemini-2.5-flash" ? "Gemini 2.5 Flash" : "Análise Local"})
                  </span>
                  <span className="rounded-full bg-brand-gold/20 px-2.5 py-0.5 text-xs font-bold text-brand-gold">
                    Saúde: {aiInsights.healthScore}/100
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-stone-200">
                  {aiInsights.executiveSummary}
                </p>
              </div>

              <div className="lg:col-span-5 rounded-xl bg-amber-500/10 border border-amber-400/30 p-4 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <AlertCircle className="h-3.5 w-3.5" /> Gargalo Principal: {aiInsights.mainBottleneck.stage}
                </span>
                <p className="text-xs text-stone-200">{aiInsights.mainBottleneck.diagnosis}</p>
                <p className="text-xs text-emerald-300 font-medium pt-1">
                  → Ação imediata: {aiInsights.mainBottleneck.fix}
                </p>
              </div>
            </div>

            {/* Insights de Produtos e Canais */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                <strong className="text-brand-gold uppercase text-[10px] tracking-wider block">
                  Insights de Produtos &amp; Estoque
                </strong>
                <ul className="space-y-1.5 text-stone-200">
                  {aiInsights.productInsights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-brand-gold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                <strong className="text-brand-gold uppercase text-[10px] tracking-wider block">
                  Insights de Canais, UTMs &amp; Cupons
                </strong>
                <ul className="space-y-1.5 text-stone-200">
                  {aiInsights.channelInsights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-brand-gold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Plano de Ação 7 Dias */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <strong className="text-brand-gold uppercase text-[10px] tracking-wider block mb-3">
                Plano de Ação Priorizado (Próximos 7 Dias)
              </strong>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aiInsights.actionPlan7Days.map((act, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-black/30 border border-white/10 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          act.priority === "ALTA"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-stone-700 text-stone-300"
                        }`}
                      >
                        {act.priority}
                      </span>
                      <strong className="text-white">{act.title}</strong>
                    </div>
                    <p className="text-stone-300 pl-5">{act.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* KPIs do Período */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Visitantes Únicos</span>
            <Users className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            {summary.uniqueVisitors}
          </p>
          <span className="text-[11px] text-stone-400">
            {summary.totalPageViews} visualizações de página
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Taxa de Conversão</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary.conversionRate}%
          </p>
          <span className="text-[11px] text-stone-400">
            {summary.totalOrders} pedidos ({summary.paidOrdersCount} pagos)
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Faturamento ({days}d)</span>
            <DollarSign className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            R$ {summary.totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[11px] text-stone-400">
            Ticket médio: R$ {summary.avgTicket.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Mix de Pagamento</span>
            <ShoppingBag className="h-4 w-4 text-brand-gold" />
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <QrCode className="h-3.5 w-3.5" /> PIX {pixShare}%
            </span>
            <span className="inline-flex items-center gap-1 text-stone-600 dark:text-stone-300">
              <CreditCard className="h-3.5 w-3.5" /> Cartão {100 - pixShare}%
            </span>
          </div>
          <span className="mt-1 block text-[11px] text-stone-400">
            {paymentMethods.pix.count} PIX • {paymentMethods.card.count} Cartão
          </span>
        </div>
      </div>

      {/* Gráfico Diário + Funil de Conversão */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gráfico de Barras Diário */}
        <div className="lg:col-span-7 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white">
                Evolução Diária (últimos {dailySeries.length} dias)
              </h3>
              <p className="text-[11px] text-stone-400">
                Acompanhe o impacto dos seus Reels e Stories dia a dia
              </p>
            </div>
            <div className="flex rounded-lg bg-stone-100 dark:bg-stone-950 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setChartMetric("views")}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  chartMetric === "views"
                    ? "bg-white dark:bg-stone-800 text-stone-950 dark:text-white shadow-2xs"
                    : "text-stone-500"
                }`}
              >
                Visitas
              </button>
              <button
                type="button"
                onClick={() => setChartMetric("revenue")}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  chartMetric === "revenue"
                    ? "bg-white dark:bg-stone-800 text-stone-950 dark:text-white shadow-2xs"
                    : "text-stone-500"
                }`}
              >
                Receita (R$)
              </button>
            </div>
          </div>

          <div className="h-48 flex items-end gap-1.5 sm:gap-2 pt-4">
            {dailySeries.map((day) => {
              const val = chartMetric === "views" ? day.views : day.revenue;
              const pct = Math.max(4, Math.round((val / maxChartVal) * 100));
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 bg-stone-950 text-white text-[10px] px-2 py-0.5 rounded whitespace-nowrap pointer-events-none z-10">
                    {chartMetric === "views"
                      ? `${day.views} visitas`
                      : `R$ ${day.revenue.toFixed(0)}`}
                  </div>
                  <div
                    className={`w-full rounded-t transition-all duration-300 ${
                      chartMetric === "views"
                        ? "bg-brand-gold/80 group-hover:bg-brand-gold"
                        : "bg-emerald-500/80 group-hover:bg-emerald-500"
                    }`}
                    style={{ height: `${val === 0 ? 3 : pct}%` }}
                  />
                  <span className="mt-2 text-[9px] text-stone-400 truncate max-w-full">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Funil de Conversão */}
        <div className="lg:col-span-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6">
          <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white mb-1">
            Funil de Conversão
          </h3>
          <p className="text-[11px] text-stone-400 mb-5">
            Onde suas visitantes do Instagram estão avançando ou parando
          </p>

          <div className="space-y-3.5">
            {funnel.map((step, idx) => {
              const widthPct = Math.max(
                step.count > 0 ? 8 : 2,
                Math.round((step.count / maxFunnel) * 100)
              );
              const prevCount = idx > 0 ? funnel[idx - 1].count : step.count;
              const stepRate =
                idx > 0 && prevCount > 0
                  ? `${Math.round((step.count / prevCount) * 100)}%`
                  : idx === 0
                  ? "100%"
                  : "0%";

              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-700 dark:text-stone-300">
                      {step.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-950 dark:text-white">
                        {step.count}
                      </span>
                      <span className="text-[10px] text-stone-400 w-9 text-right">
                        {stepRate}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        idx === funnel.length - 1 ? "bg-emerald-500" : "bg-brand-gold"
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Gerador de Links UTM para Anúncios Pagos e Influenciadoras */}
      <div className="rounded-xl border border-brand-gold/30 bg-white dark:bg-stone-900 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-brand-gold" />
          <div>
            <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white">
              Gerador de Links Rastreáveis (Meta Ads, Google Ads &amp; Influenciadoras)
            </h3>
            <p className="text-[11px] text-stone-500">
              Use o link gerado abaixo nos seus anúncios pagos, Stories ou Bio para medir exatamente quantas vendas cada campanha gerou neste painel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300 mb-1">
              Página de Destino
            </label>
            <input
              type="text"
              value={utmPath}
              onChange={(e) => setUtmPath(e.target.value)}
              placeholder="/instagram ou /produto/ring-eden"
              list="utm-paths"
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs dark:text-white"
            />
            <datalist id="utm-paths">
              <option value="/instagram">Link da Bio (/instagram)</option>
              <option value="/">Vitrine Principal (/)</option>
              <option value="/produto/ring-eden">Produto específico (/produto/SKU)</option>
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300 mb-1">
              Canal (utm_source)
            </label>
            <select
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs dark:text-white"
            >
              <option value="meta_ads">Meta Ads (Instagram / Facebook)</option>
              <option value="google_ads">Google Ads / Shopping</option>
              <option value="instagram_stories">Instagram Stories</option>
              <option value="instagram_bio">Instagram Bio</option>
              <option value="influenciadora">Influenciadora / Parceria</option>
              <option value="whatsapp">WhatsApp VIP</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300 mb-1">
              Nome da Campanha (utm_campaign)
            </label>
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              placeholder="Ex: remarketing_30d, reels_mix"
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-lg bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-2.5">
          <code className="flex-1 text-[11px] text-stone-700 dark:text-stone-300 break-all px-1">
            {generatedUtmUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyUtm}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-md bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 px-4 py-2 text-xs font-bold hover:bg-brand-gold hover:text-white transition-colors cursor-pointer"
          >
            {copiedUtm ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedUtm ? "Copiado!" : "Copiar Link"}
          </button>
        </div>
      </div>

      {/* Tabelas: Origem de Tráfego (UTM) + Ranking de Peças + Cupons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Origens / UTMs */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="h-4 w-4 text-brand-gold" />
            <h3 className="font-serif text-sm font-semibold text-stone-950 dark:text-white">
              Origens &amp; Campanhas (UTM)
            </h3>
          </div>
          {trafficSources.length === 0 ? (
            <p className="text-xs text-stone-400 py-6 text-center">
              Aguardando primeiras visitas rastreadas.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {trafficSources.map((s) => (
                <div
                  key={s.source}
                  className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2"
                >
                  <div>
                    <strong className="text-stone-900 dark:text-white block">
                      {s.source}
                    </strong>
                    <span className="text-[10px] text-stone-400">
                      {s.views} visitas • {s.orders} pedidos
                    </span>
                  </div>
                  <span className="font-bold text-brand-gold">
                    R$ {s.revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ranking Mais Vistas vs Mais Vendidas */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-brand-gold" />
            <h3 className="font-serif text-sm font-semibold text-stone-950 dark:text-white">
              Peças: Vistas vs. Vendidas
            </h3>
          </div>
          {topProducts.length === 0 ? (
            <p className="text-xs text-stone-400 py-6 text-center">
              Nenhuma peça visualizada ou vendida no período.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {topProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2 gap-2"
                >
                  <div className="min-w-0">
                    <strong className="text-stone-900 dark:text-white block truncate">
                      {p.name}
                    </strong>
                    <span className="text-[10px] text-stone-400">
                      {p.views} vistas • {p.addToCarts} na sacola
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    {p.sold} vend.
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Performance de Cupons */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Tag className="h-4 w-4 text-brand-gold" />
            <h3 className="font-serif text-sm font-semibold text-stone-950 dark:text-white">
              Desempenho de Cupons
            </h3>
          </div>
          {topCoupons.length === 0 ? (
            <p className="text-xs text-stone-400 py-6 text-center">
              Nenhum cupom utilizado em pedidos no período.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {topCoupons.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2"
                >
                  <div>
                    <strong className="font-mono text-stone-900 dark:text-white block">
                      {c.code}
                    </strong>
                    <span className="text-[10px] text-stone-400">
                      {c.uses} {c.uses === 1 ? "pedido" : "pedidos"}
                    </span>
                  </div>
                  <span className="font-bold text-brand-gold">
                    R$ {c.revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
