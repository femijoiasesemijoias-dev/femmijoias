"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShoppingBag, ChevronLeft, ChevronRight, Sparkles, ShieldCheck, Heart, ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import ImageZoomMagnifier from "@/components/ImageZoomMagnifier";
import { getInstallmentInfo } from "@/lib/product-utils";

interface ProductImage {
  id: string;
  url: string;
}

interface Category {
  id: string;
  name: string;
}

interface QuickViewProduct {
  id: string;
  name: string;
  price: number;
  description: string;
  sku: string;
  stock: number;
  category: Category;
  images: ProductImage[];
}

interface QuickViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: QuickViewProduct | null;
  onAddToCart: (id: string, quantity: number) => void;
}

export default function QuickViewModal({
  isOpen,
  onClose,
  product,
  onAddToCart
}: QuickViewModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Reseta estados quando o produto muda
  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
    setIsLightboxOpen(false);
  }, [product]);

  if (!product) return null;

  const images = product.images && product.images.length > 0 
    ? product.images 
    : [{ id: "fallback", url: "/ring_gold.png" }];

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrevImage = () => {
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleAddClick = () => {
    onAddToCart(product.id, quantity);
    onClose();
  };

  return (
    <>
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-x-4 top-10 md:top-20 z-50 mx-auto max-w-[1400px] rounded-2xl border border-stone-250 bg-stone-50 p-6 shadow-2xl dark:border-stone-850 dark:bg-stone-900 overflow-hidden max-h-[90vh] md:max-h-[80vh] flex flex-col md:flex-row gap-6 md:gap-8"
          >
            {/* Botão Fechar */}
            <button
              onClick={onClose}
              className="absolute right-4 top-4 z-10 rounded-full p-2 bg-stone-100 hover:bg-stone-200 dark:bg-stone-950 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Coluna Esquerda: Galeria de Fotos */}
            <div className="flex flex-col flex-1 min-w-0">
              {/* Foto Principal com Lupa HD no Hover */}
              <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-stone-100 border border-stone-200/50 dark:bg-stone-950/20 dark:border-stone-850 flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeImageIndex}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="relative w-full h-full"
                  >
                    <ImageZoomMagnifier
                      src={images[activeImageIndex].url}
                      alt={product.name}
                      zoomScale={2.4}
                      onClick={() => setIsLightboxOpen(true)}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Setas de navegação (se houver mais de uma foto) */}
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevImage();
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/85 dark:bg-stone-900/85 backdrop-blur-sm text-stone-700 dark:text-stone-300 shadow hover:bg-white transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextImage();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/85 dark:bg-stone-900/85 backdrop-blur-sm text-stone-700 dark:text-stone-300 shadow hover:bg-white transition-colors cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Miniaturas (Thumbnails) */}
              {images.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative h-16 w-16 flex-shrink-0 rounded-lg overflow-hidden border-2 bg-stone-100 transition-all ${
                        activeImageIndex === idx 
                          ? "border-brand-gold ring-1 ring-brand-gold/30" 
                          : "border-transparent hover:border-stone-300 dark:hover:border-stone-700"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt="Miniatura"
                        fill
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Coluna Direita: Informações e Compra */}
            <div className="flex-1 flex flex-col justify-between overflow-y-auto max-h-[40vh] md:max-h-none pr-1">
              <div className="space-y-4">
                {/* Categoria */}
                <span className="text-[10px] font-bold text-brand-gold uppercase tracking-widest block">
                  {product.category?.name || "Semijoias Finas"}
                </span>

                {/* Nome */}
                <h2 className="font-serif text-2xl font-semibold leading-tight text-stone-950 dark:text-white tracking-wide">
                  {product.name}
                </h2>

                {/* SKU e Estoque */}
                <div className="flex items-center gap-3 text-[10px] text-stone-400">
                  <span>SKU: <strong className="font-mono text-stone-500">{product.sku}</strong></span>
                  <span>•</span>
                  <span className={`font-semibold ${product.stock > 0 ? "text-emerald-500" : "text-red-500"}`}>
                    {product.stock > 0 ? `Estoque: ${product.stock} un` : "Esgotado"}
                  </span>
                </div>

                {/* Preço (PIX + Parcelamento) */}
                <div className="border-y border-stone-200/50 py-3 dark:border-stone-850/60">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl font-bold text-stone-950 dark:text-white">
                      R$ {(product.price * 0.95).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      no PIX (5% OFF)
                    </span>
                  </div>
                  <span className="text-xs text-stone-500 block mt-1">
                    ou R$ {product.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} — {getInstallmentInfo(product.price).label}
                  </span>
                </div>

                {/* Descrição */}
                <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400 whitespace-pre-line">
                  {product.description}
                </p>

                {/* Selo Garantia */}
                <div className="flex items-center gap-2 rounded-lg bg-stone-100 p-3 text-[11px] text-stone-500 dark:bg-stone-950/20 dark:text-stone-400 border border-stone-250/20">
                  <ShieldCheck className="h-4.5 w-4.5 text-brand-gold flex-shrink-0" />
                  <span>Peça hipoalergênica com 1 ano de garantia no banho de alta durabilidade.</span>
                </div>
              </div>

              {/* Controles de Compra */}
              <div className="mt-6 pt-4 border-t border-stone-200 dark:border-stone-800 space-y-4">
                {product.stock > 0 ? (
                  <div className="flex gap-4">
                    {/* Seletor de Quantidade */}
                    <div className="flex items-center border border-stone-300 dark:border-stone-700 rounded-lg">
                      <button
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        className="px-3 py-2 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                      >
                        -
                      </button>
                      <span className="px-3 text-sm font-semibold text-stone-800 dark:text-white">
                        {quantity}
                      </span>
                      <button
                        onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                        disabled={quantity >= product.stock}
                        className="px-3 py-2 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>

                    {/* Botão de Compra */}
                    <button
                      onClick={handleAddClick}
                      className="flex-1 inline-flex h-11 items-center justify-center rounded-lg bg-stone-950 text-xs font-bold tracking-wider text-white transition-all hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white gap-2"
                    >
                      <ShoppingBag className="h-4 w-4" /> ADICIONAR À SACOLA
                    </button>
                  </div>
                ) : (
                  <button
                    disabled
                    className="w-full inline-flex h-11 items-center justify-center rounded-lg bg-stone-250 text-xs font-bold text-stone-400 cursor-not-allowed dark:bg-stone-900 dark:text-stone-600"
                  >
                    PRODUTO INDISPONÍVEL
                  </button>
                )}

                <Link
                  href={`/produto/${encodeURIComponent(product.sku || product.id)}`}
                  onClick={onClose}
                  className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors"
                >
                  Ver página completa, guia de medidas e 5% OFF no PIX
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
      
    {/* Lightbox Overlay (Full Screen Viewer) */}
    <AnimatePresence>
      {isOpen && isLightboxOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 md:p-12"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Botão Fechar Lightbox */}
          <button
            onClick={() => setIsLightboxOpen(false)}
            className="absolute right-4 top-4 md:right-8 md:top-8 z-[110] rounded-full p-3 bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
          
          {/* Container Imagem Lightbox */}
          <div className="relative w-full h-full max-w-6xl max-h-[85vh] select-none" onClick={(e) => e.stopPropagation()}>
            <Image
              src={images[activeImageIndex].url}
              alt={product?.name || "Foto Ampliada"}
              fill
              className="object-contain"
            />
            {/* Controles Lightbox (se houver mais imagens) */}
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrevImage();
                  }}
                  className="absolute -left-4 md:-left-12 top-1/2 -translate-y-1/2 p-2 md:p-4 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-10 w-10 md:h-16 md:w-16" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNextImage();
                  }}
                  className="absolute -right-4 md:-right-12 top-1/2 -translate-y-1/2 p-2 md:p-4 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-10 w-10 md:h-16 md:w-16" />
                </button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
