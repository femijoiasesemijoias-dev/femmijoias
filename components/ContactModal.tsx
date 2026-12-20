"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Mail, Send, CheckCircle2, AlertCircle } from "lucide-react";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMessage("Todos os campos são obrigatórios.");
      setSubmitStatus("error");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    setSubmitStatus("idle");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, message })
      });

      if (!response.ok) {
        throw new Error("Não foi possível enviar sua mensagem no momento.");
      }

      setSubmitStatus("success");
      setName("");
      setEmail("");
      setMessage("");
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Erro de conexão ao enviar a mensagem. Tente novamente.");
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-x-4 top-16 z-50 mx-auto max-w-lg rounded-xl border border-stone-200 bg-stone-50 p-6 shadow-2xl dark:border-stone-850 dark:bg-stone-900 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-brand-gold" />
                <span className="font-serif text-lg font-semibold tracking-wide text-stone-950 dark:text-white">
                  Fale Conosco
                </span>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {submitStatus === "success" ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-12 text-center flex flex-col items-center justify-center space-y-4"
              >
                <CheckCircle2 className="h-14 w-14 text-emerald-500" />
                <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-white">Mensagem Enviada!</h3>
                <p className="text-xs text-stone-500 max-w-sm">
                  Agradecemos o seu contato. Nossa equipe de curadoras responderá sua mensagem por e-mail em até 24 horas úteis.
                </p>
                <button
                  onClick={() => {
                    setSubmitStatus("idle");
                    onClose();
                  }}
                  className="bg-stone-950 text-white text-xs px-6 py-2.5 rounded font-bold hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 mt-4"
                >
                  Fechar janela
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {submitStatus === "error" && (
                  <div className="flex items-center gap-2 rounded bg-red-500/10 p-3 text-xs text-red-500 border border-red-500/25">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="text-xs font-semibold text-stone-750 dark:text-stone-300">
                    Seu Nome
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Digite seu nome completo"
                    className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="text-xs font-semibold text-stone-750 dark:text-stone-300">
                    Seu E-mail
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@exemplo.com"
                    className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="text-xs font-semibold text-stone-750 dark:text-stone-300">
                    Sua Mensagem
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Escreva sua dúvida, sugestão ou elogio..."
                    className="w-full bg-white border border-stone-300 px-3.5 py-2.5 rounded text-xs focus:outline-none focus:border-brand-gold dark:bg-stone-950/40 dark:border-stone-850 dark:text-white resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-stone-200/50 mt-6 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="bg-transparent border border-stone-300 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-850 text-xs px-5 py-2.5 rounded font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-stone-950 text-white hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white text-xs px-6 py-2.5 rounded font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isSubmitting ? "Enviando..." : "Enviar Mensagem"}
                    <Send className="h-3 w-3" />
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
