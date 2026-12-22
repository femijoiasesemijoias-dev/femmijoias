"use client";

import React, { useState, useEffect } from "react";
import { Star, CheckCircle2, Trash2, RefreshCw } from "lucide-react";

interface AdminReview {
  id: string;
  authorName: string;
  authorCity?: string | null;
  rating: number;
  comment: string;
  photoUrl?: string | null;
  isVerified: boolean;
  createdAt: string;
  product: { id: string; name: string; sku: string };
}

export default function AdminReviewsTab() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews");
      if (res.ok) {
        setReviews(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const toggleVerified = async (review: AdminReview) => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: review.id, isVerified: !review.isVerified }),
    });
    if (res.ok) {
      await loadReviews();
    }
  };

  const deleteReview = async (id: string) => {
    if (!confirm("Remover esta avaliação permanentemente?")) return;
    const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadReviews();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-brand-gold" />
          <h2 className="font-serif text-lg font-semibold text-stone-950 dark:text-white">
            Moderação de Avaliações ({reviews.length})
          </h2>
        </div>
        <button
          type="button"
          onClick={loadReviews}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-1.5 text-xs font-semibold hover:border-brand-gold cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Atualizar
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-stone-400">
          Carregando avaliações...
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 p-12 text-center text-xs text-stone-500">
          Nenhuma avaliação enviada por clientes ainda. Quando suas clientes avaliarem peças em /produto/[slug], você poderá aprovar o selo &ldquo;Compra Verificada&rdquo; ou moderar aqui.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                    {rev.product.name} ({rev.product.sku})
                  </span>
                  <div className="mt-1 flex items-center gap-0.5 text-brand-gold">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= rev.rating
                            ? "fill-brand-gold text-brand-gold"
                            : "text-stone-300 dark:text-stone-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[10px] text-stone-400">
                  {new Date(rev.createdAt).toLocaleDateString("pt-BR")}
                </span>
              </div>

              <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
                &ldquo;{rev.comment}&rdquo;
              </p>

              {rev.photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={rev.photoUrl}
                  alt={`Foto de ${rev.authorName}`}
                  className="h-20 w-20 rounded-lg object-cover border border-stone-200 dark:border-stone-700"
                />
              )}

              <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
                <div>
                  <strong className="text-stone-900 dark:text-white">
                    {rev.authorName}
                  </strong>
                  {rev.authorCity && (
                    <span className="text-stone-400 ml-1">• {rev.authorCity}</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleVerified(rev)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                      rev.isVerified
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                        : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300 hover:bg-emerald-50 hover:text-emerald-700"
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {rev.isVerified ? "Verificada" : "Marcar Verificada"}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteReview(rev.id)}
                    className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    title="Excluir avaliação"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
