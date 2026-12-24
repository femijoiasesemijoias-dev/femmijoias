"use client";

import React from "react";
import { ShieldCheck, Lock, MessageCircle } from "lucide-react";

interface FooterTrustBarProps {
  instagramHandle: string;
  contactPhone?: string;
  domain?: string;
}

function InstagramSvg() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function TikTokSvg() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export default function FooterTrustBar({
  instagramHandle,
  contactPhone = "6192295814",
  domain = "femmijoias.com.br",
}: FooterTrustBarProps) {
  const cleanHandle = instagramHandle.replace("@", "");
  const cleanPhone = contactPhone.replace(/\D/g, "");
  const whatsappNumber = cleanPhone.startsWith("55")
    ? cleanPhone
    : `55${cleanPhone}`;
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    "Olá! Vim pelo site da FEMMI Joias e gostaria de atendimento."
  )}`;
  const safeBrowsingUrl = `https://transparencyreport.google.com/safe-browsing/search?url=${encodeURIComponent(
    `https://www.${domain}`
  )}`;

  return (
    <div className="border-t border-stone-200/70 dark:border-stone-800/70 py-8 my-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* 1. Formas de Pagamento */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-950 dark:text-white mb-3">
            Formas de Pagamento
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            {/* PIX */}
            <div className="h-9 px-2.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center gap-1.5 shadow-2xs">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L17.5 7.5L14 11L12 9L10 11L6.5 7.5L12 2Z"
                  fill="#32BCAD"
                />
                <path
                  d="M12 22L6.5 16.5L10 13L12 15L14 13L17.5 16.5L12 22Z"
                  fill="#32BCAD"
                />
                <path
                  d="M2 12L7.5 6.5L11 10L9 12L11 14L7.5 17.5L2 12Z"
                  fill="#32BCAD"
                />
                <path
                  d="M22 12L16.5 17.5L13 14L15 12L13 10L16.5 6.5L22 12Z"
                  fill="#32BCAD"
                />
              </svg>
              <span className="text-[11px] font-bold text-stone-800 dark:text-stone-100">
                PIX
              </span>
            </div>

            {/* Visa */}
            <div className="h-9 px-3 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center shadow-2xs">
              <span className="text-xs font-black italic tracking-tight text-[#1A1F71] dark:text-blue-400">
                VISA
              </span>
            </div>

            {/* Mastercard */}
            <div className="h-9 px-2.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center gap-1 shadow-2xs">
              <svg width="24" height="15" viewBox="0 0 24 15" fill="none">
                <circle cx="9" cy="7.5" r="6" fill="#EB001B" />
                <circle cx="15" cy="7.5" r="6" fill="#F79E1B" fillOpacity="0.88" />
              </svg>
            </div>

            {/* Elo */}
            <div className="h-9 px-2.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center gap-1 shadow-2xs">
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-red-500 via-amber-400 to-sky-500 inline-block" />
              <span className="text-xs font-extrabold lowercase text-stone-900 dark:text-white">
                elo
              </span>
            </div>

            {/* American Express */}
            <div className="h-9 px-2.5 rounded border border-[#2E77BC] bg-[#2E77BC] flex items-center justify-center shadow-2xs">
              <span className="text-[10px] font-black tracking-tight text-white">
                AMEX
              </span>
            </div>

            {/* Diners Club */}
            <div className="h-9 px-2.5 rounded border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center shadow-2xs">
              <span className="text-[10px] font-bold tracking-tight text-[#004A97] dark:text-sky-400">
                Diners Club
              </span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-stone-500">
            5% OFF automático no PIX ou parcelamento no cartão de crédito.
          </p>
        </div>

        {/* 2. Selos de Segurança Verificados */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-950 dark:text-white mb-3">
            Segurança &amp; Site Verificado
          </h4>
          <div className="flex flex-wrap items-center gap-3">
            {/* Google Safe Browsing (link real verificável) */}
            <a
              href={safeBrowsingUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Verificar segurança de femmijoias.com.br no Google Safe Browsing"
              className="inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 hover:border-emerald-500 transition-colors shadow-2xs"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <div className="leading-tight">
                <span className="block text-[9px] font-semibold uppercase tracking-wider text-stone-400">
                  Safe Browsing
                </span>
                <span className="block text-xs font-bold text-stone-800 dark:text-stone-100">
                  Google Verificado
                </span>
              </div>
            </a>

            {/* Loja Protegida SSL 256-bit */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-stone-800 bg-[#161412] px-3 py-2 text-white shadow-2xs">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-brand-gold">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <div className="leading-tight">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-gold">
                  Loja Protegida
                </span>
                <span className="block text-[9px] text-stone-300">
                  Certificado SSL 256-bit
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Canais Oficiais (somente ícones) */}
        <div className="md:text-right">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-950 dark:text-white mb-3">
            Canais Oficiais
          </h4>
          <div className="flex items-center md:justify-end gap-2.5">
            <a
              href={`https://www.instagram.com/${cleanHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              title={`Instagram @${cleanHandle}`}
              aria-label={`Instagram oficial @${cleanHandle}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors shadow-2xs"
            >
              <InstagramSvg />
            </a>
            <a
              href="https://www.tiktok.com/@femmijoias.oficial?lang=pt-BR"
              target="_blank"
              rel="noopener noreferrer"
              title="TikTok @femmijoias.oficial"
              aria-label="TikTok oficial FEMMI Joias"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors shadow-2xs"
            >
              <TikTokSvg />
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="WhatsApp FEMMI Joias"
              aria-label="WhatsApp oficial FEMMI Joias"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors shadow-2xs"
            >
              <MessageCircle className="h-[18px] w-[18px]" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
