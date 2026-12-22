export type StoreEventType =
  | "PAGE_VIEW"
  | "PRODUCT_VIEW"
  | "ADD_TO_CART"
  | "CHECKOUT_START"
  | "PURCHASE";

interface TrackPayload {
  eventType: StoreEventType;
  path?: string;
  productId?: string;
  productName?: string;
  value?: number;
}

function getAnonymousSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let sid = sessionStorage.getItem("femmi_sid");
    if (!sid) {
      sid =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem("femmi_sid", sid);
    }
    return sid;
  } catch {
    return "";
  }
}

function getSavedUtm(): { utmSource?: string; utmCampaign?: string } {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const urlSource = params.get("utm_source");
    const urlCampaign = params.get("utm_campaign");
    if (urlSource || urlCampaign) {
      return {
        utmSource: urlSource || undefined,
        utmCampaign: urlCampaign || undefined,
      };
    }

    const saved = localStorage.getItem("femmi_utm");
    if (saved) return JSON.parse(saved);
  } catch {}
  return {};
}

export function trackStoreEvent(payload: TrackPayload): void {
  if (typeof window === "undefined") return;
  const currentPath = payload.path || window.location.pathname;

  // Não rastreia tráfego interno do painel administrativo
  if (currentPath.startsWith("/admin") || currentPath.startsWith("/login")) {
    return;
  }

  const utm = getSavedUtm();
  const body = JSON.stringify({
    ...payload,
    path: currentPath,
    sessionId: getAnonymousSessionId(),
    utmSource:
      utm.utmSource ||
      (currentPath === "/instagram" ? "instagram_bio" : undefined),
    utmCampaign: utm.utmCampaign,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
      return;
    }
  } catch {}

  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}
