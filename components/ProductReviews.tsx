"use client";

import React, { useState, useEffect } from "react";
import { Star, CheckCircle2, Camera, Send, Loader2 } from "lucide-react";

interface ReviewItem {
  id: string;
  authorName: string;
  authorCity?: string | null;
  rating: number;
  comment: string;
  photoUrl?: string | null;
  isVerified: boolean;
  createdAt: string;
}

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

export default function ProductReviews({
  productId,
  productName,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState(5.0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [authorCity, setAuthorCity] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/reviews?productId=${encodeURIComponent(productId)}`
      );
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setAverageRating(data.averageRating ?? 5.0);
        setTotalCount(data.totalCount ?? 0);
      }
    } catch {
      // mantém estado atual
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      setFeedback({
        type: "error",
        text: "A foto deve ter no máximo 500KB.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result);
        setFeedback(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          authorName,
          authorCity,
          rating,
          comment,
          photoUrl: photoUrl || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Não foi possível enviar sua avaliação.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: "Obrigada! Sua avaliação foi publicada com sucesso.",
      });
      setAuthorName("");
      setAuthorCity("");
      setRating(5);
      setComment("");
      setPhotoUrl("");
      setShowForm(false);
      await fetchReviews();
    } catch {
      setFeedback({
        type: "error",
        text: "Erro de conexão ao enviar avaliação.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="avaliacoes"
      className="mt-16 pt-12 border-t border-stone-200 dark:border-stone-800"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-brand-gold">
            Elas Usam • Prova Social
          </span>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-light text-stone-950 dark:text-white">
            Avaliações de Clientes
          </h2>
          {totalCount > 0 ? (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex items-center gap-0.5 text-brand-gold">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(averageRating)
                        ? "fill-brand-gold text-brand-gold"
                        : "text-stone-300 dark:text-stone-700"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-bold text-stone-950 dark:text-white">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-xs text-stone-500">
                ({totalCount} {totalCount === 1 ? "avaliação" : "avaliações"})
              </span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-stone-500">
              Ainda não há avaliações específicas desta peça — seja a primeira pessoa a avaliar.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFeedback(null);
          }}
          className="inline-flex h-10 items-center justify-center rounded-md border border-stone-300 dark:border-stone-700 px-5 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:border-brand-gold hover:text-brand-gold transition-colors cursor-pointer"
        >
          {showForm ? "Fechar formulário" : "Avaliar esta peça"}
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-6 rounded-lg p-3.5 text-xs font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
              : "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Formulário de Nova Avaliação */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/60 p-6 space-y-4"
        >
          <h3 className="font-serif text-base font-semibold text-stone-950 dark:text-white">
            Conte sua experiência com {productName}
          </h3>

          {/* Seletor de estrelas */}
          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5">
              Sua nota
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5 cursor-pointer"
                  aria-label={`${star} estrelas`}
                >
                  <Star
                    className={`h-6 w-6 transition-colors ${
                      star <= rating
                        ? "fill-brand-gold text-brand-gold"
                        : "text-stone-300 dark:text-stone-700"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Seu nome *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Ana Paula"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                Cidade / Estado (opcional)
              </label>
              <input
                type="text"
                placeholder="Ex: Curitiba, PR"
                value={authorCity}
                onChange={(e) => setAuthorCity(e.target.value)}
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
              Seu comentário *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Fale sobre o brilho, acabamento, caimento ou embalagem..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 px-3 py-2 text-xs focus:border-brand-gold focus:outline-none dark:text-white"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-300 cursor-pointer hover:text-brand-gold">
              <Camera className="h-4 w-4 text-brand-gold" />
              <span>{photoUrl ? "Foto anexada (trocar)" : "Anexar foto usando a peça (opcional)"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-stone-950 px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-gold dark:bg-white dark:text-stone-950 dark:hover:bg-brand-gold dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Publicar Avaliação
            </button>
          </div>
        </form>
      )}

      {/* Lista de Avaliações */}
      {loading ? (
        <div className="py-8 text-center text-xs text-stone-400">
          Carregando avaliações...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-stone-200/70 dark:border-stone-800 bg-white dark:bg-stone-900/40 p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-brand-gold">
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
                  <span className="text-[11px] text-stone-400">
                    {new Date(rev.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                  &ldquo;{rev.comment}&rdquo;
                </p>

                {rev.photoUrl && (
                  <div className="mt-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={rev.photoUrl}
                      alt={`Foto enviada por ${rev.authorName}`}
                      className="h-24 w-24 rounded-lg object-cover border border-stone-200 dark:border-stone-700"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800/80 text-xs">
                <div>
                  <strong className="text-stone-900 dark:text-white">
                    {rev.authorName}
                  </strong>
                  {rev.authorCity && (
                    <span className="text-stone-400 ml-1.5">
                      • {rev.authorCity}
                    </span>
                  )}
                </div>
                {rev.isVerified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" />
                    Compra Verificada
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
