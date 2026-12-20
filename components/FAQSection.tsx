"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Sparkles } from "lucide-react";

interface FAQItem {
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    question: "Qual é o material das peças? Vocês trabalham com Prata 925 e Banho de Ouro 18k?",
    answer: "Sim! Na FEMMI trabalhamos com duas linhas principais: Semijoias Premium (com banho multicamadas em Ouro 18k de até 10 milésimos ou Ródio Branco, verniz protetor italiano e 100% livres de níquel/hipoalergênicas) e joias em Prata 925 legítima. Todas entregam brilho duradouro e conforto para peles sensíveis."
  },
  {
    question: "Como funciona a venda de joias em Moissanite sob encomenda?",
    answer: "Nossas peças em Moissanite são selecionadas e encomendadas sob medida para você, com lapidação de altíssimo brilho e certificado. Basta clicar no botão de atendimento VIP no WhatsApp informando o modelo desejado (solitário, aparador, brinco ou colar) para receber fotos, valores e prazo personalizado."
  },
  {
    question: "As peças possuem garantia?",
    answer: "Sim, todas as joias FEMMI acompanham Certificado de Garantia de 1 ano no banho das semijoias e autenticidade na Prata 925. A garantia cobre defeitos de fabricação, falhas no banho de ouro ou ródio e desprendimento de microzircônias (mantidos os cuidados recomendados). Não cobre danos por mau uso, riscos, quebras ou contato com agentes químicos."
  },
  {
    question: "Como devo cuidar das minhas semijoias FEMMI?",
    answer: "Para preservar o brilho de suas semijoias por muitos anos, evite o contato com perfumes, cremes hidratantes, álcool em gel, cloro de piscina ou água do mar. Retire as peças ao tomar banho e guarde-as individualmente em saquinhos de veludo ou no próprio estojo luxuoso FEMMI para evitar atritos."
  },
  {
    question: "Qual o prazo de envio e formas de pagamento?",
    answer: "Enviamos de Brasília para todo o Brasil em até 24 horas úteis após a confirmação do pagamento, com rastreamento e embalagem especial FEMMI. Oferecemos 5% OFF no PIX, parcelamento em até 6x sem juros no cartão e frete grátis em compras acima de R$ 350,00."
  },
  {
    question: "Como funciona a política de trocas e devoluções?",
    answer: "Nós asseguramos o seu direito de troca ou devolução por arrependimento de forma totalmente gratuita em até 7 dias corridos a contar da data de recebimento do pedido. A peça deve ser devolvida em sua embalagem original, sem indícios de uso e acompanhada do certificado de garantia. Para iniciar o processo, basta entrar em contato conosco pelo nosso formulário de Fale Conosco ou e-mail de suporte."
  }
];

export default function FAQSection() {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const toggleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 bg-stone-50 dark:bg-stone-900/10 border-t border-stone-200/50 dark:border-stone-800/50">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-16">
          <span className="text-xs font-semibold tracking-widest uppercase text-brand-gold mb-2 block flex items-center justify-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Dúvidas Frequentes
          </span>
          <h2 className="font-serif text-3xl font-light text-stone-950 sm:text-4xl dark:text-white">
            Perguntas <span className="font-semibold italic text-brand-gold">Frequentes</span>
          </h2>
          <p className="mt-4 text-sm text-stone-600 dark:text-stone-400">
            Tudo o que você precisa saber sobre o banho das peças, garantia, envios e cuidados de conservação das suas semijoias FEMMI.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isExpanded = expandedIndex === index;
            return (
              <div
                key={index}
                className="border border-stone-200/60 rounded-lg bg-white dark:bg-stone-950/20 dark:border-stone-850 overflow-hidden transition-colors duration-300"
              >
                <button
                  onClick={() => toggleExpand(index)}
                  className="w-full flex items-center justify-between p-5 text-left focus:outline-none"
                >
                  <span className="font-serif text-sm font-semibold tracking-wide text-stone-900 dark:text-white pr-4">
                    {faq.question}
                  </span>
                  <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="text-brand-gold flex-shrink-0"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </motion.div>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                    >
                      <div className="px-5 pb-5 pt-0 text-xs leading-relaxed text-stone-600 dark:text-stone-400 border-t border-stone-100 dark:border-stone-850/30 mt-2">
                        <p className="pt-3">{faq.answer}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
