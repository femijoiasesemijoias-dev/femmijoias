"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Search,
  Truck,
  CheckCircle2,
  Clock,
  Sparkles,
  Loader2,
  Package,
} from "lucide-react";

const STATUS_STEP: Record<string, { label: string; step: number }> = {
  PENDING: { label: "Aguardando Pagamento", step: 1 },
  PAID: { label: "Pagamento Confirmado • Em Preparo", step: 2 },
  SHIPPED: { label: "Enviado • Em Trânsito", step: 3 },
  DELIVERED: { label: "Entregue", step: 4 },
  CANCELLED: { label: "Cancelado", step: 0 },
};

export default function RastrearPedidoPage() {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<any>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderId.replace(/^#/, "").trim(),
          email: email.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Pedido não encontrado.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Erro ao consultar pedido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const info = order ? STATUS_STEP[order.status] || STATUS_STEP.PENDING : null;

  return (
    <div className="min-h-screen bg-[#fbf8f3] dark:bg-[#0f0e0d] text-[#1f1b18] dark:text-stone-100">
      <header className="border-b border-stone-200/70 dark:border-stone-800/70 bg-[#fbf8f3]/90 dark:bg-[#0f0e0d]/90 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 hover:text-brand-gold dark:text-stone-300"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar à Loja
          </Link>
          <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-[0.25em] text-stone-950 dark:text-white"
          >
            FEMMI
          </Link>
          <Link
            href="/minha-conta"
            className="text-xs font-semibold text-brand-gold hover:underline"
          >
            Minha Conta
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold mb-3">
            <Truck className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl font-light text-stone-950 dark:text-white">
            Rastrear meu <span className="italic font-semibold text-brand-gold">Pedido</span>
          </h1>
          <p className="mt-2 text-xs text-stone-500">
            Informe o código do pedido e o e-mail usado na compra para acompanhar cada etapa da entrega.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/70 p-6 space-y-4 shadow-xs"
        >
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              Código do Pedido
            </label>
            <input
              type="text"
              required
              placeholder="Ex: a1b2c3d4 (os 8 primeiros dígitos ou código completo)"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3.5 py-2.5 text-xs font-mono focus:border-brand-gold focus:outline-none dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              E-mail da Compra
            </label>
            <input
              type="email"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3.5 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-3 text-xs text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Consultar Status
          </button>
        </form>

        {order && info && (
          <div className="mt-6 rounded-2xl border border-brand-gold/40 bg-white dark:bg-stone-900/70 p-6 space-y-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-stone-950 dark:text-white block">
                  Pedido #{order.id.slice(0, 8).toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-brand-gold">{info.label}</span>
              </div>
              <span className="text-sm font-bold text-stone-950 dark:text-white">
                R$ {Number(order.totalAmount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </span>
            </div>

            {order.status !== "CANCELLED" && (
              <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                {[
                  { step: 1, label: "Recebido", Icon: Clock },
                  { step: 2, label: "Pago", Icon: CheckCircle2 },
                  { step: 3, label: "Enviado", Icon: Truck },
                  { step: 4, label: "Entregue", Icon: Sparkles },
                ].map(({ step, label, Icon }) => {
                  const done = info.step >= step;
                  return (
                    <div key={step} className="flex flex-col items-center gap-1">
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          done ? "bg-brand-gold text-white" : "bg-stone-100 dark:bg-stone-800 text-stone-400"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className={done ? "font-semibold" : "text-stone-400"}>{label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {order.trackingCode && (
              <div className="rounded-lg bg-stone-50 dark:bg-stone-950 p-3 text-xs flex items-center gap-2">
                <Package className="h-4 w-4 text-brand-gold" />
                <span>Código de Rastreio:</span>
                <strong className="font-mono">{order.trackingCode}</strong>
              </div>
            )}

            <div className="space-y-2 pt-2">
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex items-center gap-3 text-xs">
                  <div className="relative h-10 w-10 rounded overflow-hidden bg-stone-100 shrink-0">
                    <Image
                      src={item.product?.images?.[0]?.url || "/ring_gold.png"}
                      alt={item.product?.name || "Peça FEMMI"}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <span className="font-semibold block">{item.product?.name}</span>
                    <span className="text-stone-500">Qtd: {item.quantity}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
