"use client";

import { useEffect, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { initPixel, pageview as fbPageView } from "@/analytics/pixel";
import { initGTM, sendGTMEvent } from "@/analytics/gtm";
import { trackStoreEvent } from "@/lib/analytics";

function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Inicializa os rastreadores no primeiro carregamento do app
    initPixel();
    initGTM();
  }, []);

  useEffect(() => {
    // Rastreia a navegação de páginas virtuais (Meta Pixel, GTM e Analytics First-Party)
    fbPageView();
    sendGTMEvent("pageview", {
      path: pathname,
      search: searchParams?.toString() || "",
    });
    trackStoreEvent({
      eventType: "PAGE_VIEW",
      path: pathname || "/",
    });
  }, [pathname, searchParams]);

  return null;
}

export default function Analytics() {
  return (
    <Suspense fallback={null}>
      <AnalyticsTracker />
    </Suspense>
  );
}
