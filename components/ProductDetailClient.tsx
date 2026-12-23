"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
  Gift,
  RefreshCw,
  Ruler,
  MessageCircle,
  Sparkles,
  Check,
  X,
  Share2,
  ArrowLeft,
  Play,
} from "lucide-react";
import CartDrawer from "@/components/CartDrawer";
import CheckoutModal from "@/components/CheckoutModal";
import ProductReviews from "@/components/ProductReviews";
import MediaVideo from "@/components/MediaVideo";
import ImageZoomMagnifier from "@/components/ImageZoomMagnifier";
import { trackEvent } from "@/analytics/pixel";
import { trackStoreEvent } from "@/lib/analytics";
import {
  ProductDetailData,
  PIX_DISCOUNT_PERCENT,
  MAX_INSTALLMENTS,
  getPixPrice,
  getProductPath,
  getInstallmentInfo,
} from "@/lib/product-utils";

interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

interface ProductDetailClientProps {
  product: ProductDetailData;
  relatedProducts: ProductDetailData[];
  siteSettings: Record<string, string>;
}

const RING_SIZES = [
  { aro: "12", circunferencia: "5,2 cm" },
  { aro: "14", circunferencia: "5,4 cm" },
  { aro: "16", circunferencia: "5,6 cm" },
  { aro: "18", circunferencia: "5,8 cm" },
  { aro: "20", circunferencia: "6,0 cm" },
  { aro: "22", circunferencia: "6,2 cm" },
];

const NECKLACE_LENGTHS = [
  { tamanho: "40 cm (Choker)", caimento: "Rente ao pescoço, ideal para base do mix" },
  { tamanho: "45 cm (Curto)", caimento: "Altura da clavícula — tamanho clássico" },
  { tamanho: "50 cm (Médio)", caimento: "Logo abaixo da clavícula, ótimo com pingentes" },
  { tamanho: "60 cm (Longo)", caimento: "Altura do busto, perfeito para sobreposições" },
];

export default function ProductDetailClient({
  product,
  relatedProducts,
  siteSettings,
}: ProductDetailClientProps) {
  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ id: "fallback", url: "/ring_gold.png" }];

  const mediaItems = useMemo(() => {
    const list: { id: string; type: "image" | "video"; url: string }[] = images.map((img) => ({
      id: img.id,
      type: "image",
      url: img.url,
    }));
    if (product.videoUrl && product.videoUrl.trim()) {
      list.push({
        id: "product-video",
        type: "video",
        url: product.videoUrl.trim(),
      });
    }
    return list;
  }, [images, product.videoUrl]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const activeMedia = mediaItems[activeImageIndex] || mediaItems[0];
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showCareGuide, setShowCareGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Simulador de Frete & Prazo por CEP direto na página do produto
  const [pdpCep, setPdpCep] = useState("");
  const [pdpShippingLoading, setPdpShippingLoading] = useState(false);
  const [pdpShippingError, setPdpShippingError] = useState<string | null>(null);
  const [pdpShippingOptions, setPdpShippingOptions] = useState<
    { id: string; name: string; price: number; deliveryTime: string }[]
  >([]);

  const handleCalculatePdpShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = pdpCep.replace(/\D/g, "");
    if (digits.length !== 8) {
      setPdpShippingError("Informe um CEP válido com 8 dígitos.");
      return;
    }
    setPdpShippingLoading(true);
    setPdpShippingError(null);
    try {
      const res = await fetch("/api/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zipcode: digits,
          items: [{ productId: product.id, quantity }],
          amount: finalPrice * quantity,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Não foi possível consultar o prazo.");
      setPdpShippingOptions(Array.isArray(data) ? data.slice(0, 3) : []);
    } catch (err: any) {
      setPdpShippingError(err?.message || "Erro ao consultar prazo para este CEP.");
      setPdpShippingOptions([]);
    } finally {
      setPdpShippingLoading(false);
    }
  };

  // Detecta material específico desta peça (evita misturar Prata 925 com Banho Ouro 18k)
  const productMaterialInfo = useMemo(() => {
    const raw = `${product.name} ${product.description}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (raw.includes("prata 925") || raw.includes("prata925")) {
      const hasRodio = raw.includes("rodio");
      return {
        isSilver: true,
        base: "Prata 925 Legítima (92,5% prata pura)",
        finish: hasRodio ? "Prata 925 com acabamento em Ródio Nobre" : "Prata 925 Polida",
        note: hasRodio
          ? "Esta peça tem base em Prata 925 legítima com acabamento em Ródio Nobre (não possui banho de Ouro 18k)."
          : "Esta peça é produzida em Prata 925 legítima polida e não possui banho de Ouro 18k.",
        warrantyShort: "Autenticidade da Prata 925",
      };
    }
    if (raw.includes("rodio")) {
      return {
        isSilver: false,
        base: "Semijoia Hipoalergênica (Níquel-Free)",
        finish: "Banho de Ródio Nobre + camada de paládio",
        note: "Semijoia com banho de Ródio Nobre e camada antialérgica de paládio (100% livre de níquel).",
        warrantyShort: "1 ano no banho de Ródio Nobre",
      };
    }
    return {
      isSilver: false,
      base: "Semijoia Hipoalergênica (Níquel-Free)",
      finish: "Banho de Ouro 18k (5 a 10 milésimos) + paládio",
      note: "Semijoia com banho de Ouro 18k de alta espessura e camada antialérgica de paládio (100% livre de níquel).",
      warrantyShort: "1 ano no banho de Ouro 18k",
    };
  }, [product.name, product.description]);

  // Agrupamento de variantes por tipo (ex: "Banho", "Tamanho")
  const variantGroups = useMemo(() => {
    const groups: Record<string, typeof product.variants> = {};
    for (const v of product.variants || []) {
      if (!groups[v.name]) groups[v.name] = [];
      groups[v.name].push(v);
    }
    return groups;
  }, [product.variants]);

  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const [groupName, list] of Object.entries(variantGroups)) {
      if (list.length > 0) initial[groupName] = list[0].id;
    }
    return initial;
  });

  // Carrinho & Checkout integrados com localStorage ("femmi_cart")
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutShippingPrice, setCheckoutShippingPrice] = useState(0);
  const [checkoutShippingName, setCheckoutShippingName] = useState("Sem Envio");
  const [checkoutCouponCode, setCheckoutCouponCode] = useState("");
  const [checkoutDiscountAmount, setCheckoutDiscountAmount] = useState(0);

  const freeShippingMin = Number(siteSettings.free_shipping_min) || 350;

  // Ajuste de preço pelas variantes selecionadas
  const variantPriceAdjustment = useMemo(() => {
    let adj = 0;
    for (const variantId of Object.values(selectedVariants)) {
      const found = product.variants?.find((v) => v.id === variantId);
      if (found) adj += found.priceAdjustment;
    }
    return adj;
  }, [selectedVariants, product.variants]);

  const finalPrice = product.price + variantPriceAdjustment;
  const pixPrice = getPixPrice(finalPrice);
  const installmentPrice = finalPrice / MAX_INSTALLMENTS;

  // Carrega carrinho do localStorage, escuta atualizações da Consultora IA e dispara ViewContent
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

    trackEvent("ViewContent", {
      content_ids: [product.sku || product.id],
      content_name: product.name,
      content_category: product.category?.name || "Semijoias",
      content_type: "product",
      value: product.price,
      currency: "BRL",
    });
    trackStoreEvent({
      eventType: "PRODUCT_VIEW",
      productId: product.id,
      productName: product.name,
      value: product.price,
    });

    return () => {
      window.removeEventListener("femmi-cart-updated", handleCustomCartUpdate);
      window.removeEventListener("storage", syncCart);
    };
  }, [product]);

  const saveCart = (items: CartItem[]) => {
    setCartItems(items);
    localStorage.setItem("femmi_cart", JSON.stringify(items));
  };

  const addProductToCart = (target: ProductDetailData, qty = 1, variantLabel?: string) => {
    const displayName = variantLabel ? `${target.name} (${variantLabel})` : target.name;
    const itemPrice =
      target.id === product.id ? finalPrice : target.price;

    const existingIndex = cartItems.findIndex((item) => item.id === target.id);
    const updatedCart = [...cartItems];

    if (existingIndex > -1) {
      const nextQty = Math.min(updatedCart[existingIndex].quantity + qty, Math.max(target.stock, 1));
      updatedCart[existingIndex] = {
        ...updatedCart[existingIndex],
        quantity: nextQty,
      };
    } else {
      updatedCart.push({
        id: target.id,
        name: displayName,
        price: itemPrice,
        image: target.images?.[0]?.url || "/ring_gold.png",
        quantity: qty,
      });
    }

    saveCart(updatedCart);
    setIsCartOpen(true);

    trackEvent("AddToCart", {
      content_ids: [target.sku || target.id],
      content_name: displayName,
      content_type: "product",
      value: itemPrice * qty,
      currency: "BRL",
    });
    trackStoreEvent({
      eventType: "ADD_TO_CART",
      productId: target.id,
      productName: target.name,
      value: itemPrice * qty,
    });
  };

  const handleAddMainProduct = () => {
    const selectedLabels = Object.values(selectedVariants)
      .map((id) => product.variants?.find((v) => v.id === id)?.value)
      .filter(Boolean)
      .join(" / ");
    addProductToCart(product, quantity, selectedLabels || undefined);
  };

  const handleUpdateCartQuantity = (id: string, qty: number) => {
    const updated = cartItems.map((item) =>
      item.id === id ? { ...item, quantity: Math.max(1, qty) } : item
    );
    saveCart(updated);
  };

  const handleRemoveCartItem = (id: string) => {
    saveCart(cartItems.filter((item) => item.id !== id));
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

    trackEvent("InitiateCheckout", {
      content_ids: cartItems.map((i) => i.id),
      num_items: cartItems.reduce((sum, i) => sum + i.quantity, 0),
      value: cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0) - discountAmount,
      currency: "BRL",
    });
    trackStoreEvent({
      eventType: "CHECKOUT_START",
      value: cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0) - discountAmount,
    });
  };

  const handleCheckoutSuccess = () => {
    saveCart([]);
    setIsCheckoutOpen(false);
  };

  // Link de WhatsApp contextual
  const rawPhone = (siteSettings.contact_phone || "6192295814").replace(/\D/g, "");
  const whatsappNumber = rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`;
  const productUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://${siteSettings.domain || "femmijoias.com.br"}${getProductPath(product)}`;
  const whatsappText = encodeURIComponent(
    `Olá! Vi a peça *${product.name}* (SKU: ${product.sku}) no site da FEMMI Joias e gostaria de tirar uma dúvida: ${productUrl}`
  );
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${whatsappText}`;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${product.name} | FEMMI Joias`,
          text: `Olha essa semijoia da FEMMI: ${product.name}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      // usuário cancelou compartilhamento
    }
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  // Produtos sugeridos para o Cross-sell dentro da sacola
  const crossSellProducts = relatedProducts.map((rp) => ({
    id: rp.id,
    name: rp.name,
    price: rp.price,
    image: rp.images?.[0]?.url || "/ring_gold.png",
    sku: rp.sku,
  }));

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 pb-24 lg:pb-0">
      {/* Top Bar de Frete Grátis e Cupom */}
      <div className="bg-stone-950 text-stone-100 text-[11px] py-2 px-4 text-center tracking-wide">
        <span>
          Frete grátis acima de{" "}
          <strong className="text-brand-gold">
            R$ {freeShippingMin.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </strong>{" "}
          • <strong>{PIX_DISCOUNT_PERCENT}% OFF no PIX</strong> • Parcelamento no cartão
        </span>
      </div>

      {/* Header compacto */}
      <header className="sticky top-0 z-40 border-b border-stone-200/70 dark:border-stone-800/70 bg-stone-50/90 dark:bg-stone-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 hover:text-brand-gold dark:text-stone-300 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Voltar à Vitrine</span>
          </Link>

          <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-[0.25em] text-stone-950 dark:text-white"
          >
            FEMMI
          </Link>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-full border border-stone-200 dark:border-stone-800 px-3.5 py-2 text-xs font-semibold hover:border-brand-gold transition-colors cursor-pointer"
            aria-label="Abrir sacola"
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

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
          <Link href="/" className="hover:text-brand-gold transition-colors">
            Início
          </Link>
          <span>/</span>
          <Link href="/#destaques" className="hover:text-brand-gold transition-colors">
            {product.category?.name || "Semijoias"}
          </Link>
          <span>/</span>
          <span className="text-stone-800 dark:text-stone-200 font-medium truncate">
            {product.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Coluna Esquerda: Galeria */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMedia.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  onClick={() => {
                    if (activeMedia.type === "image") setIsLightboxOpen(true);
                  }}
                  className={`relative w-full h-full ${activeMedia.type === "image" ? "cursor-zoom-in" : ""}`}
                >
                  {activeMedia.type === "video" ? (
                    <MediaVideo
                      url={activeMedia.url}
                      poster={images[0]?.url}
                      mode="product"
                      title={product.name}
                    />
                  ) : (
                    <ImageZoomMagnifier
                      src={activeMedia.url}
                      alt={product.name}
                      zoomScale={2.4}
                      onClick={() => setIsLightboxOpen(true)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Badges de urgência / novidade */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 z-10">
                {product.isNew && (
                  <span className="px-3 py-1 rounded-full bg-stone-950/85 text-white text-[10px] font-semibold uppercase tracking-widest backdrop-blur-sm">
                    Novidade
                  </span>
                )}
                {product.stock === 1 && (
                  <span className="px-3 py-1 rounded-full bg-stone-950/85 text-white text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                    Peça única disponível
                  </span>
                )}
                {product.stock === 2 && (
                  <span className="px-3 py-1 rounded-full bg-stone-900/80 text-white text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                    Curadoria limitada
                  </span>
                )}
                {product.stock <= 0 && (
                  <span className="px-3 py-1 rounded-full bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider">
                    Esgotado
                  </span>
                )}
              </div>

              {/* Botão Compartilhar */}
              <button
                onClick={handleShare}
                className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-stone-900/90 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 shadow-sm hover:text-brand-gold transition-colors cursor-pointer"
                title="Compartilhar link da peça"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{copiedLink ? "Link copiado!" : "Compartilhar"}</span>
              </button>

              {mediaItems.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setActiveImageIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/85 dark:bg-stone-900/85 p-2 shadow hover:text-brand-gold transition-colors cursor-pointer"
                    aria-label="Mídia anterior"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev + 1) % mediaItems.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-white/85 dark:bg-stone-900/85 p-2 shadow hover:text-brand-gold transition-colors cursor-pointer"
                    aria-label="Próxima mídia"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Miniaturas (Fotos + Vídeo) */}
            {mediaItems.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {mediaItems.map((media, idx) => (
                  <button
                    key={media.id}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      activeImageIndex === idx
                        ? "border-brand-gold shadow-sm"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {media.type === "video" ? (
                      <div className="relative w-full h-full bg-stone-900 flex flex-col items-center justify-center text-white">
                        {images[0]?.url && (
                          <Image
                            src={images[0].url}
                            alt={`Vídeo ${product.name}`}
                            fill
                            className="object-cover opacity-45"
                          />
                        )}
                        <div className="relative z-10 flex flex-col items-center gap-1">
                          <span className="h-8 w-8 rounded-full bg-brand-gold/95 text-white flex items-center justify-center shadow">
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-wider">Vídeo</span>
                        </div>
                      </div>
                    ) : (
                      <Image src={media.url} alt={`${product.name} ${idx + 1}`} fill className="object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Coluna Direita: Compra e CRO */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-widest text-brand-gold">
                {product.category?.name || "Semijoias"}
              </span>{" "}
              <span className="text-[11px] text-stone-400 font-mono">SKU: {product.sku}</span>
            </div>

            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-stone-950 dark:text-white tracking-tight">
              {product.name}
            </h1>

            {/* Bloco de Preço + PIX em destaque */}
            <div className="mt-5 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/50 p-5">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold text-stone-950 dark:text-white">
                  R$ {pixPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </span>{" "}
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {PIX_DISCOUNT_PERCENT}% OFF no PIX
                </span>
              </div>

              <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                ou{" "}
                <strong className="text-stone-800 dark:text-stone-200">
                  R$ {finalPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>{" "}
                — <strong className="text-stone-800 dark:text-stone-200">{getInstallmentInfo(finalPrice).label}</strong>{" "}
                (ou de 4x a 12x com juros no cartão).
              </p>

              {finalPrice >= freeShippingMin && (
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Truck className="h-4 w-4" />
                  Esta peça já garante Frete Grátis!
                </div>
              )}
            </div>

            {/* Variantes (se existirem) */}
            {Object.keys(variantGroups).length > 0 && (
              <div className="mt-6 space-y-4">
                {Object.entries(variantGroups).map(([groupName, options]) => (
                  <div key={groupName}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300">
                        {groupName}
                      </span>
                      {(groupName.toLowerCase().includes("tamanho") ||
                        groupName.toLowerCase().includes("comprimento")) && (
                        <button
                          type="button"
                          onClick={() => setShowSizeGuide((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-xs text-brand-gold hover:underline cursor-pointer"
                        >
                          <Ruler className="h-3.5 w-3.5" />
                          Guia de Medidas
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {options.map((opt) => {
                        const isSelected = selectedVariants[groupName] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSelectedVariants((prev) => ({
                                ...prev,
                                [groupName]: opt.id,
                              }))
                            }
                            className={`px-4 py-2 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                              isSelected
                                ? "border-brand-gold bg-brand-gold/10 text-brand-gold"
                                : "border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-500"
                            }`}
                          >
                            {opt.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quantidade + Botão Principal de Compra */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="flex items-center justify-between border border-stone-300 dark:border-stone-700 rounded-md px-2 h-12 sm:w-32 bg-white dark:bg-stone-900">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-2 text-lg text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  aria-label="Diminuir quantidade"
                >
                  −
                </button>
                <span className="text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(product.stock, 1), q + 1))
                  }
                  className="px-2 text-lg text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  aria-label="Aumentar quantidade"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddMainProduct}
                className="flex-1 h-12 rounded-md bg-stone-950 text-white dark:bg-white dark:text-stone-950 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold dark:hover:bg-brand-gold dark:hover:text-white transition-all inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
              >
                <ShoppingBag className="h-4 w-4" />
                {product.stock <= 0 ? "PEÇA ESGOTADA" : "ADICIONAR À SACOLA"}
              </button>
            </div>

            {/* Simulador de Frete e Prazo por CEP */}
            <div className="mt-4 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/40 p-4 space-y-2.5">
              <div className="space-y-1 text-xs">
                <span className="font-semibold text-stone-900 dark:text-white inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-brand-gold" />
                  Consulte frete e prazo total de entrega
                </span>
                <p className="text-[11px] text-stone-500">
                  <strong>Postagem (Brasília/DF):</strong> até 24h úteis • <strong>Transporte:</strong> calculado abaixo pelo CEP.
                </p>
              </div>
              <form onSubmit={handleCalculatePdpShipping} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={9}
                  placeholder="Digite seu CEP (ex: 70040-010)"
                  value={pdpCep}
                  onChange={(e) => {
                    const d = e.target.value.replace(/\D/g, "").slice(0, 8);
                    setPdpCep(d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d);
                    setPdpShippingError(null);
                  }}
                  className="flex-1 h-9 rounded-md border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 text-xs focus:outline-none focus:border-brand-gold"
                />
                <button
                  type="submit"
                  disabled={pdpShippingLoading}
                  className="h-9 px-4 rounded-md bg-stone-900 text-white text-[11px] font-semibold hover:bg-brand-gold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {pdpShippingLoading ? "Calculando..." : "Calcular"}
                </button>
              </form>
              {pdpShippingError && (
                <p className="text-[11px] text-red-600">{pdpShippingError}</p>
              )}
              {pdpShippingOptions.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  {pdpShippingOptions.map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-center justify-between gap-2 rounded bg-stone-50 dark:bg-stone-950/60 px-3 py-2 text-[11px]"
                    >
                      <span className="text-stone-700 dark:text-stone-300">
                        <strong>{opt.name}</strong> — transporte: {opt.deliveryTime} <span className="text-stone-400">(+ 24h úteis postagem)</span>
                      </span>
                      <span className={`font-bold shrink-0 ${opt.price === 0 ? "text-emerald-600" : "text-stone-900 dark:text-white"}`}>
                        {opt.price === 0
                          ? "Grátis"
                          : `R$ ${opt.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Botão WhatsApp Contextual (apoio consultivo discreto) */}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 h-10 w-full rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/40 text-stone-700 dark:text-stone-300 text-xs font-medium hover:border-emerald-600 hover:text-emerald-700 transition-colors inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              Falar com uma consultora no WhatsApp
            </a>

            {/* Descrição */}
            <div className="mt-6 pt-6 border-t border-stone-200 dark:border-stone-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-white mb-2">
                Sobre a Peça
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-400 whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* Ficha Técnica Visual da Peça */}
            <div className="mt-6 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/40 overflow-hidden">
              <div className="px-4 py-2.5 bg-stone-100/70 dark:bg-stone-900 border-b border-stone-200/70 dark:border-stone-800">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                  Ficha Técnica da Peça
                </h2>
              </div>
              <dl className="divide-y divide-stone-100 dark:divide-stone-800/70 text-xs">
                <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                  <dt className="text-stone-500">Material base</dt>
                  <dd className="col-span-2 font-medium text-stone-900 dark:text-stone-100">{productMaterialInfo.base}</dd>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                  <dt className="text-stone-500">Acabamento</dt>
                  <dd className="col-span-2 font-medium text-stone-900 dark:text-stone-100">{productMaterialInfo.finish}</dd>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                  <dt className="text-stone-500">Alergia / Níquel</dt>
                  <dd className="col-span-2 font-medium text-stone-900 dark:text-stone-100">100% livre de níquel (hipoalergênica)</dd>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                  <dt className="text-stone-500">Código SKU</dt>
                  <dd className="col-span-2 font-mono text-stone-800 dark:text-stone-200">{product.sku}</dd>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                  <dt className="text-stone-500">Garantia</dt>
                  <dd className="col-span-2 font-medium text-stone-900 dark:text-stone-100">1 ano com Certificado de Garantia</dd>
                </div>
                <div className="grid grid-cols-3 px-4 py-2.5 gap-2">
                  <dt className="text-stone-500">Envio &amp; Embalagem</dt>
                  <dd className="col-span-2 font-medium text-stone-900 dark:text-stone-100">Brasília/DF (postagem em 24h úteis) • Embalagem Especial FEMMI</dd>
                </div>
              </dl>
              <div className="px-4 py-2.5 bg-[#faf7f2] dark:bg-stone-950/50 border-t border-stone-100 dark:border-stone-800 text-[11px] text-stone-600 dark:text-stone-400">
                {productMaterialInfo.note}
              </div>
            </div>

            {/* Acordeão: Como cuidar da sua peça */}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowCareGuide((prev) => !prev)}
                className="w-full flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/40 px-4 py-3 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:border-brand-gold transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-gold" />
                  {productMaterialInfo.isSilver
                    ? "Como cuidar da sua Prata 925"
                    : "Como cuidar da sua Semijoia"}
                </span>
                <span>{showCareGuide ? "Ocultar" : "Ver cuidados"}</span>
              </button>

              <AnimatePresence>
                {showCareGuide && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 text-xs text-stone-600 dark:text-stone-400 space-y-2">
                      <ul className="list-disc pl-4 space-y-1.5">
                        <li>Evite contato direto com perfumes, cremes hidratantes e sprays — aplique-os antes de colocar a peça.</li>
                        <li>Retire antes de banho, piscina (cloro), mar ou atividades físicas intensas.</li>
                        <li>Guarde separadamente na Embalagem Especial FEMMI, em local seco e longe da umidade.</li>
                        {productMaterialInfo.isSilver ? (
                          <li>A Prata 925 pode sofrer oxidação natural com o tempo (não é defeito): basta polir suavemente com flanela mágica ou limpa-pratas para devolver o brilho original.</li>
                        ) : (
                          <li>Limpe apenas com flanela seca e macia, evitando produtos abrasivos ou álcool.</li>
                        )}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Botão Guia de Medidas (sempre acessível) */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowSizeGuide((prev) => !prev)}
                className="w-full flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/40 px-4 py-3 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:border-brand-gold transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-brand-gold" />
                  Guia de Medidas (Anéis e Correntes)
                </span>
                <span>{showSizeGuide ? "Ocultar" : "Ver tabela"}</span>
              </button>

              <AnimatePresence>
                {showSizeGuide && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 text-xs space-y-4">
                      <div>
                        <h3 className="font-bold text-stone-900 dark:text-white mb-2">
                          Aros de Anéis (circunferência do dedo)
                        </h3>
                        <div className="grid grid-cols-3 gap-2">
                          {RING_SIZES.map((s) => (
                            <div
                              key={s.aro}
                              className="rounded bg-stone-50 dark:bg-stone-950 p-2 text-center border border-stone-200/60 dark:border-stone-800"
                            >
                              <div className="font-bold text-brand-gold">Aro {s.aro}</div>
                              <div className="text-[11px] text-stone-500">{s.circunferencia}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h3 className="font-bold text-stone-900 dark:text-white mb-2">
                          Comprimentos de Correntes
                        </h3>
                        <ul className="space-y-1.5 text-stone-600 dark:text-stone-400">
                          {NECKLACE_LENGTHS.map((n) => (
                            <li key={n.tamanho}>
                              <strong className="text-stone-900 dark:text-stone-200">
                                {n.tamanho}:
                              </strong>{" "}
                              {n.caimento}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Selos de Confiança (alinhados ao material real da peça e ao CDC) */}
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2.5 rounded-lg bg-white dark:bg-stone-900/40 p-3 border border-stone-200/60 dark:border-stone-800">
                <ShieldCheck className="h-4 w-4 text-brand-gold shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-stone-900 dark:text-white">1 Ano de Garantia</strong>
                  <span className="text-[11px] text-stone-500">{productMaterialInfo.warrantyShort}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg bg-white dark:bg-stone-900/40 p-3 border border-stone-200/60 dark:border-stone-800">
                <Sparkles className="h-4 w-4 text-brand-gold shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-stone-900 dark:text-white">Hipoalergênica</strong>
                  <span className="text-[11px] text-stone-500">100% livre de níquel</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg bg-white dark:bg-stone-900/40 p-3 border border-stone-200/60 dark:border-stone-800">
                <RefreshCw className="h-4 w-4 text-brand-gold shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-stone-900 dark:text-white">Devolução e Troca</strong>
                  <span className="text-[11px] text-stone-500 leading-snug block">
                    Devolução por arrependimento em até 7 dias corridos (CDC). 1ª troca grátis em até 30 dias corridos.
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg bg-white dark:bg-stone-900/40 p-3 border border-stone-200/60 dark:border-stone-800">
                <Gift className="h-4 w-4 text-brand-gold shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-stone-900 dark:text-white">Embalagem Especial</strong>
                  <span className="text-[11px] text-stone-500">Pronta para presentear</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Avaliações de Clientes (Prova Social / UGC) */}
        <ProductReviews productId={product.id} productName={product.name} />

        {/* Cross-sell: Combine com esta peça (Monte seu Mix) */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-12 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-end justify-between mb-8">
              <div>
                <span className="text-xs font-semibold uppercase tracking-widest text-brand-gold">
                  Curadoria de Mix
                </span>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-light text-stone-950 dark:text-white">
                  {productMaterialInfo.isSilver
                    ? "Combina com esta peça em Prata 925"
                    : productMaterialInfo.finish.includes("Ródio")
                    ? "Combina com esta peça em Ródio Nobre"
                    : "Combina com esta peça em Ouro 18k"}
                </h2>
              </div>
              <Link
                href="/#destaques"
                className="text-xs font-semibold text-brand-gold hover:underline"
              >
                Ver todo o acervo
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((rel) => (
                <div
                  key={rel.id}
                  className="group flex flex-col rounded-lg bg-white dark:bg-stone-900/40 border border-stone-200/60 dark:border-stone-800 overflow-hidden"
                >
                  <Link
                    href={getProductPath(rel)}
                    className="relative aspect-square w-full bg-stone-100 overflow-hidden block"
                  >
                    <Image
                      src={rel.images?.[0]?.url || "/ring_gold.png"}
                      alt={rel.name}
                      fill
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="p-4 flex flex-1 flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                        {rel.category?.name || "Semijoias"}
                      </span>
                      <Link
                        href={getProductPath(rel)}
                        className="mt-1 block font-serif text-sm font-semibold text-stone-950 dark:text-white hover:text-brand-gold line-clamp-1"
                      >
                        {rel.name}
                      </Link>
                      <div className="mt-2">
                        <span className="text-sm font-bold text-stone-950 dark:text-white">
                          R$ {getPixPrice(rel.price).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                        <span className="ml-1.5 text-[10px] text-emerald-600 font-semibold">
                          no PIX
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => addProductToCart(rel, 1)}
                      className="mt-3 w-full h-9 rounded-sm bg-stone-950 text-white dark:bg-stone-200 dark:text-stone-950 text-[11px] font-bold uppercase tracking-wider hover:bg-brand-gold dark:hover:bg-brand-gold dark:hover:text-white transition-colors cursor-pointer"
                    >
                      + Adicionar ao Mix
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Lightbox Zoom */}
      <AnimatePresence>
        {isLightboxOpen && activeMedia.type === "image" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          >
            <button
              onClick={() => setIsLightboxOpen(false)}
              className="absolute top-6 right-6 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
              aria-label="Fechar zoom"
            >
              <X className="h-6 w-6" />
            </button>
            <div className="relative w-full max-w-3xl aspect-square">
              <Image
                src={activeMedia.url}
                alt={product.name}
                fill
                className="object-contain"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTA Fixo Inferior no Mobile (evita voltar ao topo após ler ficha técnica) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-950/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="min-w-0">
          <span className="block text-sm font-bold text-stone-950 dark:text-white leading-tight">
            R$ {pixPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
            no PIX (5% OFF)
          </span>
        </div>
        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={handleAddMainProduct}
          className="flex-1 max-w-[230px] h-11 rounded-md bg-stone-950 text-white dark:bg-brand-gold dark:text-stone-950 text-xs font-bold uppercase tracking-wider hover:bg-brand-gold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
        >
          <ShoppingBag className="h-4 w-4" />
          {product.stock <= 0 ? "Esgotado" : "Adicionar à sacola"}
        </button>
      </div>

      {/* Sacola Lateral + Checkout integrados */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={handleOpenCheckout}
        freeShippingMin={freeShippingMin}
        crossSellProducts={crossSellProducts}
        onQuickAdd={(p) => {
          const target = relatedProducts.find((r) => r.id === p.id);
          if (target) addProductToCart(target, 1);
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
        onSuccess={handleCheckoutSuccess}
        pixKey={siteSettings.pix_key}
      />
    </div>
  );
}
