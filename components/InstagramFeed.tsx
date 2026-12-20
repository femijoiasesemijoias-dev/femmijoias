"use client";

/**
 * InstagramFeed — Seção de feed do Instagram integrada com a Graph API
 *
 * Busca posts reais do perfil @femmijoias via /api/instagram.
 * Se o token não estiver configurado, renderiza graciosamente com imagens placeholder.
 * Se o token estiver configurado, exibe os últimos 8 posts reais com efeito hover elegante.
 */

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ExternalLink, Heart, ShoppingBag } from "lucide-react";

// SVG inline do ícone Instagram (lucide-react não tem esse ícone)
function InstagramIcon({ size = 16, color = "white" }: { size?: number; color?: string }) {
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
  instagramHandle: string; // ex: "@femmijoias"
}

// Posts placeholder exibidos enquanto carrega ou quando não configurado
const PLACEHOLDER_POSTS = [
  { id: "p1", img: "/hero_jewelry.png",      label: "Estilo & Brilho" },
  { id: "p2", img: "/ring_gold.png",          label: "Detalhes Únicos" },
  { id: "p3", img: "/necklace_emerald.png",   label: "Gemas Selecionadas" },
  { id: "p4", img: "/bracelet_minimal.png",   label: "Combinações Delicadas" },
  { id: "p5", img: "/earrings_pearl.png",     label: "Pérolas Barrocas" },
  { id: "p6", img: "/hero_jewelry.png",       label: "Joias Autorais" },
];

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
        const res = await fetch("/api/instagram", { cache: "force-cache" });
        if (res.ok) {
          const data = await res.json();
          setIsConfigured(data.configured ?? false);
          setPosts(data.posts ?? []);
        }
      } catch {
        // Falha silenciosa — usa placeholder
      } finally {
        setIsLoading(false);
      }
    }

    fetchPosts();
  }, []);

  // Calcula a legenda truncada para o tooltip de hover
  function truncateCaption(caption?: string, maxLen = 90) {
    if (!caption) return "";
    return caption.length > maxLen ? caption.slice(0, maxLen) + "…" : caption;
  }

  // Formata a data do post (ex: "há 3 dias")
  function formatDate(timestamp: string) {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffDays = Math.floor(
        (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 0) return "hoje";
      if (diffDays === 1) return "ontem";
      if (diffDays < 7) return `há ${diffDays} dias`;
      if (diffDays < 30) return `há ${Math.floor(diffDays / 7)} semana(s)`;
      return `há ${Math.floor(diffDays / 30)} mês(es)`;
    } catch {
      return "";
    }
  }

  return (
    <section
      id="instagram"
      className="py-16 bg-stone-50 dark:bg-stone-950 border-t border-stone-200/40 dark:border-stone-800/40"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">

        {/* Header da seção */}
        <div className="mb-10 flex flex-col items-center text-center gap-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-2"
          >
            {/* Ícone Instagram com gradiente */}
            <div
              style={{
                background:
                  "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
                borderRadius: "10px",
                padding: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <InstagramIcon size={16} color="white" />
            </div>
            <span className="text-xs font-semibold tracking-widest uppercase text-brand-gold">
              Siga-nos no Instagram
            </span>
          </motion.div>

          <motion.a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-serif text-2xl font-light text-stone-950 hover:text-brand-gold dark:text-white dark:hover:text-brand-gold transition-colors flex items-center gap-2 group"
          >
            @{cleanHandle}
            <ExternalLink
              size={14}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            />
          </motion.a>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-xs text-stone-500 max-w-sm"
          >
            {isConfigured
              ? "Nossos últimos momentos de brilho — diretamente do nosso perfil"
              : "Compartilhe seu brilho marcando o nosso perfil oficial"}
          </motion.p>
        </div>

        {/* Grade de posts */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {isLoading
            ? // Skeleton loading
              Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={`sk-${i}`}
                  className="aspect-square rounded-lg bg-stone-200 dark:bg-stone-800 animate-pulse"
                />
              ))
            : isConfigured && posts.length > 0
            ? // Posts reais do Instagram
              posts.slice(0, 8).map((post, i) => (
                <motion.a
                  key={post.id}
                  href={post.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                  className="relative aspect-square overflow-hidden rounded-lg group shadow-sm block"
                  onMouseEnter={() => setHoveredId(post.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  {/* Imagem do post */}
                  <Image
                    src={post.media_url}
                    alt={truncateCaption(post.caption, 60) || "Post FEMMI Joias"}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-110"
                    unoptimized // Necessário para URLs externas do Instagram (CDN deles)
                  />

                  {/* Overlay no hover */}
                  <div
                    className={`absolute inset-0 transition-all duration-300 flex flex-col items-center justify-center gap-2 px-3 text-center ${
                      hoveredId === post.id
                        ? "bg-black/60 backdrop-blur-[2px]"
                        : "bg-transparent"
                    }`}
                  >
                    {hoveredId === post.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <Heart size={20} className="text-white fill-white" />
                        {post.caption && (
                          <p className="text-white text-[10px] leading-snug line-clamp-3">
                            {truncateCaption(post.caption)}
                          </p>
                        )}
                        <span className="text-[9px] text-stone-300 mt-1">
                          {formatDate(post.timestamp)}
                        </span>
                      </motion.div>
                    )}
                  </div>

                  {/* Badge de carrossel */}
                  {post.media_type === "CAROUSEL_ALBUM" && (
                    <div className="absolute top-2 right-2 bg-black/50 rounded-full p-1">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="white"
                      >
                        <path d="M2 6a2 2 0 012-2h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                        <path
                          d="M6 3v3M18 3v3"
                          stroke="white"
                          strokeWidth="2"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </svg>
                    </div>
                  )}
                </motion.a>
              ))
            : // Placeholder (token não configurado ou sem posts)
              PLACEHOLDER_POSTS.map((item, i) => (
                <motion.a
                  key={item.id}
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.07 }}
                  className="relative aspect-square overflow-hidden rounded-lg group shadow-sm block"
                >
                  <Image
                    src={item.img}
                    alt={item.label}
                    fill
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-xs font-medium">
                      {item.label}
                    </span>
                  </div>
                </motion.a>
              ))}
        </div>

        {/* Botões de ação */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="mt-8 flex flex-wrap justify-center gap-3"
        >
          <Link
            href="/instagram"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-stone-950 text-white dark:bg-brand-gold text-xs font-semibold hover:bg-brand-gold dark:hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            <ShoppingBag size={13} />
            Compre os Looks do Instagram
          </Link>
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:border-brand-gold hover:text-brand-gold dark:hover:border-brand-gold dark:hover:text-brand-gold transition-all duration-200 hover:shadow-sm group"
          >
            <div
              style={{
                background:
                  "linear-gradient(45deg, #f09433, #dc2743, #bc1888)",
                borderRadius: "5px",
                padding: "2px",
                display: "flex",
              }}
            >
              <InstagramIcon size={12} color="white" />
            </div>
            Ver todos os posts
            <ExternalLink
              size={11}
              className="opacity-50 group-hover:opacity-100 transition-opacity"
            />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
