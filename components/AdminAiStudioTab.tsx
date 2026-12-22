"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Copy,
  Check,
  Film,
  Camera,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Loader2,
  RefreshCw,
} from "lucide-react";

interface ProductOption {
  id: string;
  name: string;
  sku: string;
  price: number;
  category?: { name: string } | null;
}

interface ChatSessionItem {
  id: string;
  title?: string | null;
  updatedAt: string;
  messages: {
    id: string;
    sender: "USER" | "AI";
    message: string;
    createdAt: string;
  }[];
}

interface CampaignResult {
  engine: string;
  utmUrl: string;
  campaign: {
    reelsScript: string;
    instagramCaption: string;
    metaAdsCopies: { headline: string; primaryText: string }[];
    whatsappScript: string;
  };
}

export default function AdminAiStudioTab() {
  const [subTab, setSubTab] = useState<"marketing" | "conversations">("marketing");
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  // Form Copiloto
  const [selectedProductId, setSelectedProductId] = useState("");
  const [objective, setObjective] = useState<
    "reels_desejo" | "meta_ads" | "presente" | "lancamento"
  >("reels_desejo");
  const [couponCode, setCouponCode] = useState("BEMVINDA10");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<CampaignResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadStudio = async () => {
    setLoadingInit(true);
    try {
      const res = await fetch("/api/admin/ai-marketing");
      if (res.ok) {
        const data = await res.json();
        setGeminiConfigured(Boolean(data.geminiConfigured));
        setProducts(data.products || []);
        setSessions(data.sessions || []);
        if (data.products?.length > 0 && !selectedProductId) {
          setSelectedProductId(data.products[0].id);
        }
      }
    } finally {
      setLoadingInit(false);
    }
  };

  useEffect(() => {
    loadStudio();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/ai-marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          objective,
          couponCode,
        }),
      });
      if (res.ok) {
        setResult(await res.json());
      }
    } finally {
      setGenerating(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Header + Status Gemini */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-brand-gold/15 flex items-center justify-center text-brand-gold">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
              IA de Vendas &amp; Marketing (Google Gemini)
            </h2>
            <p className="text-[11px] text-stone-500">
              Motor:{" "}
              <strong
                className={
                  geminiConfigured ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600"
                }
              >
                {geminiConfigured
                  ? "Google Gemini 2.5 Flash ativo"
                  : "Modo contingência (configure GEMINI_API_KEY na Vercel)"}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("marketing")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              subTab === "marketing"
                ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300"
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" /> Copiloto de Campanhas
          </button>
          <button
            type="button"
            onClick={() => setSubTab("conversations")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              subTab === "conversations"
                ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950"
                : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300"
            }`}
          >
            <MessagesSquare className="h-3.5 w-3.5" /> Conversas da Consultora ({sessions.length})
          </button>
        </div>
      </div>

      {loadingInit ? (
        <div className="py-12 text-center text-xs text-stone-400">
          Carregando Estúdio de IA FEMMI...
        </div>
      ) : subTab === "marketing" ? (
        <div className="space-y-6">
          {/* Formulário Gerador */}
          <form
            onSubmit={handleGenerate}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Peça do Acervo
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2.5 text-xs dark:text-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — R$ {p.price.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Objetivo da Campanha
                </label>
                <select
                  value={objective}
                  onChange={(e) => setObjective(e.target.value as any)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2.5 text-xs dark:text-white"
                >
                  <option value="reels_desejo">Reels de Alto Desejo (Instagram)</option>
                  <option value="meta_ads">Anúncio Pago (Meta Ads — Conversão)</option>
                  <option value="presente">Campanha de Presente</option>
                  <option value="lancamento">Lançamento Exclusivo</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Cupom na Campanha
                </label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="BEMVINDA10"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2.5 text-xs font-mono uppercase dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating || !selectedProductId}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 px-6 text-xs font-bold uppercase tracking-wider hover:bg-brand-gold hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Gerando Campanha com Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Gerar Reels, Legenda, Meta Ads &amp; WhatsApp
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Resultado Gerado */}
          {result && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Roteiro Reels */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-gold uppercase">
                    <Film className="h-4 w-4" /> Roteiro de Reels (15s)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("reels", result.campaign.reelsScript)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-brand-gold cursor-pointer"
                  >
                    {copiedKey === "reels" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === "reels" ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-line text-stone-700 dark:text-stone-300">
                  {result.campaign.reelsScript}
                </p>
              </div>

              {/* Legenda Instagram */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-gold uppercase">
                    <Camera className="h-4 w-4" /> Legenda Instagram + CTA Direct
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("caption", result.campaign.instagramCaption)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-brand-gold cursor-pointer"
                  >
                    {copiedKey === "caption" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === "caption" ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-line text-stone-700 dark:text-stone-300">
                  {result.campaign.instagramCaption}
                </p>
              </div>

              {/* 3 Copies Meta Ads */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-gold uppercase">
                  <Megaphone className="h-4 w-4" /> 3 Variações para Meta Ads
                </span>
                <div className="space-y-3">
                  {result.campaign.metaAdsCopies.map((ad, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-stone-100 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/40 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-stone-950 dark:text-white">{ad.headline}</strong>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(`ad-${idx}`, `${ad.headline}\n\n${ad.primaryText}\n${result.utmUrl}`)
                          }
                          className="text-[10px] font-semibold text-brand-gold hover:underline cursor-pointer"
                        >
                          {copiedKey === `ad-${idx}` ? "Copiado!" : "Copiar"}
                        </button>
                      </div>
                      <p className="text-stone-600 dark:text-stone-400">{ad.primaryText}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Script WhatsApp com Link UTM */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 uppercase">
                    <MessageCircle className="h-4 w-4" /> Script de Fechamento (WhatsApp)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText("wa", result.campaign.whatsappScript)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-brand-gold cursor-pointer"
                  >
                    {copiedKey === "wa" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === "wa" ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-line text-stone-700 dark:text-stone-300">
                  {result.campaign.whatsappScript}
                </p>
                <div className="pt-2 border-t border-stone-100 dark:border-stone-800 text-[10px] text-stone-400 break-all">
                  Link UTM incluído: {result.utmUrl}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Sub-aba Inteligência das Conversas da Consultora */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500">
              Veja exatamente o que as clientes perguntam à Consultora Femmi para descobrir objeções e oportunidades de estoque.
            </p>
            <button
              type="button"
              onClick={loadStudio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-1.5 text-xs font-semibold hover:border-brand-gold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Atualizar
            </button>
          </div>

          {sessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 p-12 text-center text-xs text-stone-500">
              Nenhuma conversa registrada ainda. Assim que suas clientes conversarem com a Consultora Femmi na loja, o histórico aparecerá aqui.
            </div>
          ) : (
            <div className="space-y-4">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2 text-xs">
                    <strong className="text-stone-950 dark:text-white">
                      {s.title || "Conversa com Cliente"}
                    </strong>
                    <span className="text-[11px] text-stone-400">
                      {new Date(s.updatedAt).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
                    {s.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-lg px-3 py-2 ${
                          m.sender === "USER"
                            ? "bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-white"
                            : "bg-brand-gold/10 text-stone-800 dark:text-stone-200"
                        }`}
                      >
                        <strong className="text-[10px] uppercase tracking-wider block mb-0.5 text-brand-gold">
                          {m.sender === "USER" ? "Cliente" : "Consultora Femmi"}
                        </strong>
                        <span className="whitespace-pre-line">{m.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
