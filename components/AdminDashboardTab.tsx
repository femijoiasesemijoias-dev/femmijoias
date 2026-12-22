"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  DollarSign,
  ShoppingBag,
  Users,
  AlertTriangle,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Mail,
  Star,
  Tag,
  Package,
  ArrowRight,
} from "lucide-react";

interface DashboardData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    paidOrdersCount: number;
    pendingOrdersCount: number;
    avgTicket: number;
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    usersCount: number;
    newsletterCount: number;
    contactsCount: number;
    reviewsCount: number;
    activeCouponsCount: number;
    activeBannersCount: number;
  };
  lowStockProducts: {
    id: string;
    name: string;
    sku: string;
    stock: number;
    price: number;
    images: { url: string }[];
  }[];
  recentOrders: {
    id: string;
    status: string;
    totalAmount: number;
    customerName?: string | null;
    customerEmail?: string | null;
    createdAt: string;
  }[];
}

interface AdminDashboardTabProps {
  onNavigateTab: (
    tab:
      | "dashboard"
      | "orders"
      | "products"
      | "banners"
      | "coupons"
      | "customers"
      | "reviews"
      | "settings"
  ) => void;
}

export default function AdminDashboardTab({
  onNavigateTab,
}: AdminDashboardTabProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      // ignora erro de rede
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div className="py-16 text-center text-xs text-stone-400">
        Carregando indicadores executivos da FEMMI...
      </div>
    );
  }

  const { kpis, lowStockProducts, recentOrders } = data;

  return (
    <div className="space-y-8">
      {/* Banner Boas-vindas Executivo — Off-White */}
      <div className="rounded-2xl border border-[#e5dfd5] bg-[#f3efe9] text-[#24201c] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-brand-gold-dark">
            <Sparkles className="h-3.5 w-3.5" /> Painel Executivo FEMMI Joias
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-semibold text-[#1f1b18]">
            Visão Geral da Operação
          </h2>
          <p className="mt-1.5 text-xs text-stone-600 max-w-xl">
            Acompanhe vendas, estoque, clientes, avaliações e canais de marketing em tempo real.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab("products")}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#24201c] px-4 text-xs font-bold text-white hover:bg-brand-gold-dark transition-colors cursor-pointer"
          >
            + Nova Peça
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("coupons")}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#d9d0c3] bg-white px-4 text-xs font-semibold text-stone-700 hover:border-brand-gold hover:text-brand-gold-dark transition-colors cursor-pointer"
          >
            <Tag className="h-3.5 w-3.5" /> Criar Cupom
          </button>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#d9d0c3] bg-white text-stone-600 hover:border-brand-gold hover:text-brand-gold-dark transition-colors cursor-pointer"
            title="Atualizar dados"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Faturamento Pago</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            R$ {kpis.totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-1 block text-[11px] text-stone-400">
            Ticket médio: R$ {kpis.avgTicket.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab("orders")}
          className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-2xs hover:border-brand-gold transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Pedidos</span>
            <ShoppingBag className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            {kpis.totalOrders}
          </p>
          <span className="mt-1 block text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            {kpis.pendingOrdersCount} aguardando pagamento
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("products")}
          className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-2xs hover:border-brand-gold transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Acervo Ativo</span>
            <Package className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            {kpis.totalProducts} peças
          </p>
          <span className="mt-1 block text-[11px] text-stone-400">
            {kpis.lowStockCount} com estoque baixo (≤ 3)
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("customers")}
          className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-2xs hover:border-brand-gold transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Clientes &amp; Leads</span>
            <Users className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            {kpis.usersCount} clientes
          </p>
          <span className="mt-1 block text-[11px] text-stone-400">
            {kpis.newsletterCount} leads • {kpis.contactsCount} mensagens
          </span>
        </button>
      </div>

      {/* KPIs Secundários */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab("coupons")}
          className="flex items-center justify-between rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-5 py-4 hover:border-brand-gold transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Tag className="h-4 w-4 text-brand-gold" />
            <div className="text-left">
              <span className="block text-xs font-semibold text-stone-900 dark:text-white">
                Cupons Ativos
              </span>
              <span className="text-[11px] text-stone-400">Campanhas &amp; influenciadoras</span>
            </div>
          </div>
          <span className="text-lg font-bold text-brand-gold">{kpis.activeCouponsCount}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("reviews")}
          className="flex items-center justify-between rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-5 py-4 hover:border-brand-gold transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Star className="h-4 w-4 text-brand-gold" />
            <div className="text-left">
              <span className="block text-xs font-semibold text-stone-900 dark:text-white">
                Avaliações (UGC)
              </span>
              <span className="text-[11px] text-stone-400">Prova social nas peças</span>
            </div>
          </div>
          <span className="text-lg font-bold text-brand-gold">{kpis.reviewsCount}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("customers")}
          className="flex items-center justify-between rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-5 py-4 hover:border-brand-gold transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-brand-gold" />
            <div className="text-left">
              <span className="block text-xs font-semibold text-stone-900 dark:text-white">
                Mensagens de Contato
              </span>
              <span className="text-[11px] text-stone-400">Formulário Fale Conosco</span>
            </div>
          </div>
          <span className="text-lg font-bold text-brand-gold">{kpis.contactsCount}</span>
        </button>
      </div>

      {/* Grid Inferior: Alertas de Estoque + Últimos Pedidos + Links de Marketing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerta de Estoque Baixo */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white">
                Alertas de Estoque Baixo
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("products")}
              className="text-xs font-semibold text-brand-gold hover:underline cursor-pointer"
            >
              Gerenciar acervo
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 py-6 text-center bg-emerald-50/50 dark:bg-emerald-950/20 rounded-lg">
              Tudo certo! Nenhuma peça com estoque crítico no momento.
            </p>
          ) : (
            <div className="space-y-2.5">
              {lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-stone-100 dark:border-stone-800 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-10 w-10 rounded overflow-hidden bg-stone-100 shrink-0">
                      <Image
                        src={p.images?.[0]?.url || "/ring_gold.png"}
                        alt={p.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <strong className="block truncate text-stone-900 dark:text-white">
                        {p.name}
                      </strong>
                      <span className="text-[10px] font-mono text-stone-400">{p.sku}</span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      p.stock <= 0
                        ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                    }`}
                  >
                    {p.stock <= 0 ? "Esgotado" : `${p.stock} un.`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Últimos Pedidos + Atalhos Comerciais */}
        <div className="space-y-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white">
                Últimos Pedidos
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("orders")}
                className="text-xs font-semibold text-brand-gold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Ver todos <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {recentOrders.length === 0 ? (
              <p className="text-xs text-stone-400 py-6 text-center">
                Ainda não há pedidos registrados.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-lg border border-stone-100 dark:border-stone-800 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-stone-900 dark:text-white">
                        #{o.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="ml-2 text-stone-500">
                        {o.customerName || o.customerEmail || "Cliente"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase text-brand-gold">
                        {o.status}
                      </span>
                      <span className="font-bold text-stone-900 dark:text-white">
                        R$ {o.totalAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Links Rápidos de Marketing & Integração */}
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
              Atalhos de Marketing &amp; Canais
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <Link
                href="/instagram"
                target="_blank"
                className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 px-3 py-2.5 hover:border-brand-gold transition-colors"
              >
                <span className="font-semibold">Link da Bio (/instagram)</span>
                <ExternalLink className="h-3.5 w-3.5 text-brand-gold" />
              </Link>
              <a
                href="/api/catalog/meta"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 px-3 py-2.5 hover:border-brand-gold transition-colors"
              >
                <span className="font-semibold">Feed Meta Shopping (XML)</span>
                <ExternalLink className="h-3.5 w-3.5 text-brand-gold" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
