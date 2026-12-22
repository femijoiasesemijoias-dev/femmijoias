"use client";

import React, { useState } from "react";
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Truck,
  Tag,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import Image from "next/image";

interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface CrossSellProduct {
  id: string;
  name: string;
  price: number;
  image: string;
  sku?: string;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: (
    shippingPrice: number,
    selectedShippingName: string,
    couponCode: string,
    discountAmount: number
  ) => void;
  freeShippingMin?: number;
  crossSellProducts?: CrossSellProduct[];
  onQuickAdd?: (product: CrossSellProduct) => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  freeShippingMin = 350,
  crossSellProducts = [],
  onQuickAdd,
}: CartDrawerProps) {
  const [zipcode, setZipcode] = useState("");
  const [shippingOptions, setShippingOptions] = useState<any[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<any>(null);
  const [coupon, setCoupon] = useState("");
  const [activeCoupon, setActiveCoupon] = useState<string>("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const [shippingError, setShippingError] = useState("");

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const progressivePercent = totalUnits >= 3 ? 10 : totalUnits === 2 ? 5 : 0;
  const progressiveDiscount = Number((subtotal * (progressivePercent / 100)).toFixed(2));
  const subtotalAfterProgressive = Math.max(0, subtotal - progressiveDiscount);

  // Progresso para Frete Grátis
  const remainingForFreeShipping = Math.max(0, freeShippingMin - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / freeShippingMin) * 100);
  const hasFreeShipping = subtotal >= freeShippingMin;

  // Sugestões de cross-sell (peças que ainda não estão na sacola)
  const cartIds = new Set(items.map((i) => i.id));
  const suggestedCrossSell = crossSellProducts
    .filter((p) => !cartIds.has(p.id))
    .slice(0, 2);

  // Calcula frete ao informar o CEP
  const calculateShipping = async () => {
    const cleanZip = zipcode.replace(/\D/g, "");
    if (cleanZip.length !== 8) {
      setShippingError("CEP inválido. Digite 8 números.");
      return;
    }
    setShippingError("");
    setIsCalculatingShipping(true);

    try {
      const response = await fetch("/api/shipping", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          zipcode: cleanZip,
          amount: subtotal,
          items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
        }),
      });

      if (!response.ok) {
        throw new Error("Erro no cálculo.");
      }

      const options = await response.json();
      setShippingOptions(options);
      setSelectedShipping(options[0]);
    } catch (err) {
      console.error(err);
      setShippingError("Erro ao calcular o frete. Tente novamente.");
    } finally {
      setIsCalculatingShipping(false);
    }
  };

  // Aplica cupom de desconto validando em tempo real na API / banco de dados
  const applyCoupon = async () => {
    const cleanCoupon = coupon.toUpperCase().trim();
    if (!cleanCoupon) {
      setCouponError("Digite um código de cupom.");
      return;
    }

    setCouponError("");
    setIsValidatingCoupon(true);

    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleanCoupon }),
      });

      const data = await response.json();

      if (response.ok && data.valid) {
        setDiscountPercent(data.discountPercent);
        setActiveCoupon(data.code);
        setCoupon(data.code);
        setCouponError("");
      } else {
        setDiscountPercent(0);
        setActiveCoupon("");
        setCouponError(data.error || "Cupom inválido ou expirado.");
      }
    } catch {
      setCouponError("Não foi possível validar o cupom agora. Tente novamente.");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setActiveCoupon("");
    setDiscountPercent(0);
    setCoupon("");
    setCouponError("");
  };

  const discountAmount = subtotalAfterProgressive * (discountPercent / 100);
  const shippingPrice = selectedShipping ? selectedShipping.price : 0;
  const total = subtotalAfterProgressive - discountAmount + shippingPrice;
  const totalPix = (subtotalAfterProgressive - discountAmount) * 0.95 + shippingPrice;

  return (
    <>
      {/* Background overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-md bg-stone-50 shadow-2xl transition-transform duration-300 dark:bg-stone-900 border-l border-stone-200/50 dark:border-stone-800 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col justify-between p-6">
          {/* Header */}
          <div>
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-brand-gold" />
                <span className="font-serif text-lg font-semibold tracking-wide text-stone-950 dark:text-white">
                  Sua Sacola ({items.reduce((sum, i) => sum + i.quantity, 0)})
                </span>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white cursor-pointer"
                aria-label="Fechar sacola"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Barra de Frete Grátis Progressiva (CRO) */}
            {items.length > 0 && (
              <div className="mt-3 rounded-lg bg-white dark:bg-stone-950/50 border border-stone-200/70 dark:border-stone-800 p-3">
                <div className="flex items-center gap-2 text-xs font-medium">
                  {hasFreeShipping ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Parabéns! Você desbloqueou Frete Grátis!
                      </span>
                    </>
                  ) : (
                    <>
                      <Truck className="h-4 w-4 text-brand-gold shrink-0" />
                      <span className="text-stone-700 dark:text-stone-300">
                        Faltam{" "}
                        <strong className="text-stone-950 dark:text-white">
                          R${" "}
                          {remainingForFreeShipping.toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>{" "}
                        para ganhar <strong>Frete Grátis</strong>
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      hasFreeShipping ? "bg-emerald-500" : "bg-brand-gold"
                    }`}
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
                {/* Incentivo de Desconto Progressivo (Monte seu Mix) */}
                <div className="mt-2.5 pt-2 border-t border-stone-100 dark:border-stone-800 text-[11px] flex items-center gap-1.5 text-stone-600 dark:text-stone-300">
                  <Sparkles className="h-3.5 w-3.5 text-brand-gold shrink-0" />
                  {totalUnits >= 3 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Mix VIP ativo: 10% OFF progressivo aplicado!
                    </span>
                  ) : totalUnits === 2 ? (
                    <span>
                      <strong>5% OFF progressivo ativo!</strong> Adicione +1 peça para ganhar{" "}
                      <strong>10% OFF</strong>
                    </span>
                  ) : (
                    <span>
                      Leve 2 peças = <strong>5% OFF</strong> • Leve 3+ peças ={" "}
                      <strong>10% OFF</strong>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Cart items list + Cross-sell */}
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-stone-400 dark:text-stone-500 py-20">
                <ShoppingBag className="h-12 w-12 stroke-[1] mb-3" />
                <p className="text-sm">Sua sacola está vazia.</p>
              </div>
            ) : (
              <>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 rounded-md bg-white p-3 border border-stone-200/50 dark:bg-stone-950/20 dark:border-stone-850"
                  >
                    <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded bg-stone-100">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-semibold text-stone-900 dark:text-white line-clamp-1">
                            {item.name}
                          </h4>
                          <button
                            onClick={() => onRemoveItem(item.id)}
                            className="text-stone-400 hover:text-red-500 p-1 cursor-pointer"
                            aria-label="Remover item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-brand-gold mt-1 block">
                          R$ {item.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                      </div>

                      {/* Quantity controls */}
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-stone-200 dark:border-stone-800 rounded">
                          <button
                            disabled={item.quantity <= 1}
                            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                            className="px-2 py-1 text-stone-500 disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2 text-xs font-medium text-stone-800 dark:text-white">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                            className="px-2 py-1 text-stone-500 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-stone-900 dark:text-white">
                          R${" "}
                          {(item.price * item.quantity).toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Cross-sell: Complete seu Mix (1 clique) */}
                {suggestedCrossSell.length > 0 && onQuickAdd && (
                  <div className="pt-2 border-t border-stone-200/60 dark:border-stone-800/60">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-gold mb-2.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Complete seu Mix
                    </div>
                    <div className="space-y-2">
                      {suggestedCrossSell.map((prod) => (
                        <div
                          key={prod.id}
                          className="flex items-center gap-3 rounded-md bg-white/80 dark:bg-stone-950/30 p-2 border border-stone-200/60 dark:border-stone-800"
                        >
                          <div className="relative h-12 w-12 rounded overflow-hidden bg-stone-100 shrink-0">
                            <Image
                              src={prod.image}
                              alt={prod.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-stone-900 dark:text-white truncate">
                              {prod.name}
                            </p>
                            <p className="text-[11px] font-bold text-brand-gold">
                              R$ {prod.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onQuickAdd(prod)}
                            className="shrink-0 rounded bg-stone-950 text-white dark:bg-stone-200 dark:text-stone-950 px-2.5 py-1.5 text-[10px] font-bold hover:bg-brand-gold dark:hover:bg-brand-gold dark:hover:text-white transition-colors cursor-pointer"
                          >
                            + Adicionar
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Subtotal, Shipping, Coupon & Final actions */}
          {items.length > 0 && (
            <div className="border-t border-stone-200 pt-4 dark:border-stone-800 space-y-3">
              {/* Shipping calculation */}
              <div className="bg-stone-100/50 p-3 rounded dark:bg-stone-950/20 border border-stone-200/30 dark:border-stone-800/30">
                <div className="flex justify-between items-center text-xs font-semibold text-stone-700 dark:text-stone-300">
                  <span className="flex items-center gap-1.5">
                    <Truck className="h-4 w-4 text-brand-gold" /> Calcular Frete
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Digite seu CEP"
                      value={zipcode}
                      onChange={(e) => setZipcode(e.target.value)}
                      className="w-28 bg-white border border-stone-350 px-2 py-1 rounded text-[11px] focus:outline-none dark:bg-stone-900 dark:border-stone-800 dark:text-white"
                    />
                    <button
                      onClick={calculateShipping}
                      disabled={isCalculatingShipping}
                      className="bg-stone-950 text-white text-[10px] px-2.5 rounded font-bold hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 disabled:opacity-50 cursor-pointer"
                    >
                      {isCalculatingShipping ? "..." : "Calcular"}
                    </button>
                  </div>
                </div>
                {shippingError && (
                  <span className="text-[10px] text-red-500 mt-1 block">{shippingError}</span>
                )}

                {shippingOptions.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-stone-200/50 pt-2 dark:border-stone-800/50">
                    {shippingOptions.map((opt) => (
                      <label
                        key={opt.id}
                        className="flex items-center justify-between text-xs cursor-pointer p-1 rounded hover:bg-white/40 dark:hover:bg-stone-800/20"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="shipping"
                            checked={selectedShipping?.id === opt.id}
                            onChange={() => setSelectedShipping(opt)}
                            className="accent-brand-gold"
                          />
                          <div className="min-w-0">
                            <span className="text-stone-800 dark:text-stone-200 font-medium block truncate">
                              {opt.name}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {opt.providerLabel && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-stone-200/80 dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-semibold">
                                  {opt.providerLabel}
                                </span>
                              )}
                              {opt.isCheapest && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold">
                                  Melhor Preço
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-stone-900 dark:text-white">
                            {opt.price === 0
                              ? "Grátis"
                              : `R$ ${opt.price.toFixed(2).replace(".", ",")}`}
                          </span>
                          <span className="block text-[9px] text-stone-500">
                            {opt.deliveryTime}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Coupon code (validado na API real) */}
              <div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
                    <input
                      type="text"
                      placeholder="CUPOM (EX: BEMVINDA10)"
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          applyCoupon();
                        }
                      }}
                      className="w-full bg-white border border-stone-350 pl-8 pr-3 py-2 rounded text-xs focus:outline-none dark:bg-stone-900 dark:border-stone-800 dark:text-white uppercase"
                    />
                  </div>
                  {activeCoupon ? (
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 text-xs px-3 rounded font-semibold hover:border-red-500 hover:text-red-500 cursor-pointer"
                    >
                      Remover
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={isValidatingCoupon}
                      className="bg-stone-950 text-white text-xs px-4 rounded font-bold hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 disabled:opacity-50 inline-flex items-center justify-center min-w-[74px] cursor-pointer"
                    >
                      {isValidatingCoupon ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Aplicar"
                      )}
                    </button>
                  )}
                </div>
                {activeCoupon && (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-1 font-medium">
                    Cupom <strong>{activeCoupon}</strong> aplicado ({discountPercent}% de desconto)
                  </span>
                )}
                {couponError && (
                  <span className="text-[10px] text-red-500 block mt-1">{couponError}</span>
                )}
              </div>

              {/* Financial values summary */}
              <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-400 border-t border-stone-200/50 pt-3 dark:border-stone-800/50">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-stone-950 dark:text-white">
                    R$ {subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {progressiveDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Desconto Mix ({progressivePercent}%)</span>
                    <span>
                      - R$ {progressiveDiscount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Cupom ({discountPercent}%)</span>
                    <span>
                      - R$ {discountAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {selectedShipping && (
                  <div className="flex justify-between">
                    <span>Frete ({selectedShipping.name.split(" ")[0]})</span>
                    <span className="font-medium text-stone-950 dark:text-white">
                      {shippingPrice === 0
                        ? "Grátis"
                        : `R$ ${shippingPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-stone-950 dark:text-white border-t border-stone-200/50 pt-2 dark:border-stone-850">
                  <span>Total (Cartão 6x)</span>
                  <span>R$ {total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <span>No PIX (5% OFF)</span>
                  <span>R$ {totalPix.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              {/* Action checkout button */}
              <button
                onClick={() =>
                  onCheckout(
                    shippingPrice,
                    selectedShipping?.name || "Sem Envio",
                    activeCoupon,
                    discountAmount
                  )
                }
                className="w-full inline-flex h-12 items-center justify-center rounded-sm bg-stone-950 text-xs font-bold tracking-wider text-white transition-all hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white cursor-pointer"
              >
                FINALIZAR COMPRA <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
