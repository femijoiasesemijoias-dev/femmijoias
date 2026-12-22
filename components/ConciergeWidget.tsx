"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  X,
  Send,
  MessageCircle,
  Loader2,
  ExternalLink,
} from "lucide-react";

interface RecommendedProduct {
  id: string;
  name: string;
  price: number;
  image?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendation?: RecommendedProduct;
}

const QUICK_PROMPTS = [
  "Quero ajuda para montar um mix de colares",
  "Como funciona Moissanite sob encomenda?",
  "Vocês têm Prata 925 e garantia?",
  "Qual o prazo de entrega e frete grátis?",
];

export default function ConciergeWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [whatsappHref, setWhatsappHref] = useState(
    "https://wa.me/5511999999999?text=Ol%C3%A1!%20Vim%20pelo%20site%20da%20FEMMI%20Joias%20e%20gostaria%20de%20atendimento."
  );

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Olá! Seja muito bem-vinda à FEMMI Joias ✨ Sou a Femmi, sua consultora virtual. Posso ajudar a escolher uma peça em Prata 925, banho Ouro 18k, montar um mix ou tirar dúvidas sobre Moissanite sob encomenda. Como posso ajudar hoje?",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Busca telefone oficial da loja nas settings públicas
  useEffect(() => {
    fetch("/api/storefront")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const phone = data?.settings?.contact_phone;
        if (phone) {
          const digits = String(phone).replace(/\D/g, "");
          const full = digits.startsWith("55") ? digits : `55${digits}`;
          setWhatsappHref(
            `https://wa.me/${full}?text=${encodeURIComponent(
              "Olá! Vim pelo site da FEMMI Joias e gostaria de atendimento VIP."
            )}`
          );
        }
      })
      .catch(() => {});
  }, []);

  // Não exibe o widget no painel admin nem na tela de login
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/login")) {
    return null;
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      const replyText =
        data.reply ||
        data.response ||
        data.message ||
        "Será um prazer ajudar! Se preferir, clique no botão do WhatsApp acima para falar direto com nosso ateliê.";

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
          recommendation: data.recommendedProduct || undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Tive uma pequena instabilidade agora, mas nossa equipe está disponível no WhatsApp para te atender imediatamente! ✨",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Janela da Consultora IA */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="w-[calc(100vw-2.5rem)] sm:w-[370px] h-[510px] max-h-[75vh] rounded-2xl border border-brand-gold/30 bg-[#fbf8f3] dark:bg-stone-950 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header acolhedor */}
            <div className="bg-stone-950 text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-brand-gold/20 border border-brand-gold/50 flex items-center justify-center text-brand-gold">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-serif text-sm font-semibold tracking-wide">
                    Femmi • Consultora Virtual
                  </h3>
                  <p className="text-[10px] text-stone-300 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
                    Online agora • Curadoria &amp; Atendimento
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Falar com atendimento humano no WhatsApp"
                  className="rounded-full p-2 text-emerald-400 hover:bg-white/10 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Fechar consultora"
                  className="rounded-full p-1.5 text-stone-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Histórico de mensagens */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-3 text-xs"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                      msg.role === "user"
                        ? "bg-stone-950 text-white rounded-br-sm"
                        : "bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-stone-800 dark:text-stone-200 rounded-bl-sm shadow-xs"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Card de produto recomendado pela IA */}
                  {msg.recommendation && (
                    <Link
                      href={`/produto/${encodeURIComponent(msg.recommendation.id)}`}
                      onClick={() => setIsOpen(false)}
                      className="mt-2 w-[85%] flex items-center gap-3 rounded-xl border border-brand-gold/40 bg-white dark:bg-stone-900 p-2.5 hover:border-brand-gold transition-colors shadow-xs"
                    >
                      <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        <Image
                          src={msg.recommendation.image || "/ring_gold.png"}
                          alt={msg.recommendation.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-serif text-xs font-semibold text-stone-950 dark:text-white truncate">
                          {msg.recommendation.name}
                        </p>
                        <p className="text-[11px] font-bold text-brand-gold">
                          R${" "}
                          {Number(msg.recommendation.price).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-brand-gold shrink-0" />
                    </Link>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-stone-400 pl-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-gold" />
                  <span className="text-[11px]">Femmi está escrevendo...</span>
                </div>
              )}

              {/* Sugestões rápidas na abertura */}
              {messages.length === 1 && !loading && (
                <div className="pt-2 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-full border border-brand-gold/40 bg-white/80 dark:bg-stone-900 px-3 py-1.5 text-[11px] text-stone-700 dark:text-stone-300 hover:bg-brand-gold hover:text-white hover:border-brand-gold transition-colors text-left cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="border-t border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 p-2.5 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte sobre peças, mix ou frete..."
                className="flex-1 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-full px-3.5 py-2 text-xs focus:outline-none focus:border-brand-gold dark:text-white"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Enviar mensagem"
                className="h-9 w-9 rounded-full bg-stone-950 text-white dark:bg-brand-gold flex items-center justify-center hover:bg-brand-gold transition-colors disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botões flutuantes (WhatsApp VIP + Consultora IA) */}
      <div className="flex items-center gap-2.5">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          title="Atendimento VIP no WhatsApp"
          aria-label="Atendimento VIP no WhatsApp"
          className="h-12 w-12 rounded-full bg-emerald-600 text-white shadow-lg hover:bg-emerald-700 hover:scale-105 transition-all flex items-center justify-center"
        >
          <MessageCircle className="h-5 w-5" />
        </a>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="h-12 rounded-full bg-stone-950 text-white border border-brand-gold/40 px-4 shadow-xl hover:bg-brand-gold hover:text-stone-950 transition-all inline-flex items-center gap-2 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-brand-gold" />
          <span className="text-xs font-semibold tracking-wide hidden sm:inline">
            {isOpen ? "Fechar Consultora" : "Consultora FEMMI"}
          </span>
        </button>
      </div>
    </div>
  );
}
