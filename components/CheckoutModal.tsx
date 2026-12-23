"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CreditCard, QrCode, ClipboardCheck, ArrowLeft, CheckCircle2, Loader2, ExternalLink, ShieldCheck } from "lucide-react";
import { trackEvent } from "@/analytics/pixel";
import { calculateCardInstallment } from "@/lib/product-utils";

interface CheckoutItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CheckoutItem[];
  shippingPrice: number;
  shippingName: string;
  couponCode: string;
  discountAmount: number;
  onSuccess: () => void;
  pixKey?: string;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  items,
  shippingPrice,
  shippingName,
  couponCode,
  discountAmount,
  onSuccess,
  pixKey = "contato@femmijoias.com.br"
}: CheckoutModalProps) {
  const { data: session } = useSession();
  const [step, setStep] = useState<"form" | "payment" | "processing" | "pix_awaiting" | "card_awaiting" | "success">("form");
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "card">("pix");
  const [installments, setInstallments] = useState<number>(1);
  
  // Form states
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");
  const [realPixCopyPaste, setRealPixCopyPaste] = useState("");
  const [realPixQrCode, setRealPixQrCode] = useState("");
  const [realCardInvoiceUrl, setRealCardInvoiceUrl] = useState("");
  const [checkingPayment, setCheckingPayment] = useState(false);

  useEffect(() => {
    if (session?.user) {
      if (!name && session.user.name) setName(session.user.name);
      if (!email && session.user.email) setEmail(session.user.email);
    }
  }, [session, isOpen]);
  const [phone, setPhone] = useState("");
  const [zipcode, setZipcode] = useState("");
  const [address, setAddress] = useState("");
  const [number, setNumber] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");

  // Card states
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  // Checkout states
  const [orderId, setOrderId] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const progressivePercent = totalUnits >= 3 ? 10 : totalUnits === 2 ? 5 : 0;
  const progressiveDiscount = Number((subtotal * (progressivePercent / 100)).toFixed(2));
  const afterCoupon = Math.max(0, subtotal - progressiveDiscount - discountAmount);
  const pixDiscount = paymentMethod === "pix" ? Number((afterCoupon * 0.05).toFixed(2)) : 0;
  const baseTotal = Number((afterCoupon - pixDiscount + shippingPrice).toFixed(2));
  const selectedInstallmentCalc =
    paymentMethod === "card" ? calculateCardInstallment(baseTotal, installments) : null;
  const total = selectedInstallmentCalc ? selectedInstallmentCalc.totalWithInterest : baseTotal;

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCpf = cpf.replace(/\D/g, "");
    if (!name || !email || !phone || !zipcode || !address || !city || !state || cleanCpf.length < 11) {
      alert("Por favor, preencha todos os campos obrigatórios (incluindo CPF válido com 11 dígitos).");
      return;
    }
    setStep("payment");
  };

  // Verifica status real do pagamento PIX via webhook Asaas
  const checkPixPaymentStatus = async (targetOrderId: string) => {
    if (!targetOrderId || !email) return false;
    setCheckingPayment(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: targetOrderId, email }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.order?.status === "PAID" || data?.order?.status === "SHIPPED" || data?.order?.status === "DELIVERED") {
          trackEvent("Purchase", {
            value: total,
            currency: "BRL",
            content_ids: items.map((i) => i.id),
            content_type: "product",
            num_items: totalUnits,
          });
          setStep("success");
          return true;
        }
      }
    } catch {} finally {
      setCheckingPayment(false);
    }
    return false;
  };

  // Polling automático a cada 5s enquanto aguarda confirmação real do Asaas (PIX ou Cartão)
  useEffect(() => {
    if ((step !== "pix_awaiting" && step !== "card_awaiting") || !orderId) return;
    const interval = setInterval(() => {
      checkPixPaymentStatus(orderId);
    }, 5000);
    return () => clearInterval(interval);
  }, [step, orderId]);

  const handlePayment = async () => {
    setStep("processing");

    try {
      let utmData: { utmSource?: string; utmCampaign?: string } = {};
      try {
        const savedUtm = localStorage.getItem("femmi_utm");
        if (savedUtm) utmData = JSON.parse(savedUtm);
      } catch {}

      // 1. Envia pedido completo para API de checkout (com CPF, endereço e UTMs)
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          cpf,
          email,
          phone,
          zipcode,
          address,
          number,
          city,
          state,
          couponCode: couponCode || undefined,
          shippingPrice,
          shippingService: shippingName,
          paymentMethod,
          installments: paymentMethod === "card" ? installments : 1,
          utmSource: utmData.utmSource,
          utmCampaign: utmData.utmCampaign,
          items: items.map(i => ({ productId: i.id, quantity: i.quantity }))
        })
      });

      const orderData = await response.json();

      if (!response.ok) {
        throw new Error(orderData?.error || "Erro ao criar pedido.");
      }

      setOrderId(orderData.orderId);

      // PIX real do Asaas
      if (orderData.realPayment && orderData.pixCopyPaste) {
        setRealPixCopyPaste(orderData.pixCopyPaste);
        setRealPixQrCode(orderData.pixQrCode || "");
        setStep("pix_awaiting");
        return;
      }

      // Cartão de Crédito real via Checkout Seguro do Asaas (invoiceUrl)
      if (orderData.realPayment && orderData.invoiceUrl) {
        setRealCardInvoiceUrl(orderData.invoiceUrl);
        setStep("card_awaiting");
        window.open(orderData.invoiceUrl, "_blank", "noopener,noreferrer");
        return;
      }

      throw new Error("Não foi possível iniciar o pagamento seguro. Tente novamente.");

    } catch (err: any) {
      console.error(err);
      alert(err?.message || "Erro ao processar o pagamento. Verifique seus dados e tente novamente.");
      setStep("payment");
    }
  };

  const copyPixCode = () => {
    const cleanKey = pixKey.trim();
    const pixString = `00020101021226${30 + cleanKey.length}0014BR.GOV.BCB.PIX25${cleanKey.length + 8}pix.${cleanKey}5204000053039865406${total.toFixed(2)}5802BR5912FEMMI JOIAS6009SAO PAULO62070503***6304`;
    navigator.clipboard.writeText(pixString);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleFinish = () => {
    onSuccess();
    onClose();
    setStep("form");
    setName("");
    setEmail("");
    setPhone("");
    setZipcode("");
    setAddress("");
    setNumber("");
    setCity("");
    setState("");
    setCardNumber("");
    setCardName("");
    setCardExpiry("");
    setCardCvv("");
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
            onClick={step !== "processing" ? onClose : undefined}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-x-4 top-10 z-50 mx-auto max-w-lg rounded-xl border border-stone-200 bg-stone-50 p-6 shadow-2xl dark:border-stone-850 dark:bg-stone-900 overflow-y-auto max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-800">
              <span className="font-serif text-lg font-semibold tracking-wide text-stone-950 dark:text-white">
                {step === "form" && "Dados de Entrega"}
                {step === "payment" && "Forma de Pagamento"}
                {step === "processing" && "Gerando Cobrança Segura"}
                {step === "pix_awaiting" && "Pague com PIX (Asaas)"}
                {step === "success" && "Pedido Confirmado"}
              </span>
              {step !== "processing" && step !== "success" && (
                <button 
                  onClick={onClose}
                  className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white"
                >
                  <X className="h-6 w-6" />
                </button>
              )}
            </div>

            {/* Step 1: Client details form */}
            {step === "form" && (
              <form onSubmit={handleNextStep} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Nome Completo</label>
                    <input 
                      type="text" 
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">E-mail</label>
                    <input 
                      type="email" 
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">CPF (obrigatório para PIX/Nota)</label>
                    <input 
                      type="text" 
                      required
                      placeholder="000.000.000-00"
                      value={cpf}
                      onChange={(e) => setCpf(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Telefone / WhatsApp</label>
                    <input 
                      type="tel" 
                      required
                      placeholder="(11) 99999-9999"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-stone-500 uppercase">CEP</label>
                  <input 
                    type="text" 
                    required
                    placeholder="00000-000"
                    value={zipcode}
                    onChange={(e) => setZipcode(e.target.value)}
                    className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2 flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Endereço</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Rua, Avenida..."
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Número</label>
                    <input 
                      type="text" 
                      required
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Cidade</label>
                    <input 
                      type="text" 
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Estado (UF)</label>
                    <input 
                      type="text" 
                      required
                      maxLength={2}
                      placeholder="SP"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white uppercase"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-6 inline-flex h-11 items-center justify-center rounded-sm bg-stone-950 text-xs font-bold tracking-wider text-white transition-all hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white"
                >
                  IR PARA O PAGAMENTO
                </button>
              </form>
            )}

            {/* Step 2: Payment choice */}
            {step === "payment" && (
              <div className="mt-6 space-y-6">
                {/* Method selector */}
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setPaymentMethod("pix")}
                    className={`flex flex-col items-center justify-center p-4 border rounded-lg transition-all ${
                      paymentMethod === "pix"
                        ? "border-brand-gold bg-brand-gold/5 text-brand-gold"
                        : "border-stone-250 bg-white text-stone-600 hover:bg-stone-50 dark:bg-stone-950 dark:border-stone-850 dark:text-stone-400"
                    }`}
                  >
                    <QrCode className="h-6 w-6 mb-2" />
                    <span className="text-xs font-semibold">Pagar com PIX</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod("card")}
                    className={`flex flex-col items-center justify-center p-4 border rounded-lg transition-all ${
                      paymentMethod === "card"
                        ? "border-brand-gold bg-brand-gold/5 text-brand-gold"
                        : "border-stone-250 bg-white text-stone-600 hover:bg-stone-50 dark:bg-stone-950 dark:border-stone-850 dark:text-stone-400"
                    }`}
                  >
                    <CreditCard className="h-6 w-6 mb-2" />
                    <span className="text-xs font-semibold">Cartão de Crédito</span>
                  </button>
                </div>

                {/* PIX view */}
                {paymentMethod === "pix" && (
                  <div className="bg-stone-100 p-5 rounded-lg border border-stone-250/30 text-center space-y-4 dark:bg-stone-950/20 dark:border-stone-850">
                    <div className="flex justify-center">
                      <div className="bg-white p-3 rounded-lg border border-stone-200">
                        {/* Simulated QR Code */}
                        <div className="h-36 w-36 bg-stone-900 flex items-center justify-center text-white text-xs font-serif font-bold tracking-widest relative">
                          FEMMI PIX
                          <div className="absolute inset-2 border-2 border-dashed border-brand-gold/40" />
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-stone-500 leading-relaxed max-w-xs mx-auto">
                      Escaneie o QR Code acima com o app do seu banco ou clique no botão abaixo para copiar o código do Pix.
                    </p>
                    <div className="bg-white dark:bg-stone-950 p-2.5 rounded border border-stone-250/50 dark:border-stone-850 max-w-xs mx-auto text-left">
                      <span className="text-[9px] uppercase font-bold text-stone-400 block">Chave PIX Oficial FEMMI</span>
                      <strong className="text-xs font-mono text-stone-850 dark:text-white select-all block break-all">{pixKey}</strong>
                    </div>
                    <button
                      onClick={copyPixCode}
                      className="inline-flex h-10 items-center gap-2 bg-stone-950 text-white text-xs px-6 rounded font-bold hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white cursor-pointer"
                    >
                      {isCopied ? (
                        <>Copiado! <ClipboardCheck className="h-4 w-4" /></>
                      ) : (
                        "Copiar Código Pix"
                      )}
                    </button>
                  </div>
                )}

                {/* Card view */}
                {paymentMethod === "card" && (
                  <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950/40 p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-6 w-6 text-brand-gold shrink-0" />
                      <div className="text-left">
                        <h4 className="font-serif text-sm font-semibold text-stone-900 dark:text-white">
                          Parcelamento Seguro no Cartão (Asaas)
                        </h4>
                        <p className="text-[11px] text-stone-500">
                          Até 3x sem juros • De 4x a 12x com juros do cartão (2,49% a.m.)
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-left">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                        Escolha o número de parcelas
                      </label>
                      <select
                        value={installments}
                        onChange={(e) => setInstallments(Number(e.target.value))}
                        className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 px-3 py-2.5 text-xs font-medium text-stone-900 dark:text-white focus:border-brand-gold focus:outline-none"
                      >
                        {Array.from({ length: 12 }, (_, idx) => idx + 1)
                          .filter((n) => n === 1 || baseTotal / n >= 20)
                          .map((n) => {
                            const calc = calculateCardInstallment(baseTotal, n);
                            return (
                              <option key={n} value={n}>
                                {n}x de R$ {calc.installmentValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}{" "}
                                {calc.interestFree
                                  ? "(sem juros)"
                                  : `(com juros • total R$ ${calc.totalWithInterest.toLocaleString("pt-BR", { minimumFractionDigits: 2 })})`}
                              </option>
                            );
                          })}
                      </select>
                    </div>

                    <p className="text-[11px] text-stone-500 leading-relaxed">
                      Ao clicar em <strong>Pagar</strong>, abriremos a página criptografada do <strong>Asaas</strong> já configurada com suas parcelas escolhidas.
                    </p>
                  </div>
                )}

                {/* Back and Confirm buttons */}
                <div className="flex gap-4 border-t border-stone-200 pt-4 dark:border-stone-800">
                  <button
                    onClick={() => setStep("form")}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-sm border border-stone-300 text-xs font-bold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-900"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" /> VOLTAR
                  </button>
                  <button
                    onClick={handlePayment}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-sm bg-stone-950 text-xs font-bold tracking-wider text-white transition-all hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white"
                  >
                    PAGAR R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3.5: PIX Dinâmico Real (Asaas) */}
            {step === "pix_awaiting" && (
              <div className="mt-6 space-y-5 text-center">
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    PIX gerado com 5% OFF! Pedido #{orderId.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="text-xl font-bold text-stone-950 dark:text-white mt-1">
                    R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                </div>

                {realPixQrCode && (
                  <div className="flex justify-center">
                    <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`data:image/png;base64,${realPixQrCode}`}
                        alt="QR Code PIX Asaas FEMMI Joias"
                        className="h-44 w-44 object-contain"
                      />
                    </div>
                  </div>
                )}

                <div className="text-left bg-white dark:bg-stone-950 p-3 rounded-lg border border-stone-200 dark:border-stone-800">
                  <span className="text-[10px] font-bold uppercase text-stone-400 block mb-1">
                    Código PIX Copia-e-Cola (válido por 30 min)
                  </span>
                  <p className="text-[10px] font-mono text-stone-700 dark:text-stone-300 break-all line-clamp-3 select-all">
                    {realPixCopyPaste}
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(realPixCopyPaste);
                      setIsCopied(true);
                      setTimeout(() => setIsCopied(false), 2500);
                    }}
                    className="w-full h-11 rounded-md bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-xs font-bold uppercase tracking-wider hover:bg-brand-gold hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        Código PIX Copiado! <ClipboardCheck className="h-4 w-4" />
                      </>
                    ) : (
                      "Copiar Código PIX"
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={checkingPayment}
                    onClick={() => checkPixPaymentStatus(orderId)}
                    className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {checkingPayment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Já paguei — Verificar confirmação agora
                  </button>
                </div>

                <p className="text-[11px] text-stone-400">
                  Assim que o banco confirmar o PIX, esta tela atualiza automaticamente em poucos segundos.
                </p>
              </div>
            )}

            {/* Step 3.6: Aguardando Pagamento Seguro no Cartão (Asaas invoiceUrl) */}
            {step === "card_awaiting" && (
              <div className="mt-6 space-y-5 text-center">
                <div className="rounded-xl border border-brand-gold/40 bg-[#faf7f2] dark:bg-stone-950/40 p-5">
                  <CreditCard className="h-8 w-8 text-brand-gold mx-auto mb-2" />
                  <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Pedido #{orderId.slice(0, 8).toUpperCase()} gerado!
                  </p>
                  <p className="text-xl font-bold text-stone-950 dark:text-white mt-1">
                    R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-1">
                    Finalize o parcelamento no cartão na aba segura do Asaas.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <a
                    href={realCardInvoiceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-11 rounded-md bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-xs font-bold uppercase tracking-wider hover:bg-brand-gold hover:text-white transition-colors inline-flex items-center justify-center gap-2"
                  >
                    Abrir Pagamento Seguro no Cartão <ExternalLink className="h-4 w-4" />
                  </a>

                  <button
                    type="button"
                    disabled={checkingPayment}
                    onClick={() => checkPixPaymentStatus(orderId)}
                    className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {checkingPayment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Já paguei — Verificar confirmação agora
                  </button>
                </div>

                <p className="text-[11px] text-stone-400">
                  Assim que a operadora aprovar o cartão, esta tela atualiza automaticamente.
                </p>
              </div>
            )}

            {/* Step 3: Loading processing state */}
            {step === "processing" && (
              <div className="mt-10 py-16 flex flex-col items-center justify-center text-center space-y-4">
                <Loader2 className="h-10 w-10 text-brand-gold animate-spin" />
                <h4 className="font-serif text-lg font-semibold text-stone-900 dark:text-white">Confirmando transação...</h4>
                <p className="text-xs text-stone-500 max-w-xs leading-relaxed">
                  Estamos validando sua transação de forma segura com a bandeira bancária. Por favor, não feche esta janela.
                </p>
              </div>
            )}

            {/* Step 4: Success confirmation */}
            {step === "success" && (
              <div className="mt-8 py-10 flex flex-col items-center text-center space-y-6">
                <CheckCircle2 className="h-16 w-16 text-emerald-500" />
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-stone-950 dark:text-white">Pagamento Aprovado!</h3>
                  <p className="text-xs text-stone-500 mt-2">
                    Seu pedido foi registrado no ateliê e o envio já está sendo preparado.
                  </p>
                </div>
                
                <div className="bg-stone-100 p-4 rounded-lg border border-stone-250/30 w-full text-xs text-left space-y-2 dark:bg-stone-950/20 dark:border-stone-850">
                  <div className="flex justify-between font-bold text-stone-900 dark:text-white">
                    <span>Nº do Pedido</span>
                    <span className="font-mono text-brand-gold select-all">{orderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Forma de Envio</span>
                    <span>{shippingName}</span>
                  </div>
                  <div className="flex justify-between font-bold text-stone-950 dark:text-white border-t border-stone-200/50 pt-2 dark:border-stone-850">
                    <span>Valor Pago</span>
                    <span>R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <button
                  onClick={handleFinish}
                  className="w-full inline-flex h-11 items-center justify-center rounded-sm bg-stone-950 text-xs font-bold tracking-wider text-white transition-all hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white"
                >
                  VOLTAR AO ATELIÊ
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
