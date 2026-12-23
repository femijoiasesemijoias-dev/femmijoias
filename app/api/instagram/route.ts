/**
 * /api/instagram — Busca os últimos 6 posts/Reels do Instagram via Meta Graph API
 *
 * Suporta automaticamente os dois formatos oficiais de token da Meta:
 *  1) Token "Instagram API with Instagram Login" (começa com IG...) -> graph.instagram.com/v22.0/me/media
 *  2) Token "Facebook Login / Meta Business" (começa com EAA...)    -> graph.facebook.com/v22.0/{ig_id}/media
 */

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface InstagramPost {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url: string;
  thumbnail_url?: string;
  caption?: string;
  permalink: string;
  timestamp: string;
}

const MEDIA_FIELDS = "id,media_type,media_url,thumbnail_url,caption,permalink,timestamp";

function filterAndNormalizePosts(rawList: any[]): InstagramPost[] {
  return (Array.isArray(rawList) ? rawList : [])
    .filter(
      (p) =>
        p?.media_type === "IMAGE" ||
        p?.media_type === "CAROUSEL_ALBUM" ||
        (p?.media_type === "VIDEO" && Boolean(p?.thumbnail_url))
    )
    .slice(0, 6);
}

export async function GET() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim().replace(/^["']|["']$/g, "");

  if (!token) {
    return NextResponse.json({ posts: [], configured: false }, { status: 200 });
  }

  try {
    // ── Caso 1: Token Facebook / Meta Business (começa com EAA...) ──────────
    if (token.startsWith("EAA")) {
      const accountsRes = await fetch(
        `https://graph.facebook.com/v22.0/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${encodeURIComponent(token)}`,
        { cache: "no-store" }
      );

      const accountsJson = await accountsRes.json().catch(() => ({}));
      if (!accountsRes.ok) {
        console.error("[Instagram API - EAA] Erro ao buscar páginas:", accountsJson);
        return NextResponse.json(
          {
            posts: [],
            configured: true,
            tokenType: "facebook_eaa",
            error: "meta_error",
            metaMessage: accountsJson?.error?.message || `HTTP ${accountsRes.status}`,
          },
          { status: 200 }
        );
      }

      const pages: any[] = accountsJson?.data || [];
      const igAccount = pages.find((p) => p?.instagram_business_account?.id)?.instagram_business_account;

      if (!igAccount?.id) {
        return NextResponse.json(
          {
            posts: [],
            configured: true,
            tokenType: "facebook_eaa",
            error: "no_ig_business_account",
            metaMessage:
              "Nenhuma conta Instagram Business vinculada encontrada nas páginas desse token Facebook.",
          },
          { status: 200 }
        );
      }

      const mediaRes = await fetch(
        `https://graph.facebook.com/v22.0/${igAccount.id}/media?fields=${MEDIA_FIELDS}&limit=12&access_token=${encodeURIComponent(token)}`,
        { next: { revalidate: 1800 } }
      );
      const mediaJson = await mediaRes.json().catch(() => ({}));

      if (!mediaRes.ok) {
        return NextResponse.json(
          {
            posts: [],
            configured: true,
            tokenType: "facebook_eaa",
            error: "meta_error",
            metaMessage: mediaJson?.error?.message || `HTTP ${mediaRes.status}`,
          },
          { status: 200 }
        );
      }

      const posts = filterAndNormalizePosts(mediaJson?.data || []);
      return NextResponse.json(
        { posts, configured: true, username: igAccount.username },
        {
          status: 200,
          headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
        }
      );
    }

    // ── Caso 2: Token Instagram API with Instagram Login (IGAA... / IG...) ──
    const url = `https://graph.instagram.com/v22.0/me/media?fields=${MEDIA_FIELDS}&limit=12&access_token=${encodeURIComponent(token)}`;
    const response = await fetch(url, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("[Instagram API - IG] Erro ao buscar posts:", data);
      return NextResponse.json(
        {
          posts: [],
          configured: true,
          tokenType: token.startsWith("IG") ? "instagram_ig" : "unknown",
          error: "meta_error",
          metaMessage: data?.error?.message || `HTTP ${response.status}`,
        },
        { status: 200 }
      );
    }

    const posts = filterAndNormalizePosts(data?.data || []);
    return NextResponse.json(
      { posts, configured: true },
      {
        status: 200,
        headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
      }
    );
  } catch (error: any) {
    console.error("[Instagram API] Exceção ao buscar posts:", error);
    return NextResponse.json(
      {
        posts: [],
        configured: true,
        error: "network_error",
        metaMessage: error?.message || "Erro de rede ao contatar Meta API.",
      },
      { status: 200 }
    );
  }
}
