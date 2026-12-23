"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Truck, RefreshCw, ShieldCheck } from "lucide-react";

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "shipping" | "returns" | "warranty" | null;
}

export default function InfoModals({ isOpen, onClose, type }: InfoModalProps) {
  if (!type) return null;

  const content = {
    shipping: {
      title: "Políticas de Envio e Frete",
      icon: <Truck className="h-6 w-6 text-brand-gold" />,
      body: (
        <div className="space-y-4 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
          <p>
            Na <strong>FEMMI</strong>, cada pedido é tratado como uma obra de arte única. Nosso compromisso é entregar suas semijoias com total segurança, rapidez e discrição.
          </p>
          
          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">1. Prazos de Postagem</h4>
          <p>
            Após a confirmação do pagamento (que ocorre instantaneamente no PIX ou em até 24 horas no Cartão de Crédito), nossa equipe leva até <strong>24 horas úteis</strong> para preparar, polir, embalar e despachar seu pedido.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">2. Modalidades de Entrega</h4>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>SEDEX:</strong> O envio expresso mais rápido. O prazo varia de 1 a 4 dias úteis para a maioria das capitais.</li>
            <li><strong>PAC:</strong> Envio econômico seguro. O prazo de entrega varia de 3 a 10 dias úteis, dependendo da sua localidade.</li>
          </ul>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">3. Frete Grátis</h4>
          <p>
            Oferecemos frete grátis via PAC para todo o território nacional nas compras acima de <strong>R$ 350,00</strong>. O desconto é aplicado automaticamente no momento do checkout, sem necessidade de cupons.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">4. Rastreamento e Seguro de Carga</h4>
          <p>
            Todos os nossos envios possuem seguro total contra roubo, extravio ou danos durante o transporte. Logo após a postagem nos Correios, você receberá o código de rastreamento por e-mail para acompanhar a entrega passo a passo.
          </p>
        </div>
      )
    },
    returns: {
      title: "Políticas de Trocas e Devoluções",
      icon: <RefreshCw className="h-6 w-6 text-brand-gold" />,
      body: (
        <div className="space-y-4 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
          <p>
            Queremos que você se sinta deslumbrante e totalmente satisfeita com suas escolhas na <strong>FEMMI</strong>. Caso precise trocar ou devolver uma peça, criamos um fluxo simples alinhado ao Código de Defesa do Consumidor.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">1. Devolução por Arrependimento</h4>
          <p>
            Se você comprou e não gostou, tem até <strong>7 dias corridos</strong> a partir da data de entrega para solicitar a devolução do produto e o estorno integral do valor pago. A peça deve estar sem indícios de uso, na embalagem de luxo original e acompanhada do Certificado de Garantia.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">2. Troca por Outro Modelo ou Tamanho</h4>
          <p>
            O prazo para solicitar a troca de um produto sem uso é de até <strong>30 dias corridos</strong> após o recebimento. Você receberá um vale-compras no valor pago para utilizar em nosso site.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">3. Custos de Envio (Logística Reversa)</h4>
          <p>
            A primeira troca ou devolução de qualquer pedido é <strong>100% gratuita</strong>. Nós fornecemos um código de autorização de postagem dos Correios para que você envie a peça de volta sem custos adicionais.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">4. Processamento de Reembolso</h4>
          <p>
            Assim que a mercadoria retornar ao nosso ateliê e passar por nossa auditoria de qualidade (em até 3 dias úteis), processaremos o reembolso:
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>PIX:</strong> Estorno em até 24 horas úteis na mesma conta bancária do pagador.</li>
            <li><strong>Cartão de Crédito:</strong> O estorno será solicitado à sua operadora de cartão e poderá aparecer em até duas faturas subsequentes.</li>
          </ul>
        </div>
      )
    },
    warranty: {
      title: "Garantia Técnica, Banho & Cuidados",
      icon: <ShieldCheck className="h-6 w-6 text-brand-gold" />,
      body: (
        <div className="space-y-4 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
          <p>
            Todas as peças da <strong>FEMMI Joias</strong> acompanham <strong>Certificado de Garantia de 1 ano</strong> e são desenvolvidas com tecnologia <strong>100% livre de níquel (hipoalergênica)</strong>, segura até para peles sensíveis.
          </p>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">1. Composição e Espessura do Banho</h4>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>Semijoias Ouro 18k &amp; Ródio Nobre:</strong> base antialérgica com camada intermediária de paládio (níquel-free) + <strong>5 a 10 milésimos</strong> de banho nobre e verniz protetor de alta durabilidade.</li>
            <li><strong>Joias em Prata 925:</strong> prata de lei legítima (92,5% prata pura), acompanhada de certificado de autenticidade do teor do metal.</li>
          </ul>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">2. O que a Garantia de 1 Ano Cobre</h4>
          <ul className="list-disc pl-4 space-y-1">
            <li>Defeitos de fabricação em fechos, soldas e cravação de zircônias.</li>
            <li>Desprendimento ou descascamento anormal do banho nobre dentro do prazo de 12 meses.</li>
          </ul>

          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-sm mt-4">3. O que Não Caracteriza Defeito (Cuidados &amp; Oxidação)</h4>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>Oxidação natural da Prata 925:</strong> o escurecimento superficial da prata é um processo químico natural (não é defeito) e sai facilmente com flanela mágica ou limpa-pratas.</li>
            <li><strong>Mau uso:</strong> peças quebradas, amassadas, riscadas, arrebentadas ou danificadas por contato direto com perfume, cremes, cloro de piscina, água do mar ou produtos químicos abrasivos.</li>
          </ul>
        </div>
      )
    }
  };

  const currentContent = content[type];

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
            className="fixed inset-x-4 top-16 z-50 mx-auto max-w-2xl rounded-xl border border-stone-200 bg-stone-50 p-6 shadow-2xl dark:border-stone-850 dark:bg-stone-900 overflow-hidden max-h-[85vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-800">
              <div className="flex items-center gap-3">
                {currentContent.icon}
                <span className="font-serif text-lg font-semibold tracking-wide text-stone-950 dark:text-white">
                  {currentContent.title}
                </span>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto mt-4 pr-1 scrollbar-thin">
              {currentContent.body}
            </div>

            {/* Footer */}
            <div className="mt-6 flex justify-end border-t border-stone-200 pt-4 dark:border-stone-800">
              <button
                onClick={onClose}
                className="bg-stone-950 text-white text-xs px-5 py-2.5 rounded font-bold hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white"
              >
                Entendi
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
