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
  ShoppingBag,
  Check,
} from "lucide-react";
import { trackStoreEvent } from "@/lib/analytics";
import { trackEvent } from "@/analytics/pixel";

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface RecommendedProduct {
  id: string;
  sku?: string;
  name: string;
  price: number;
  image?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: RecommendedProduct[];
}

const QUICK_PROMPTS = [
  "Monte um mix de 2 ou 3 peças para presente",
  "Sugestões em Ouro 18k até R$ 500",
  "Vocês têm Prata 925 e garantia?",
  "Calcular frete para meu CEP",
];

export default function ConciergeWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [addedMixMsgId, setAddedMixMsgId] = useState<string | null>(null);
  const [whatsappHref, setWhatsappHref] = useState(
    "https://wa.me/556192295814?text=Ol%C3%A1!%20Vim%20pelo%20site%20da%20FEMMI%20Joias%20e%20gostaria%20de%20atendimento."
  );

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Olá! Seja muito bem-vinda à FEMMI Joias ✨ Sou a Femmi, sua personal stylist virtual. Posso montar um mix com até 10% OFF progressivo + 5% OFF no PIX, sugerir presentes em Prata 925 ou Ouro 18k e estimar o frete para seu CEP. Como posso ajudar hoje?",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedSid = sessionStorage.getItem("femmi_chat_session");
      if (savedSid) setSessionId(savedSid);
    } catch {}
  }, []);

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

  // Adiciona o Mix inteiro (1 a 3 peças) direto à sacola em 1 clique!
  const handleAddMixToCart = (msgId: string, products: RecommendedProduct[]) => {
    try {
      const raw = localStorage.getItem("femmi_cart");
      const cart: any[] = raw ? JSON.parse(raw) : [];

      for (const p of products) {
        const existingIdx = cart.findIndex((i) => i.id === p.id);
        if (existingIdx > -1) {
          cart[existingIdx].quantity += 1;
        } else {
          cart.push({
            id: p.id,
            name: p.name,
            price: Number(p.price),
            image: p.image || "/ring_gold.png",
            quantity: 1,
          });
        }
        trackStoreEvent({
          eventType: "ADD_TO_CART",
          productId: p.id,
          productName: p.name,
          value: Number(p.price),
        });
      }

      localStorage.setItem("femmi_cart", JSON.stringify(cart));
      setAddedMixMsgId(msgId);
      setTimeout(() => setAddedMixMsgId(null), 3500);

      trackEvent("AddToCart", {
        content_ids: products.map((p) => p.sku || p.id),
        content_name: products.map((p) => p.name).join(" + "),
        content_type: "product",
        value: products.reduce((sum, p) => sum + Number(p.price), 0),
        currency: "BRL",
      });

      // Notifica todas as páginas (Home, Produto, Instagram) para atualizar a Sacola na hora e abrir o Drawer
      window.dispatchEvent(
        new CustomEvent("femmi-cart-updated", {
          detail: { items: cart, openDrawer: true },
        })
      );
      setTimeout(() => {
        setIsOpen(false);
      }, 350);
    } catch {}
  };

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
          sessionId,
          currentPath: pathname || "/",
          history: nextMessages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (data.sessionId && data.sessionId !== sessionId) {
        setSessionId(data.sessionId);
        try {
          sessionStorage.setItem("femmi_chat_session", data.sessionId);
        } catch {}
      }

      const replyText =
        data.text ||
        data.reply ||
        data.message ||
        "Será um prazer ajudar! Se preferir, clique no botão do WhatsApp acima para falar direto com nosso ateliê.";

      const recs: RecommendedProduct[] = Array.isArray(data.products) && data.products.length > 0
        ? data.products
        : data.product
        ? [data.product]
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
          recommendations: recs.length > 0 ? recs : undefined,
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
    <div
      className={`fixed bottom-3 right-3 ${
        isOpen ? "z-[45]" : "z-30"
      } flex flex-col items-end gap-2.5`}
    >
      {/* Janela da Consultora IA */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="w-[calc(100vw-1.5rem)] sm:w-[380px] h-[min(500px,calc(100vh-5.5rem))] rounded-2xl border border-brand-gold/30 bg-[#fbf8f3] dark:bg-stone-950 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header acolhedor */}
            <div className="bg-[#161412] text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-brand-gold/20 border border-brand-gold/50 flex items-center justify-center text-brand-gold">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-serif text-sm font-semibold tracking-wide">
                    Femmi • Personal Stylist IA
                  </h3>
                  <p className="text-[10px] text-stone-300 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
                    Online • Monta seu Mix &amp; Calcula Frete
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
              {messages.map((msg) => {
                const recs = msg.recommendations || [];
                const mixSum = recs.reduce((s, p) => s + Number(p.price), 0);
                const progPct = recs.length >= 3 ? 10 : recs.length === 2 ? 5 : 0;
                const mixPixTotal = mixSum * (1 - progPct / 100) * 0.95;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                        msg.role === "user"
                          ? "bg-stone-950 text-white rounded-br-sm"
                          : "bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-stone-800 dark:text-stone-200 rounded-bl-sm shadow-2xs"
                      }`}
                    >
                      {renderFormattedText(msg.content)}
                    </div>

                    {/* Cards de Produtos / Mix Completo recomendados pela IA */}
                    {recs.length > 0 && (
                      <div className="mt-2 w-[90%] rounded-xl border border-brand-gold/40 bg-white dark:bg-stone-900 p-3 space-y-2 shadow-xs">
                        {recs.length > 1 && (
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-gold pb-1 border-b border-stone-100 dark:border-stone-800">
                            <span>Mix Sugerido ({recs.length} peças)</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {progPct}% OFF + 5% PIX
                            </span>
                          </div>
                        )}

                        {recs.map((rec) => (
                          <Link
                            key={rec.id}
                            href={`/produto/${encodeURIComponent(rec.sku || rec.id)}`}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors"
                          >
                            <div className="relative h-11 w-11 rounded-md overflow-hidden bg-stone-100 shrink-0">
                              <Image
                                src={rec.image || "/ring_gold.png"}
                                alt={rec.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-serif text-xs font-semibold text-stone-950 dark:text-white truncate">
                                {rec.name}
                              </p>
                              <p className="text-[11px] font-bold text-brand-gold">
                                R${" "}
                                {Number(rec.price).toLocaleString("pt-BR", {
                                  minimumFractionDigits: 2,
                                })}
                              </p>
                            </div>
                            <ExternalLink className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          </Link>
                        ))}

                        {/* Botão de Ação: Adicionar 1 peça ou Mix Completo à Sacola */}
                        <button
                          type="button"
                          onClick={() => handleAddMixToCart(msg.id, recs)}
                          className="w-full h-9 rounded-lg bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-[11px] font-bold hover:bg-brand-gold hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {addedMixMsgId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Adicionado à Sacola!
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="h-3.5 w-3.5" />
                              {recs.length > 1
                                ? `Adicionar Mix (R$ ${mixPixTotal.toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                                  })} no PIX)`
                                : `Garantir Peça (R$ ${mixPixTotal.toLocaleString("pt-BR", {
                                    minimumFractionDigits: 2,
                                  })} no PIX)`}
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2 text-stone-400 pl-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-gold" />
                  <span className="text-[11px]">Femmi está montando sua curadoria...</span>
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
                placeholder="Peça um mix, informe seu CEP ou tire dúvidas..."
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

      {/* Dock flutuante compacto e vertical (apenas 40px de largura — não cobre textos da página) */}
      <div className="flex flex-col items-end gap-2">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          title="Atendimento VIP no WhatsApp"
          aria-label="Atendimento VIP no WhatsApp"
          className="group relative h-10 w-10 rounded-full bg-emerald-600/90 hover:bg-emerald-600 text-white shadow-md hover:shadow-lg hover:scale-105 transition-all flex items-center justify-center backdrop-blur-xs"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="pointer-events-none absolute right-12 whitespace-nowrap rounded-full bg-stone-950/90 px-2.5 py-1 text-[10px] font-medium text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
            WhatsApp VIP
          </span>
        </a>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          title={isOpen ? "Fechar Consultora FEMMI" : "Consultora FEMMI (IA)"}
          aria-label={isOpen ? "Fechar Consultora FEMMI" : "Abrir Consultora FEMMI"}
          className="group relative h-10 w-10 rounded-full bg-[#161412]/90 hover:bg-[#161412] text-white border border-brand-gold/50 shadow-md hover:shadow-lg hover:scale-105 transition-all flex items-center justify-center cursor-pointer backdrop-blur-xs"
        >
          {isOpen ? (
            <X className="h-4 w-4 text-brand-gold" />
          ) : (
            <Sparkles className="h-4 w-4 text-brand-gold" />
          )}
          <span className="pointer-events-none absolute right-12 whitespace-nowrap rounded-full bg-stone-950/90 px-2.5 py-1 text-[10px] font-medium text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
            {isOpen ? "Fechar Consultora" : "Consultora FEMMI"}
          </span>
        </button>
      </div>
    </div>
  );
}
