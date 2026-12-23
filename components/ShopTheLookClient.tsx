"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShoppingBag, Sparkles, Check, ExternalLink } from "lucide-react";
import CartDrawer from "@/components/CartDrawer";
import CheckoutModal from "@/components/CheckoutModal";
import { getProductPath } from "@/lib/product-utils";
import { trackEvent } from "@/analytics/pixel";
import { trackStoreEvent } from "@/lib/analytics";

export interface LookItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryName: string;
  metal: "prata" | "rodio" | "ouro";
  image: string;
}

export interface CuratedLook {
  id: string;
  badge: string;
  title: string;
  occasion: string;
  items: LookItem[];
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export default function ShopTheLookClient({
  looks,
  siteSettings,
}: {
  looks: CuratedLook[];
  siteSettings: Record<string, string>;
}) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutShippingPrice, setCheckoutShippingPrice] = useState(0);
  const [checkoutShippingName, setCheckoutShippingName] = useState("Sem Envio");
  const [checkoutCouponCode, setCheckoutCouponCode] = useState("");
  const [checkoutDiscountAmount, setCheckoutDiscountAmount] = useState(0);
  const [addedLookId, setAddedLookId] = useState<string | null>(null);

  const freeShippingMin = Number(siteSettings.free_shipping_min) || 350;

  useEffect(() => {
    const syncCart = () => {
      try {
        const saved = localStorage.getItem("femmi_cart");
        if (saved) setCartItems(JSON.parse(saved));
      } catch {}
    };
    const handleCustom = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (Array.isArray(detail?.items)) setCartItems(detail.items);
      else syncCart();
      if (detail?.openDrawer) setIsCartOpen(true);
    };
    syncCart();
    window.addEventListener("femmi-cart-updated", handleCustom);
    window.addEventListener("storage", syncCart);
    return () => {
      window.removeEventListener("femmi-cart-updated", handleCustom);
      window.removeEventListener("storage", syncCart);
    };
  }, []);

  const saveCart = (next: CartItem[]) => {
    setCartItems(next);
    localStorage.setItem("femmi_cart", JSON.stringify(next));
  };

  const handleAddLook = (look: CuratedLook) => {
    const next = [...cartItems];
    for (const item of look.items) {
      const idx = next.findIndex((i) => i.id === item.id);
      if (idx > -1) {
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
      } else {
        next.push({
          id: item.id,
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: 1,
        });
      }
      trackStoreEvent({
        eventType: "ADD_TO_CART",
        productId: item.id,
        productName: item.name,
        value: item.price,
      });
    }
    saveCart(next);
    setAddedLookId(look.id);
    setTimeout(() => setAddedLookId(null), 3000);
    setIsCartOpen(true);

    trackEvent("AddToCart", {
      content_ids: look.items.map((i) => i.sku || i.id),
      content_name: look.title,
      content_type: "product",
      value: look.items.reduce((s, i) => s + i.price, 0),
      currency: "BRL",
    });
  };

  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#fbf8f3] dark:bg-stone-950 text-[#1f1b18] dark:text-stone-100">
      <header className="sticky top-0 z-40 border-b border-stone-200/70 dark:border-stone-800 bg-[#fbf8f3]/95 dark:bg-stone-950/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 hover:text-brand-gold transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar à Vitrine
          </Link>
          <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-[0.25em] text-stone-950 dark:text-white"
          >
            FEMMI
          </Link>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3.5 py-1.5 text-xs font-semibold hover:border-brand-gold cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-brand-gold" />
            <span className="hidden sm:inline">Sacola</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-gold px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brand-gold mb-2">
            <Sparkles className="h-3.5 w-3.5" /> Curadoria de Composições
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-light text-stone-950 dark:text-white">
            Compre o <span className="font-semibold italic text-brand-gold">Look</span>
          </h1>
          <p className="mt-4 text-sm text-stone-600 dark:text-stone-400">
            Combinações pensadas por acabamento e ocasião. Ao adicionar um look completo, o desconto progressivo (<strong>5% em 2 peças</strong> ou <strong>10% em 3+ peças</strong>) + <strong>5% OFF no PIX</strong> é aplicado automaticamente na sacola.
          </p>
        </div>

        <div className="space-y-10">
          {looks.map((look) => {
            const sum = look.items.reduce((s, i) => s + i.price, 0);
            const progPct = look.items.length >= 3 ? 10 : look.items.length === 2 ? 5 : 0;
            const mixPrice = sum * (1 - progPct / 100);
            const mixPixPrice = mixPrice * 0.95;
            const totalSavings = sum - mixPixPrice;

            return (
              <section
                key={look.id}
                className="rounded-2xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/50 p-6 sm:p-8 shadow-xs"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <span className="inline-block rounded-full bg-[#f4ede3] dark:bg-stone-800 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-gold mb-2">
                      {look.badge}
                    </span>
                    <h2 className="font-serif text-2xl font-medium text-stone-950 dark:text-white">
                      {look.title}
                    </h2>
                    <p className="mt-1 text-xs text-stone-500">{look.occasion}</p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="text-left sm:text-right">
                      <span className="text-xs text-stone-400 line-through block">
                        Individual: R$ {sum.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-xl font-bold text-stone-950 dark:text-white">
                        R$ {mixPixPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        <span className="ml-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          no PIX
                        </span>
                      </span>
                      <span className="block text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Economia de R$ {totalSavings.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} ({progPct}% Mix + 5% PIX)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddLook(look)}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-stone-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-gold transition-colors cursor-pointer shrink-0"
                    >
                      {addedLookId === look.id ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" /> Adicionado!
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-4 w-4" /> Adicionar Look ({look.items.length} peças)
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
                  {look.items.map((item) => (
                    <Link
                      key={item.id}
                      href={getProductPath(item)}
                      className="group flex sm:flex-col gap-3 rounded-xl border border-stone-200/60 dark:border-stone-800 bg-[#fbf8f3]/60 dark:bg-stone-950/40 p-3 hover:border-brand-gold/50 transition-all"
                    >
                      <div className="relative h-24 w-24 sm:h-auto sm:w-full sm:aspect-[4/5] rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="(max-width: 640px) 96px, 320px"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="flex flex-col justify-between min-w-0 flex-1">
                        <div>
                          <span className="text-[9px] font-semibold uppercase tracking-widest text-brand-gold">
                            {item.categoryName}
                          </span>
                          <h3 className="mt-0.5 font-serif text-sm font-medium text-stone-900 dark:text-white line-clamp-2 group-hover:text-brand-gold transition-colors">
                            {item.name}
                          </h3>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-stone-950 dark:text-white">
                            R$ {item.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-stone-400 group-hover:text-brand-gold">
                            Ver peça <ExternalLink className="h-3 w-3" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id, qty) =>
          saveCart(cartItems.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, qty) } : i)))
        }
        onRemoveItem={(id) => saveCart(cartItems.filter((i) => i.id !== id))}
        onCheckout={(shipPrice, shipName, coupon, discount) => {
          setCheckoutShippingPrice(shipPrice);
          setCheckoutShippingName(shipName);
          setCheckoutCouponCode(coupon);
          setCheckoutDiscountAmount(discount);
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        freeShippingMin={freeShippingMin}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cartItems}
        shippingPrice={checkoutShippingPrice}
        shippingName={checkoutShippingName}
        couponCode={checkoutCouponCode}
        discountAmount={checkoutDiscountAmount}
        onSuccess={() => {
          saveCart([]);
          setIsCheckoutOpen(false);
        }}
        pixKey={siteSettings.pix_key}
      />
    </div>
  );
}
