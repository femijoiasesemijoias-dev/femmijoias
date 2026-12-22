import { NextResponse } from "next/server";

const BUCKET_NAME = "femmi-media";
const ALLOWED_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);
const MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

function getSupabaseProjectUrl(): string | null {
  if (process.env.SUPABASE_URL) {
    return process.env.SUPABASE_URL.replace(/\/+$/, "");
  }
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  }
  const dbUrl = process.env.DATABASE_URL || "";
  const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
  if (match?.[1]) {
    return `https://${match[1]}.supabase.co`;
  }
  return null;
}

/**
 * Gera URL assinada do Supabase Storage para upload direto do navegador (sem limite de 4.5MB da Vercel).
 */
export async function POST(req: Request) {
  try {
    const supabaseUrl = getSupabaseProjectUrl();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        {
          error:
            "Upload direto ainda não ativado: verifique se SUPABASE_SERVICE_ROLE_KEY está salva na Vercel e se você fez Redeploy.",
          missingStorageConfig: true,
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const filename = typeof body?.filename === "string" ? body.filename : "video.mp4";
    const contentType =
      typeof body?.contentType === "string" && body.contentType.trim()
        ? body.contentType.trim()
        : "video/mp4";
    const size = Number(body?.size || 0);
    const folder = body?.folder === "banners" ? "banners" : "products";

    const ext = filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    const isVideoMime = contentType.startsWith("video/");
    if (!isVideoMime && !ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: "Formato não suportado. Envie vídeo em MP4, WebM ou MOV." },
        { status: 400 }
      );
    }

    if (size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "O vídeo excede o limite de 50 MB. Comprima ou envie um trecho mais curto (5 a 20s)." },
        { status: 400 }
      );
    }

    const jsonHeaders = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    };

    // Garante que o bucket público exista no Supabase Storage
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        id: BUCKET_NAME,
        name: BUCKET_NAME,
        public: true,
        file_size_limit: MAX_SIZE_BYTES,
      }),
    }).catch(() => {
      // Bucket já existe — ignora
    });

    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : "mp4";
    const safePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    // IMPORTANTE: Supabase Storage (Fastify) exige body JSON válido quando Content-Type é application/json
    const signRes = await fetch(
      `${supabaseUrl}/storage/v1/object/upload/sign/${BUCKET_NAME}/${safePath}`,
      {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({}),
      }
    );

    if (!signRes.ok) {
      const errText = await signRes.text();
      console.error("[upload-video] Erro ao assinar upload Supabase:", signRes.status, errText);
      return NextResponse.json(
        {
          error: `Supabase Storage recusou o upload (${signRes.status}). Verifique se SUPABASE_SERVICE_ROLE_KEY é a chave service_role correta.`,
          details: errText.slice(0, 200),
        },
        { status: 502 }
      );
    }

    const signData = await signRes.json();
    const signedPath = signData?.url || signData?.signedURL;
    if (!signedPath) {
      return NextResponse.json(
        { error: "Resposta inesperada do Supabase Storage ao gerar URL de upload." },
        { status: 502 }
      );
    }

    const uploadUrl = signedPath.startsWith("http")
      ? signedPath
      : `${supabaseUrl}/storage/v1${signedPath.startsWith("/") ? "" : "/"}${signedPath}`;

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/${safePath}`;

    return NextResponse.json({
      uploadUrl,
      publicUrl,
      path: safePath,
    });
  } catch (error) {
    console.error("[POST /api/admin/upload-video] Erro:", error);
    return NextResponse.json(
      { error: "Erro interno ao preparar upload do vídeo." },
      { status: 500 }
    );
  }
}
