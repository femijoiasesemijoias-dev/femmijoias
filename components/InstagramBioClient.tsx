"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShoppingBag,
  Sparkles,
  MessageCircle,
  Copy,
  Check,
  ShieldCheck,
  Truck,
  ExternalLink,
  ArrowRight,
  Tag,
  Play,
} from "lucide-react";
import CartDrawer from "@/components/CartDrawer";
import CheckoutModal from "@/components/CheckoutModal";
import { VideoBadge } from "@/components/MediaVideo";
import { trackEvent } from "@/analytics/pixel";
import { trackStoreEvent } from "@/lib/analytics";
import {
  ProductDetailData,
  PIX_DISCOUNT_PERCENT,
  getPixPrice,
  getProductPath,
} from "@/lib/product-utils";

interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

interface InstagramPost {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  thumbnail_url?: string;
  caption?: string;
  permalink: string;
  timestamp: string;
}

interface InstagramBioClientProps {
  products: ProductDetailData[];
  siteSettings: Record<string, string>;
}

export default function InstagramBioClient({
  products,
  siteSettings,
}: InstagramBioClientProps) {
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("TODOS");
  const [copiedCoupon, setCopiedCoupon] = useState(false);

  // Carrinho & Checkout integrados
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutShippingPrice, setCheckoutShippingPrice] = useState(0);
  const [checkoutShippingName, setCheckoutShippingName] = useState("Sem Envio");
  const [checkoutCouponCode, setCheckoutCouponCode] = useState("");
  const [checkoutDiscountAmount, setCheckoutDiscountAmount] = useState(0);

  const freeShippingMin = Number(siteSettings.free_shipping_min) || 350;
  const activeCoupon = (siteSettings.active_coupon || "BEMVINDA10").toUpperCase();
  const couponDiscount = Number(siteSettings.coupon_discount) || 10;
  const cleanHandle = (siteSettings.instagram || "@femmijoias.oficial").replace("@", "");

  const rawPhone = (siteSettings.contact_phone || "6192295814").replace(/\D/g, "");
  const whatsappNumber = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`;
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    "Olá! Vim pelo Instagram da FEMMI Joias e gostaria de ajuda para escolher uma peça."
  )}`;

  // Categorias únicas
  const categories = [
    "TODOS",
    ...Array.from(new Set(products.map((p) => p.category?.name || "Semijoias"))),
  ];

  const filteredProducts =
    selectedCategory === "TODOS"
      ? products
      : products.filter((p) => (p.category?.name || "Semijoias") === selectedCategory);

  useEffect(() => {
    const syncCart = () => {
      try {
        const localCart = localStorage.getItem("femmi_cart");
        if (localCart) setCartItems(JSON.parse(localCart));
      } catch {}
    };

    const handleCustomCartUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (Array.isArray(detail?.items)) {
        setCartItems(detail.items);
      } else {
        syncCart();
      }
      if (detail?.openDrawer) {
        setIsCartOpen(true);
      }
    };

    syncCart();
    window.addEventListener("femmi-cart-updated", handleCustomCartUpdate);
    window.addEventListener("storage", syncCart);

    // Busca posts reais do Instagram (se configurado)
    fetch("/api/instagram")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.configured && Array.isArray(data.posts)) {
          setPosts(data.posts.slice(0, 6));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("femmi-cart-updated", handleCustomCartUpdate);
      window.removeEventListener("storage", syncCart);
    };
  }, []);

  const saveCart = (items: CartItem[]) => {
    setCartItems(items);
    localStorage.setItem("femmi_cart", JSON.stringify(items));
  };

  const handleAddToCart = (product: ProductDetailData) => {
    const existingIndex = cartItems.findIndex((i) => i.id === product.id);
    const updated = [...cartItems];
    if (existingIndex > -1) {
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: Math.min(updated[existingIndex].quantity + 1, Math.max(product.stock, 1)),
      };
    } else {
      updated.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0]?.url || "/ring_gold.png",
        quantity: 1,
      });
    }
    saveCart(updated);
    setIsCartOpen(true);

    trackEvent("AddToCart", {
      content_ids: [product.sku || product.id],
      content_name: product.name,
      content_type: "product",
      value: product.price,
      currency: "BRL",
    });
    trackStoreEvent({
      eventType: "ADD_TO_CART",
      productId: product.id,
      productName: product.name,
      value: product.price,
    });
  };

  const handleCopyCoupon = async () => {
    try {
      await navigator.clipboard.writeText(activeCoupon);
      setCopiedCoupon(true);
      setTimeout(() => setCopiedCoupon(false), 2500);
    } catch {
      // ignora erro de clipboard
    }
  };

  const handleOpenCheckout = (
    shippingPrice: number,
    shippingName: string,
    couponCode: string,
    discountAmount: number
  ) => {
    setCheckoutShippingPrice(shippingPrice);
    setCheckoutShippingName(shippingName);
    setCheckoutCouponCode(couponCode);
    setCheckoutDiscountAmount(discountAmount);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
    trackStoreEvent({
      eventType: "CHECKOUT_START",
      value: cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0) - discountAmount,
    });
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 pb-16">
      {/* Barra fixa topo */}
      <header className="sticky top-0 z-40 bg-stone-50/90 dark:bg-stone-950/90 backdrop-blur-md border-b border-stone-200/70 dark:border-stone-800/70">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="font-serif text-xl font-semibold tracking-[0.25em] text-stone-950 dark:text-white"
          >
            FEMMI
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-brand-gold px-2 py-1"
            >
              Site Completo
            </Link>
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-full border border-stone-200 dark:border-stone-800 px-3 py-1.5 text-xs font-semibold hover:border-brand-gold cursor-pointer"
              aria-label="Abrir sacola"
            >
              <ShoppingBag className="h-4 w-4 text-brand-gold" />
              {cartCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-gold px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8">
        {/* Perfil / Hero do Link da Bio */}
        <section className="text-center flex flex-col items-center">
          <div className="h-20 w-20 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-brand-gold to-rose-500 shadow-md overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-femmi.svg"
              alt="Logo FEMMI Joias"
              className="h-full w-full rounded-full object-cover"
            />
          </div>

          <h1 className="mt-4 font-serif text-2xl sm:text-3xl font-light text-stone-950 dark:text-white">
            FEMMI Joias <span className="text-brand-gold italic">• Compre o Look</span>
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-stone-500 dark:text-stone-400 max-w-md">
            @{cleanHandle} — Prata 925 e semijoias autorais banhadas a ouro 18k e ródio nobre. Escolha sua peça
            favorita e finalize em segundos.
          </p>

          {/* Canais Sociais Oficiais */}
          <div className="mt-3 flex items-center justify-center gap-2.5 text-[11px]">
            <a
              href={`https://www.instagram.com/${cleanHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-1 font-semibold text-stone-700 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold transition-colors"
            >
              <span>Instagram</span>
            </a>
            <a
              href="https://www.tiktok.com/@femmijoias.oficial?lang=pt-BR"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-1 font-semibold text-stone-700 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
              </svg>
              <span>TikTok</span>
            </a>
          </div>

          {/* Selos rápidos */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-3 py-1 text-emerald-700 dark:text-emerald-400 font-semibold">
              <Sparkles className="h-3 w-3" /> {PIX_DISCOUNT_PERCENT}% OFF no PIX
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-3 py-1 text-stone-700 dark:text-stone-300 font-medium">
              <Truck className="h-3 w-3 text-brand-gold" /> Frete Grátis acima de R${" "}
              {freeShippingMin}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-3 py-1 text-stone-700 dark:text-stone-300 font-medium">
              <ShieldCheck className="h-3 w-3 text-brand-gold" /> 1 Ano de Garantia
            </span>
          </div>

          {/* Botões de Ação Rápida (Linktree de Luxo) */}
          <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopyCoupon}
              className="flex items-center justify-between rounded-xl border border-brand-gold/50 bg-brand-gold/10 px-4 py-3 text-left hover:bg-brand-gold/20 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Tag className="h-4 w-4 text-brand-gold shrink-0" />
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Cupom de {couponDiscount}% OFF
                  </span>
                  <span className="font-mono text-sm font-bold text-stone-950 dark:text-white">
                    {activeCoupon}
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-gold">
                {copiedCoupon ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copiar
                  </>
                )}
              </span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0" />
                <div className="text-left">
                  <span className="block text-[10px] uppercase tracking-wider opacity-80">
                    Atendimento VIP
                  </span>
                  <span className="text-xs font-bold">Falar no WhatsApp</span>
                </div>
              </div>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        {/* Vitrine Shoppable (Peças em Destaque no Instagram) */}
        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-stone-950 dark:text-white">
              Peças em Destaque
            </h2>
            <span className="text-xs text-stone-500">{filteredProducts.length} peças</span>
          </div>

          {/* Filtro por Categoria */}
          <div className="flex gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-stone-950 text-white dark:bg-brand-gold dark:text-white"
                    : "bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:border-brand-gold"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid Mobile-First de Alta Conversão */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-800 bg-white/70 dark:bg-stone-900/40 p-10 text-center space-y-2">
              <Sparkles className="h-6 w-6 text-brand-gold mx-auto" />
              <p className="font-serif text-base text-stone-900 dark:text-white">
                Nova coleção sendo preparada ✨
              </p>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Chame nossa equipe no WhatsApp acima para receber fotos das peças disponíveis hoje em Prata 925 e Banho Ouro 18k!
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {filteredProducts.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="flex flex-col rounded-xl bg-white dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800 overflow-hidden shadow-sm"
              >
                <Link
                  href={getProductPath(product)}
                  className="relative aspect-square w-full bg-stone-100 block overflow-hidden group"
                >
                  <Image
                    src={product.images?.[0]?.url || "/ring_gold.png"}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {product.videoUrl && (
                    <div className="absolute top-2 left-2 z-10 pointer-events-none">
                      <VideoBadge />
                    </div>
                  )}
                  {product.stock > 0 && product.stock <= 2 && (
                    <span className="absolute bottom-2 left-2 rounded bg-amber-600 px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                      Últimas peças
                    </span>
                  )}
                </Link>

                <div className="p-3 flex flex-1 flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                      {product.category?.name || "Semijoias"}
                    </span>
                    <Link
                      href={getProductPath(product)}
                      className="mt-0.5 block font-serif text-sm font-semibold text-stone-950 dark:text-white hover:text-brand-gold line-clamp-1"
                    >
                      {product.name}
                    </Link>
                    <div className="mt-1.5">
                      <span className="text-sm font-bold text-stone-950 dark:text-white">
                        R${" "}
                        {getPixPrice(product.price).toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                      <span className="ml-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        no PIX
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex gap-1.5">
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => handleAddToCart(product)}
                      className="flex-1 h-9 rounded-md bg-stone-950 text-white dark:bg-white dark:text-stone-950 text-[11px] font-bold hover:bg-brand-gold dark:hover:bg-brand-gold dark:hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {product.stock <= 0 ? "Esgotado" : "+ Sacola"}
                    </button>
                    <Link
                      href={getProductPath(product)}
                      className="h-9 w-9 rounded-md border border-stone-200 dark:border-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold"
                      title="Ver detalhes"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          )}
        </section>

        {/* Posts recentes do Instagram (quando Graph API estiver configurada) */}
        {posts.length > 0 && (
          <section className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
                Últimos posts em @{cleanHandle}
              </h2>
              <a
                href={`https://www.instagram.com/${cleanHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-gold hover:underline"
              >
                Abrir perfil
              </a>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {posts.map((post) => {
                const imgSrc =
                  post.media_type === "VIDEO"
                    ? post.thumbnail_url || post.media_url
                    : post.media_url;
                if (!imgSrc) return null;
                return (
                  <a
                    key={post.id}
                    href={post.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative aspect-square rounded-lg overflow-hidden bg-stone-200 block group"
                  >
                    <Image
                      src={imgSrc}
                      alt={post.caption?.slice(0, 50) || "Post FEMMI"}
                      fill
                      unoptimized
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {post.media_type === "VIDEO" && (
                      <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold uppercase text-white backdrop-blur-xs">
                        <Play className="h-2.5 w-2.5 fill-current" /> Reel
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Sacola + Checkout integrados */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(id, qty) =>
          saveCart(
            cartItems.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, qty) } : i))
          )
        }
        onRemoveItem={(id) => saveCart(cartItems.filter((i) => i.id !== id))}
        onCheckout={handleOpenCheckout}
        freeShippingMin={freeShippingMin}
        crossSellProducts={products
          .filter((p) => p.stock > 0)
          .slice(0, 6)
          .map((p) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            image: p.images?.[0]?.url || "/ring_gold.png",
            sku: p.sku,
          }))}
        onQuickAdd={(p) => {
          const found = products.find((prod) => prod.id === p.id);
          if (found) handleAddToCart(found);
        }}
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
