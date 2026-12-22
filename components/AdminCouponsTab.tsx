"use client";

import React, { useState, useEffect } from "react";
import { Tag, Plus, Trash2, CheckCircle2, AlertCircle, Calendar, Percent, Edit3, Power } from "lucide-react";

interface CouponItem {
  id: string;
  code: string;
  discountPercent: number;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminCouponsTab() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("10");
  const [expiresDate, setExpiresDate] = useState(() => {
    const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return d.toISOString().split("T")[0];
  });
  const [isActive, setIsActive] = useState(true);

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons");
      if (res.ok) {
        const data = await res.json();
        setCoupons(Array.isArray(data) ? data : []);
      }
    } catch {
      setFeedback({ type: "error", text: "Não foi possível carregar os cupons." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);

    try {
      const expiresAtIso = new Date(`${expiresDate}T23:59:59.000Z`).toISOString();
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountPercent: Number(discountPercent),
          expiresAt: expiresAtIso,
          isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Erro ao salvar cupom." });
        return;
      }

      setFeedback({
        type: "success",
        text: `Cupom ${data.coupon.code} (${data.coupon.discountPercent}% OFF) salvo com sucesso!`,
      });
      setCode("");
      await loadCoupons();
    } catch {
      setFeedback({ type: "error", text: "Erro de conexão ao salvar cupom." });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: CouponItem) => {
    setFeedback(null);
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    if (res.ok) {
      setFeedback({
        type: "success",
        text: `Cupom ${c.code} ${!c.isActive ? "ativado" : "pausado"}.`,
      });
      await loadCoupons();
    }
  };

  const handleEdit = (c: CouponItem) => {
    setCode(c.code);
    setDiscountPercent(String(c.discountPercent));
    setExpiresDate(new Date(c.expiresAt).toISOString().split("T")[0]);
    setIsActive(c.isActive);
    setFeedback({
      type: "success",
      text: `Editando cupom ${c.code}. Altere os campos ao lado e clique em Salvar.`,
    });
  };

  const handleDelete = async (id: string, couponCode: string) => {
    if (!confirm(`Remover o cupom ${couponCode}?`)) return;
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedback({ type: "success", text: `Cupom ${couponCode} removido.` });
        await loadCoupons();
      } else {
        setFeedback({ type: "error", text: "Erro ao remover cupom." });
      }
    } catch {
      setFeedback({ type: "error", text: "Erro de conexão ao remover cupom." });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Formulário de Criação / Edição */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Tag className="h-5 w-5 text-brand-gold" />
            <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
              Criar Cupom (Campanhas & Influenciadoras)
            </h2>
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 mb-5">
            Crie cupons nominais para influenciadoras (ex: <strong>ANA10</strong>,{" "}
            <strong>MARIA15</strong>) ou ofertas relâmpago nos Stories. Se o código já existir, ele
            será atualizado.
          </p>

          {feedback && (
            <div
              className={`mb-4 flex items-center gap-2 rounded-lg p-3 text-xs font-medium ${
                feedback.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                  : "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Código do Cupom
              </label>
              <input
                type="text"
                required
                placeholder="Ex: JULIA10, LIVE15, BEMVINDA10"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2.5 text-xs font-mono uppercase focus:border-brand-gold focus:outline-none dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Desconto (%)
                </label>
                <div className="relative">
                  <Percent className="absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                  <input
                    type="number"
                    min={1}
                    max={80}
                    required
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 pl-8 pr-3 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Válido até
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                  <input
                    type="date"
                    required
                    value={expiresDate}
                    onChange={(e) => setExpiresDate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 pl-8 pr-3 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-brand-gold h-4 w-4"
              />
              Cupom ativo imediatamente na loja
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-stone-950 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {saving ? "Salvando..." : "Salvar Cupom"}
            </button>
          </form>
        </div>
      </div>

      {/* Lista de Cupons Ativos */}
      <div className="lg:col-span-7">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
              Cupons Cadastrados ({coupons.length})
            </h2>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-stone-400">
              Carregando cupons...
            </div>
          ) : coupons.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-500 border border-dashed border-stone-300 dark:border-stone-700 rounded-lg">
              Nenhum cupom cadastrado no banco ainda. Crie o primeiro ao lado!
            </div>
          ) : (
            <div className="space-y-3">
              {coupons.map((c) => {
                const isExpired = new Date(c.expiresAt) <= new Date();
                const statusLabel = !c.isActive
                  ? "Inativo"
                  : isExpired
                  ? "Expirado"
                  : "Ativo";

                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200/80 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/40 px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-stone-950 dark:text-white">
                          {c.code}
                        </span>
                        <span className="rounded-full bg-brand-gold/15 px-2 py-0.5 text-[11px] font-bold text-brand-gold">
                          {c.discountPercent}% OFF
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            statusLabel === "Ativo"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-stone-500">
                        Válido até{" "}
                        {new Date(c.expiresAt).toLocaleDateString("pt-BR", {
                          timeZone: "UTC",
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        className={`rounded-lg p-2 transition-colors cursor-pointer ${
                          c.isActive
                            ? "text-emerald-600 hover:bg-amber-50 hover:text-amber-600"
                            : "text-stone-400 hover:bg-emerald-50 hover:text-emerald-600"
                        }`}
                        title={c.isActive ? "Pausar cupom" : "Ativar cupom"}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(c)}
                        className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-brand-gold dark:hover:bg-stone-800 transition-colors cursor-pointer"
                        title="Editar cupom"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id, c.code)}
                        className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        title="Excluir cupom"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
