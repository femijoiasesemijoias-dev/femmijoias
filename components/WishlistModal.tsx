"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Heart, ShoppingCart, Trash2 } from "lucide-react";
import Image from "next/image";

interface WishlistItem {
  id: string;
  name: string;
  price: number;
  image: string;
  description: string;
}

interface WishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: WishlistItem[];
  onRemove: (id: string) => void;
  onAddToCart: (id: string) => void;
}

export default function WishlistModal({
  isOpen,
  onClose,
  items,
  onRemove,
  onAddToCart
}: WishlistModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay background */}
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
            className="fixed inset-x-4 top-20 z-50 mx-auto max-w-lg rounded-xl border border-stone-200 bg-stone-50 p-6 shadow-2xl dark:border-stone-850 dark:bg-stone-900 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-red-500 fill-red-500" />
                <span className="font-serif text-lg font-semibold tracking-wide text-stone-950 dark:text-white">
                  Seus Favoritos ({items.length})
                </span>
              </div>
              <button 
                onClick={onClose}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* List */}
            <div className="mt-4 max-h-[350px] overflow-y-auto space-y-4 pr-1">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-stone-400 dark:text-stone-500 py-16">
                  <Heart className="h-10 w-10 stroke-[1.2] mb-2" />
                  <p className="text-xs">Você não possui semijoias favoritadas no momento.</p>
                </div>
              ) : (
                items.map((item) => (
                  <div 
                    key={item.id}
                    className="flex gap-4 rounded-lg bg-white p-3 border border-stone-250/30 dark:bg-stone-950/20 dark:border-stone-850 items-center justify-between"
                  >
                    <div className="flex gap-3 items-center min-w-0">
                      <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded bg-stone-100">
                        <Image 
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-stone-900 dark:text-white truncate">{item.name}</h4>
                        <span className="text-xs font-bold text-brand-gold mt-0.5 block">
                          R$ {item.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          onAddToCart(item.id);
                          onRemove(item.id); // Remove dos favoritos ao mover pro carrinho
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-stone-950 text-white hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white transition-colors"
                        title="Adicionar ao carrinho"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => onRemove(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-stone-400 hover:text-red-500 dark:border-stone-800 transition-colors"
                        title="Remover dos favoritos"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Close action */}
            <div className="mt-6 flex justify-end border-t border-stone-200 pt-4 dark:border-stone-800">
              <button
                onClick={onClose}
                className="bg-stone-950 text-white text-xs px-5 py-2.5 rounded font-bold hover:bg-brand-gold dark:bg-stone-200 dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white"
              >
                Voltar às compras
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
