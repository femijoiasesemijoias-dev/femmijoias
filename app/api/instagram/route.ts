/**
 * /api/instagram — Busca os últimos posts do Instagram via Graph API
 *
 * Usa Next.js cache (revalidate) para não bater na API a cada request.
 * Os posts são recarregados automaticamente a cada 1 hora.
 *
 * Pré-requisitos:
 *   1. Conta Instagram Business/Creator (gratuita)
 *   2. Página do Facebook conectada ao Instagram
 *   3. Token de acesso de longa duração (60 dias) gerado via Meta Developer
 *   4. INSTAGRAM_ACCESS_TOKEN no .env
 *
 * Instruções para gerar o token: veja /docs/instagram-setup.md
 */

import { NextResponse } from "next/server";

export const revalidate = 3600; // Cache de 1 hora — evita bater na API a cada visita

export interface InstagramPost {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url: string;
  thumbnail_url?: string; // Apenas para vídeos
  caption?: string;
  permalink: string;
  timestamp: string;
}

const INSTAGRAM_TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN;

export async function GET() {
  // Se não houver token configurado, retorna array vazio sem erro
  // (a seção do Instagram fica oculta no frontend)
  if (!INSTAGRAM_TOKEN) {
    return NextResponse.json(
      { posts: [], configured: false },
      { status: 200 }
    );
  }

  try {
    // Busca os últimos 12 posts (fotos, carrosséis e Reels) do perfil
    const fields = "id,media_type,media_url,thumbnail_url,caption,permalink,timestamp";
    const url = `https://graph.instagram.com/me/media?fields=${fields}&limit=12&access_token=${INSTAGRAM_TOKEN}`;

    const response = await fetch(url, {
      next: { revalidate: 3600 }, // Cache ISR do Next.js — 1 hora
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Instagram API] Erro ao buscar posts:", errorText);

      // Verifica se o token expirou
      if (response.status === 401 || errorText.includes("OAuthException")) {
        return NextResponse.json(
          {
            posts: [],
            configured: true,
            error: "token_expired",
            message: "Token do Instagram expirado. Renove em Meta Developers.",
          },
          { status: 200 } // 200 para não quebrar o frontend
        );
      }

      return NextResponse.json(
        { posts: [], configured: true, error: "api_error" },
        { status: 200 }
      );
    }

    const data = await response.json();
    const allPosts: InstagramPost[] = data.data ?? [];

    // Aceita fotos, carrosséis e Reels/vídeos que possuam thumbnail_url
    const posts = allPosts
      .filter(
        (p) =>
          p.media_type === "IMAGE" ||
          p.media_type === "CAROUSEL_ALBUM" ||
          (p.media_type === "VIDEO" && Boolean(p.thumbnail_url))
      )
      .slice(0, 6);

    return NextResponse.json({ posts, configured: true });
  } catch (error) {
    console.error("[Instagram API] Exceção ao buscar posts:", error);
    return NextResponse.json(
      { posts: [], configured: true, error: "network_error" },
      { status: 200 }
    );
  }
}
