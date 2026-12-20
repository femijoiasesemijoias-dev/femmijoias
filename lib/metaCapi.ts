/**
 * lib/metaCapi.ts — Meta Conversions API (CAPI) Server-Side
 *
 * Dispara eventos de conversão para o Facebook/Instagram diretamente do servidor,
 * eliminando a dependência do pixel client-side (bloqueado por ad blockers).
 *
 * Os dados pessoais são hasheados com SHA-256 antes do envio (obrigatório pela Meta).
 *
 * Documentação: https://developers.facebook.com/docs/marketing-api/conversions-api
 */

import { createHash } from "crypto";

const PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID!;
const CAPI_TOKEN = process.env.META_CAPI_ACCESS_TOKEN!;
const CAPI_URL = `https://graph.facebook.com/v19.0/${PIXEL_ID}/events`;

// ─── Utilitários ─────────────────────────────────────────────────────────────

/** Normaliza e aplica SHA-256 conforme exigido pela Meta */
function hashData(value: string): string {
  return createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");
}

/** Extrai o IP real do request (compatível com Vercel/proxies) */
function getClientIp(req?: Request): string | undefined {
  if (!req) return undefined;
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    undefined
  );
}

// ─── Tipos ───────────────────────────────────────────────────────────────────

export interface CapiEventData {
  eventName: "InitiateCheckout" | "Purchase" | "AddToCart" | "ViewContent" | "Lead";
  eventId?: string;       // Deduplicação com pixel client-side
  orderId?: string;
  value?: number;
  currency?: string;
  email?: string;
  phone?: string;
  clientIp?: string;
  clientUserAgent?: string;
  fbp?: string;           // Cookie _fbp do navegador (se disponível)
  fbc?: string;           // Cookie _fbc do navegador (se disponível)
}

// ─── Função Principal ─────────────────────────────────────────────────────────

/**
 * Envia um evento server-side para a Meta Conversions API.
 * Retorna false silenciosamente em caso de erro para não bloquear o checkout.
 */
export async function sendCapiEvent(data: CapiEventData, req?: Request): Promise<boolean> {
  if (!PIXEL_ID || !CAPI_TOKEN) {
    console.warn("[CAPI] Variáveis META_CAPI_ACCESS_TOKEN ou PIXEL_ID não configuradas.");
    return false;
  }

  try {
    const userData: Record<string, string> = {};

    if (data.email) userData.em = hashData(data.email);
    if (data.phone) userData.ph = hashData(data.phone.replace(/\D/g, ""));

    const clientIp = data.clientIp ?? getClientIp(req);
    if (clientIp) userData.client_ip_address = clientIp;
    if (data.clientUserAgent) userData.client_user_agent = data.clientUserAgent;
    if (data.fbp) userData.fbp = data.fbp;
    if (data.fbc) userData.fbc = data.fbc;

    const customData: Record<string, any> = {
      currency: data.currency ?? "BRL",
    };

    if (data.value !== undefined) customData.value = data.value;
    if (data.orderId) customData.order_id = data.orderId;

    const event = {
      event_name: data.eventName,
      event_time: Math.floor(Date.now() / 1000),
      event_id: data.eventId ?? `${data.eventName}-${Date.now()}`,
      action_source: "website",
      user_data: userData,
      custom_data: customData,
    };

    const body: Record<string, any> = { data: [event] };

    // Modo de teste — ativa apenas com TEST_EVENT_CODE no .env
    if (process.env.META_TEST_EVENT_CODE) {
      body.test_event_code = process.env.META_TEST_EVENT_CODE;
    }

    const response = await fetch(`${CAPI_URL}?access_token=${CAPI_TOKEN}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[CAPI] Erro ao enviar evento ${data.eventName}:`, errText);
      return false;
    }

    console.log(`[CAPI] Evento '${data.eventName}' enviado com sucesso (orderId: ${data.orderId ?? "N/A"})`);
    return true;
  } catch (err) {
    // Nunca quebra o fluxo principal de checkout
    console.error("[CAPI] Exceção ao enviar evento:", err);
    return false;
  }
}
