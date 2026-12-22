"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Copy, Check, Mail, Loader2 } from "lucide-react";

export default function WelcomeLeadModal() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  // 1. Captura automática de UTMs (Instagram, Influenciadoras, Meta Ads)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const utmSource = params.get("utm_source");
      const utmCampaign = params.get("utm_campaign");
      if (utmSource || utmCampaign) {
        localStorage.setItem(
          "femmi_utm",
          JSON.stringify({
            utmSource: utmSource || undefined,
            utmCampaign: utmCampaign || undefined,
          })
        );
      }
    } catch {}
  }, [pathname]);

  // 2. Pop-up elegante de boas-vindas (apenas 1x por visitante após 18s)
  useEffect(() => {
    if (
      pathname?.startsWith("/admin") ||
      pathname?.startsWith("/login") ||
      pathname?.startsWith("/minha-conta")
    ) {
      return;
    }

    try {
      if (localStorage.getItem("femmi_welcome_seen")) return;
    } catch {
      return;
    }

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 18000);

    return () => clearTimeout(timer);
  }, [pathname]);

  const handleClose = () => {
    setIsOpen(false);
    try {
      localStorage.setItem("femmi_welcome_seen", "1");
    } catch {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.ok || res.status === 409) {
        setUnlocked(true);
        try {
          localStorage.setItem("femmi_welcome_seen", "1");
        } catch {}
      } else {
        const data = await res.json();
        setError(data.error || "Informe um e-mail válido.");
      }
    } catch {
      setError("Não foi possível cadastrar agora.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText("BEMVINDA10");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-brand-gold/40 bg-[#fbf8f3] dark:bg-stone-950 p-7 sm:p-8 shadow-2xl text-center"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Fechar"
              className="absolute top-4 right-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-3 h-11 w-11 rounded-full bg-brand-gold/15 flex items-center justify-center text-brand-gold">
              <Sparkles className="h-5 w-5" />
            </div>

            {!unlocked ? (
              <>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-brand-gold">
                  Presente de Boas-Vindas
                </span>
                <h3 className="mt-1.5 font-serif text-2xl font-light text-stone-950 dark:text-white">
                  Ganhe <span className="italic font-semibold text-brand-gold">10% OFF</span> na sua 1ª joia
                </h3>
                <p className="mt-2 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  Deixe seu e-mail para desbloquear seu cupom exclusivo e receber lançamentos de Prata 925 e Semijoias em Banho 18k em primeira mão.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
                    <input
                      type="email"
                      required
                      placeholder="Digite seu melhor e-mail"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 pl-10 pr-3 py-2.5 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
                    />
                  </div>
                  {error && <p className="text-[11px] text-red-500">{error}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-lg bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Desbloquear 10% OFF
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-3 text-[11px] text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  Agora não, continuar navegando
                </button>
              </>
            ) : (
              <>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
                  Cupom Liberado ✨
                </span>
                <h3 className="mt-1.5 font-serif text-2xl font-light text-stone-950 dark:text-white">
                  Aproveite seu presente!
                </h3>
                <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">
                  Use o código abaixo na sacola (acumulativo com <strong>5% OFF no PIX</strong>):
                </p>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-4 w-full rounded-xl border-2 border-dashed border-brand-gold bg-brand-gold/10 py-3 px-4 flex items-center justify-center gap-2 font-mono text-base font-bold text-stone-950 dark:text-white hover:bg-brand-gold/20 transition-colors cursor-pointer"
                >
                  <span>BEMVINDA10</span>
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4 text-brand-gold" />
                  )}
                </button>
                <p className="mt-2 text-[11px] text-stone-400">
                  {copied ? "Código copiado para a área de transferência!" : "Clique no cupom para copiar"}
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
