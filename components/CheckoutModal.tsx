"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CreditCard, QrCode, ClipboardCheck, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { trackEvent } from "@/analytics/pixel";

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
  const [step, setStep] = useState<"form" | "payment" | "processing" | "success">("form");
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "card">("pix");
  
  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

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
  const total = Number((afterCoupon - pixDiscount + shippingPrice).toFixed(2));

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !phone || !zipcode || !address || !city || !state) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }
    setStep("payment");
  };

  const handlePayment = async () => {
    setStep("processing");

    try {
      let utmData: { utmSource?: string; utmCampaign?: string } = {};
      try {
        const savedUtm = localStorage.getItem("femmi_utm");
        if (savedUtm) utmData = JSON.parse(savedUtm);
      } catch {}

      // 1. Envia pedido completo para API de checkout (com endereço e UTMs)
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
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
          utmSource: utmData.utmSource,
          utmCampaign: utmData.utmCampaign,
          items: items.map(i => ({ productId: i.id, quantity: i.quantity }))
        })
      });

      if (!response.ok) {
        throw new Error("Erro ao criar pedido.");
      }

      const orderData = await response.json();
      setOrderId(orderData.orderId);

      // Simula tempo de processamento de pagamento
      setTimeout(async () => {
        // 2. Dispara webhook simulando notificação de pagamento com sucesso
        try {
          await fetch("/api/webhooks", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              event: "payment.success",
              data: {
                orderId: orderData.orderId
              }
            })
          });
        } catch (webhookErr) {
          console.error("Erro ao simular webhook de pagamento:", webhookErr);
        }

        trackEvent("Purchase", {
          value: total,
          currency: "BRL",
          content_ids: items.map((i) => i.id),
          content_type: "product",
          num_items: totalUnits,
        });

        setStep("success");
      }, 3000);

    } catch (err) {
      console.error(err);
      alert("Erro ao processar o pagamento. Tente novamente.");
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
                {step === "processing" && "Processando Pagamento"}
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
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Telefone</label>
                    <input 
                      type="tel" 
                      required
                      placeholder="(11) 99999-9999"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                    />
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
                  <div className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] font-bold text-stone-500 uppercase">Número do Cartão</label>
                      <input 
                        type="text" 
                        placeholder="0000 0000 0000 0000"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] font-bold text-stone-500 uppercase">Nome impresso no Cartão</label>
                      <input 
                        type="text" 
                        placeholder="MARIA SILVA"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white uppercase"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[9px] font-bold text-stone-500 uppercase">Vencimento (MM/AA)</label>
                        <input 
                          type="text" 
                          placeholder="12/30"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[9px] font-bold text-stone-500 uppercase">Código de Segurança (CVV)</label>
                        <input 
                          type="text" 
                          placeholder="123"
                          maxLength={3}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="bg-white border border-stone-300 px-3 py-2 text-xs rounded-sm focus:outline-none focus:border-brand-gold dark:bg-stone-950 dark:border-stone-850 dark:text-white"
                        />
                      </div>
                    </div>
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
