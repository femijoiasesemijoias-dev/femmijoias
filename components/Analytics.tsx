"use client";

import { useEffect, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { initPixel, pageview as fbPageView } from "@/analytics/pixel";
import { initGTM, sendGTMEvent } from "@/analytics/gtm";

function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Inicializa os rastreadores no primeiro carregamento do app
    initPixel();
    initGTM();
  }, []);

  useEffect(() => {
    // Rastreia a navegação de páginas virtuais
    fbPageView();
    sendGTMEvent("pageview", {
      path: pathname,
      search: searchParams?.toString() || "",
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
