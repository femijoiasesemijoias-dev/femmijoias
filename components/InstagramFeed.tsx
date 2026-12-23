"use client";

/**
 * InstagramFeed — Seção discreta e proporcional das últimas publicações do Instagram
 *
 * Busca os últimos 6 posts reais (fotos, carrosséis e Reels) via /api/instagram.
 * Layout compacto (6 mini-cards em 1 linha no desktop, 3x2 no mobile).
 * Sem fotos demo fictícias quando o token ainda não estiver configurado.
 */

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ExternalLink, Heart, Play, ShoppingBag } from "lucide-react";

function InstagramIcon({ size = 15, color = "white" }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

interface InstagramPost {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url: string;
  thumbnail_url?: string;
  caption?: string;
  permalink: string;
  timestamp: string;
}

interface InstagramFeedProps {
  instagramHandle: string; // ex: "@femmijoias.oficial"
}

export default function InstagramFeed({ instagramHandle }: InstagramFeedProps) {
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const cleanHandle = instagramHandle.replace("@", "");
  const profileUrl = `https://www.instagram.com/${cleanHandle}`;

  useEffect(() => {
    async function fetchPosts() {
      try {
        const res = await fetch("/api/instagram");
        if (res.ok) {
          const data = await res.json();
          setIsConfigured(data.configured ?? false);
          setPosts(data.posts ?? []);
        }
      } catch {
        // Falha silenciosa
      } finally {
        setIsLoading(false);
      }
    }

    fetchPosts();
  }, []);

  function truncateCaption(caption?: string, maxLen = 70) {
    if (!caption) return "";
    return caption.length > maxLen ? caption.slice(0, maxLen) + "…" : caption;
  }

  function formatDate(timestamp: string) {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffDays = Math.floor(
        (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 0) return "hoje";
      if (diffDays === 1) return "ontem";
      if (diffDays < 7) return `há ${diffDays}d`;
      if (diffDays < 30) return `há ${Math.floor(diffDays / 7)} sem`;
      return `há ${Math.floor(diffDays / 30)} m`;
    } catch {
      return "";
    }
  }

  return (
    <section
      id="instagram"
      className="py-12 bg-[#fbf8f3] dark:bg-stone-950 border-t border-stone-200/50 dark:border-stone-800/40"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header compacto */}
        <div className="mb-7 flex flex-col items-center text-center gap-2">
          <div className="flex items-center gap-2">
            <div
              style={{
                background:
                  "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
                borderRadius: "8px",
                padding: "5px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <InstagramIcon size={13} color="white" />
            </div>
            <span className="text-[11px] font-semibold tracking-widest uppercase text-brand-gold">
              Últimas do Instagram
            </span>
          </div>

          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-serif text-xl sm:text-2xl font-light text-stone-950 hover:text-brand-gold dark:text-white dark:hover:text-brand-gold transition-colors inline-flex items-center gap-1.5 group"
          >
            @{cleanHandle}
            <ExternalLink
              size={13}
              className="opacity-40 group-hover:opacity-100 transition-opacity"
            />
          </a>

          <p className="text-xs text-stone-500 max-w-sm">
            {isConfigured && posts.length > 0
              ? "Acompanhe nossas novidades e provadores reais direto do nosso perfil"
              : "Acompanhe provadores, novidades e bastidores no nosso perfil oficial"}
          </p>
        </div>

        {/* Grade proporcional e discreta: 6 cards em 1 linha no desktop (3x2 no mobile) */}
        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={`sk-${i}`}
                className="aspect-square rounded-lg bg-stone-200/70 dark:bg-stone-800 animate-pulse"
              />
            ))}
          </div>
        ) : isConfigured && posts.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {posts.slice(0, 6).map((post, i) => {
              const displayImage =
                post.media_type === "VIDEO"
                  ? post.thumbnail_url || post.media_url
                  : post.media_url;

              return (
                <motion.a
                  key={post.id}
                  href={post.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.04 }}
                  className="relative aspect-square overflow-hidden rounded-lg group shadow-xs border border-stone-200/60 dark:border-stone-800 block bg-stone-100"
                  onMouseEnter={() => setHoveredId(post.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <Image
                    src={displayImage}
                    alt={truncateCaption(post.caption, 50) || "Publicação FEMMI Joias"}
                    fill
                    sizes="(max-width: 640px) 33vw, 160px"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    unoptimized
                  />

                  {/* Badge discreto de Vídeo/Reel */}
                  {post.media_type === "VIDEO" && (
                    <span className="absolute top-1.5 right-1.5 z-10 h-5 w-5 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-xs">
                      <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                    </span>
                  )}

                  {/* Overlay no hover */}
                  <div
                    className={`absolute inset-0 transition-all duration-250 flex flex-col items-center justify-center gap-1 px-2 text-center ${
                      hoveredId === post.id
                        ? "bg-black/60 backdrop-blur-[1px]"
                        : "bg-transparent"
                    }`}
                  >
                    {hoveredId === post.id && (
                      <>
                        <Heart size={15} className="text-white fill-white" />
                        {post.caption && (
                          <p className="text-white text-[9px] leading-snug line-clamp-2">
                            {truncateCaption(post.caption)}
                          </p>
                        )}
                        <span className="text-[8px] text-stone-300">
                          {formatDate(post.timestamp)}
                        </span>
                      </>
                    )}
                  </div>
                </motion.a>
              );
            })}
          </div>
        ) : (
          /* Estado elegante sem imagens demo quando INSTAGRAM_ACCESS_TOKEN ainda não foi conectado */
          <div className="rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white/80 dark:bg-stone-900/40 px-6 py-7 text-center max-w-xl mx-auto">
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Veja os provadores reais, novidades e combinações diárias da FEMMI diretamente no nosso Instagram{" "}
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-stone-900 dark:text-white hover:text-brand-gold underline underline-offset-2"
              >
                @{cleanHandle}
              </a>
              .
            </p>
          </div>
        )}

        {/* Botões de ação compactos */}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link
            href="/compre-o-look"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-stone-950 text-white dark:bg-brand-gold text-[11px] font-semibold hover:bg-brand-gold transition-all shadow-xs"
          >
            <ShoppingBag size={12} />
            Ver Composições (Compre o Look)
          </Link>
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-stone-300 dark:border-stone-700 text-[11px] font-medium text-stone-700 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold transition-all group"
          >
            <div
              style={{
                background: "linear-gradient(45deg, #f09433, #dc2743, #bc1888)",
                borderRadius: "4px",
                padding: "2px",
                display: "flex",
              }}
            >
              <InstagramIcon size={11} color="white" />
            </div>
            Inspire-se no Instagram
            <ExternalLink
              size={10}
              className="opacity-50 group-hover:opacity-100 transition-opacity"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
