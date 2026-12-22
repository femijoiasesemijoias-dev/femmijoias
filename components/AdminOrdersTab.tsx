"use client";

import React, { useState, useEffect } from "react";
import {
  Package,
  Truck,
  CheckCircle2,
  MessageCircle,
  MapPin,
  Save,
  RefreshCw,
  DollarSign,
  ShoppingBag,
  Clock,
} from "lucide-react";

interface AdminOrder {
  id: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  totalAmount: number;
  shippingPrice: number;
  shippingService?: string | null;
  paymentMethod?: string | null;
  couponCode?: string | null;
  trackingCode?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  shippingZipcode?: string | null;
  shippingAddress?: string | null;
  shippingNumber?: string | null;
  shippingCity?: string | null;
  shippingState?: string | null;
  utmSource?: string | null;
  utmCampaign?: string | null;
  createdAt: string;
  user?: { name?: string | null; email: string } | null;
  items: {
    id: string;
    quantity: number;
    price: number;
    product: { id: string; name: string; sku: string };
  }[];
}

export default function AdminOrdersTab() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { status: AdminOrder["status"]; trackingCode: string }>
  >({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders");
      if (res.ok) {
        const data: AdminOrder[] = await res.json();
        setOrders(data);
        const initDrafts: Record<
          string,
          { status: AdminOrder["status"]; trackingCode: string }
        > = {};
        for (const o of data) {
          initDrafts[o.id] = {
            status: o.status,
            trackingCode: o.trackingCode || "",
          };
        }
        setDrafts(initDrafts);
      }
    } catch {
      // ignora erro de rede
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleUpdateOrder = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          status: draft.status,
          trackingCode: draft.trackingCode,
        }),
      });
      if (res.ok) {
        setFeedback(`Pedido #${id.slice(0, 8).toUpperCase()} atualizado com sucesso!`);
        await loadOrders();
      }
    } finally {
      setSavingId(null);
    }
  };

  const paidOrders = orders.filter((o) =>
    ["PAID", "SHIPPED", "DELIVERED"].includes(o.status)
  );
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const avgTicket = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

  return (
    <div className="space-y-6">
      {/* KPIs de Vendas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Faturamento Confirmado</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            R$ {totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Pedidos Totais</span>
            <ShoppingBag className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            {orders.length}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Aguardando Pagamento</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Ticket Médio</span>
            <CheckCircle2 className="h-4 w-4 text-brand-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-stone-950 dark:text-white">
            R$ {avgTicket.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Cabeçalho + Ação Atualizar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-brand-gold" />
          <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
            Gestão de Pedidos &amp; Envios
          </h2>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-1.5 text-xs font-semibold hover:border-brand-gold cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Atualizar
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-400 px-4 py-2.5 text-xs font-medium">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-stone-400">
          Carregando pedidos...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 p-12 text-center text-xs text-stone-500">
          Nenhum pedido registrado ainda. Assim que suas clientes finalizarem compras na loja, eles aparecerão aqui com endereço, WhatsApp e rastreio.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const draft = drafts[order.id] || {
              status: order.status,
              trackingCode: order.trackingCode || "",
            };
            const buyerName = order.customerName || order.user?.name || "Cliente FEMMI";
            const buyerEmail = order.customerEmail || order.user?.email || "—";
            const cleanPhone = (order.customerPhone || "").replace(/\D/g, "");
            const waUrl = cleanPhone
              ? `https://wa.me/${cleanPhone.startsWith("55") ? cleanPhone : "55" + cleanPhone}?text=${encodeURIComponent(
                  `Olá ${buyerName}! Aqui é da FEMMI Joias sobre o seu pedido #${order.id.slice(0, 8).toUpperCase()}.`
                )}`
              : null;

            return (
              <div
                key={order.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold text-stone-950 dark:text-white">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                        {buyerName}
                      </span>
                      <span className="text-xs text-stone-400">({buyerEmail})</span>
                      {order.couponCode && (
                        <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[10px] font-bold text-brand-gold">
                          Cupom: {order.couponCode}
                        </span>
                      )}
                      {order.utmSource && (
                        <span className="rounded-full bg-blue-100 dark:bg-blue-950/60 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                          Origem: {order.utmSource}
                          {order.utmCampaign ? ` / ${order.utmCampaign}` : ""}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-stone-400">
                      {new Date(order.createdAt).toLocaleString("pt-BR")} •{" "}
                      {(order.paymentMethod || "pix").toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    )}
                    <span className="text-base font-bold text-brand-gold">
                      R$ {order.totalAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Itens */}
                  <div>
                    <strong className="block text-stone-700 dark:text-stone-300 mb-1.5">
                      Peças do Pedido
                    </strong>
                    <ul className="space-y-1 text-stone-600 dark:text-stone-400">
                      {order.items.map((i) => (
                        <li key={i.id}>
                          {i.quantity}× <strong>{i.product.name}</strong> ({i.product.sku}) — R${" "}
                          {i.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Endereço de entrega */}
                  <div>
                    <strong className="flex items-center gap-1 text-stone-700 dark:text-stone-300 mb-1.5">
                      <MapPin className="h-3.5 w-3.5 text-brand-gold" /> Endereço de Entrega
                    </strong>
                    {order.shippingAddress ? (
                      <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
                        {order.shippingAddress}, {order.shippingNumber || "S/N"}
                        <br />
                        {order.shippingCity}/{order.shippingState} — CEP {order.shippingZipcode}
                        {order.customerPhone ? ` • Tel: ${order.customerPhone}` : ""}
                      </p>
                    ) : (
                      <p className="text-stone-400 italic">Endereço não informado neste pedido.</p>
                    )}
                  </div>
                </div>

                {/* Controles de Status e Rastreio */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-stone-100 dark:border-stone-800">
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [order.id]: {
                          ...draft,
                          status: e.target.value as AdminOrder["status"],
                        },
                      }))
                    }
                    className="rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs font-semibold dark:text-white"
                  >
                    <option value="PENDING">Aguardando Pagamento</option>
                    <option value="PAID">Pago (Em Preparo)</option>
                    <option value="SHIPPED">Enviado</option>
                    <option value="DELIVERED">Entregue</option>
                    <option value="CANCELLED">Cancelado</option>
                  </select>

                  <div className="relative flex-1">
                    <Truck className="absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Código de rastreio (ex: BR123456789BR)"
                      value={draft.trackingCode}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, trackingCode: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 pl-8 pr-3 py-2 text-xs font-mono dark:text-white"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingId === order.id}
                    onClick={() => handleUpdateOrder(order.id)}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-stone-950 px-4 text-xs font-bold text-white hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingId === order.id ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
