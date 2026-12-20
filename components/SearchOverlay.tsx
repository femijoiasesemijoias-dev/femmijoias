"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Sparkles } from "lucide-react";
import Image from "next/image";

interface SearchProduct {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
}

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  products: SearchProduct[];
  onSelectProduct: (id: string) => void;
}

export default function SearchOverlay({
  isOpen,
  onClose,
  products,
  onSelectProduct
}: SearchOverlayProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<SearchProduct[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setSearchTerm("");
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }

    const query = searchTerm.toLowerCase();
    const filtered = products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );
    setResults(filtered);
  }, [searchTerm, products]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-stone-50/98 p-6 dark:bg-stone-950/98 backdrop-blur-md"
        >
          {/* Header Close button */}
          <div className="flex justify-end max-w-5xl mx-auto w-full mb-10">
            <button 
              onClick={onClose}
              className="rounded-full p-2 bg-stone-200/50 hover:bg-stone-200 dark:bg-stone-900 dark:hover:bg-stone-850 text-stone-600 dark:text-stone-300 dark:hover:text-white transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Search Input Box */}
          <div className="flex-1 max-w-3xl mx-auto w-full flex flex-col">
            <div className="relative border-b border-stone-300 dark:border-stone-800 pb-3 flex items-center">
              <Search className="absolute left-2 h-7 w-7 text-stone-400" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Busque por anel, colar, brinco, esmeralda..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-transparent pl-12 pr-4 py-2 font-serif text-2xl md:text-3xl text-stone-900 dark:text-white placeholder-stone-400 focus:outline-none"
              />
            </div>

            {/* Results Grid */}
            <div className="flex-1 overflow-y-auto mt-8 space-y-4 pb-20">
              {searchTerm && results.length === 0 ? (
                <div className="text-center text-stone-500 py-16">
                  <p className="text-sm">Nenhum produto correspondente a "{searchTerm}" foi encontrado.</p>
                  <span className="text-xs text-stone-400 block mt-2">Dica: Tente buscar por categorias como "Colares" ou "Anéis".</span>
                </div>
              ) : searchTerm ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {results.map((product) => (
                    <div 
                      key={product.id}
                      onClick={() => {
                        onSelectProduct(product.id);
                        onClose();
                      }}
                      className="flex gap-4 rounded-lg bg-white p-3 border border-stone-200/50 dark:bg-stone-900/40 dark:border-stone-850 hover:border-brand-gold cursor-pointer transition-all hover:shadow-md"
                    >
                      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded bg-stone-100">
                        <Image 
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-col justify-center">
                        <span className="text-[10px] font-semibold text-brand-gold uppercase tracking-wider">{product.category}</span>
                        <h4 className="text-sm font-semibold text-stone-900 dark:text-white mt-0.5">{product.name}</h4>
                        <span className="text-xs font-bold text-stone-950 dark:text-white mt-1">
                          R$ {product.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Recommendations pre-search
                <div className="mt-8">
                  <span className="text-xs font-semibold tracking-widest text-brand-gold uppercase flex items-center gap-1.5 mb-4">
                    <Sparkles className="h-4 w-4" /> Categorias Populares
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {["Anéis", "Colares", "Brincos", "Pulseiras"].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSearchTerm(cat)}
                        className="px-4 py-2 bg-stone-200/50 hover:bg-stone-200 dark:bg-stone-900 dark:hover:bg-stone-850 text-xs font-medium text-stone-800 dark:text-stone-200 rounded-full transition-colors"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
