/**
 * lib/shipping.ts — Motor de Multi-cotação de Frete (SuperFrete + Melhor Envio)
 *
 * Executa cotações em paralelo (Promise.allSettled) nas duas transportadoras/hubs,
 * aplica dimensões mínimas dos Correios (ideal para semijoias, incluindo Mini Envios),
 * ordena do menor preço para o maior e mantém resiliência caso um dos hubs oscile.
 */

const APP_USER_AGENT = "FEMMI Joias/1.0 (contato@femmijoias.com.br)";

export interface ShippingProduct {
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
  quantity: number;
}

export interface ShippingOption {
  id: string;
  name: string;
  provider: "superfrete" | "melhor_envio" | "fallback";
  providerLabel: string;
  price: number;
  deliveryDays: number;
  deliveryTime: string;
  carrierId: number;
  serviceId: number;
  isCheapest?: boolean;
}

export interface ShippingLabel {
  trackingCode: string;
  labelUrl: string;
}

function getStoreZipcode(): string {
  // Padrão Brasília/DF caso STORE_ZIPCODE ainda não tenha sido configurado
  return (process.env.STORE_ZIPCODE ?? "70040010").replace(/\D/g, "");
}

function buildPackageDimensions(products: ShippingProduct[]) {
  const totalWeightKg = products.reduce(
    (sum, p) => sum + (p.weightGrams / 1000) * p.quantity,
    0
  );
  // Dimensões mínimas exigidas pelos Correios (PAC / SEDEX / Mini Envios)
  const height = Math.max(1, ...products.map((p) => p.heightCm || 3));
  const width = Math.max(10, ...products.map((p) => p.widthCm || 12));
  const length = Math.max(15, ...products.map((p) => p.lengthCm || 16));
  const weight = Number(Math.max(totalWeightKg, 0.05).toFixed(3));

  return { height, width, length, weight };
}

/**
 * Cotação em tempo real via API oficial da SuperFrete (PAC, SEDEX e Mini Envios).
 */
export async function calculateSuperFrete(
  destinationZipcode: string,
  products: ShippingProduct[]
): Promise<ShippingOption[]> {
  const token = (process.env.SUPERFRETE_TOKEN || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^Bearer\s+/i, "");
  if (!token) return [];

  const baseUrl =
    process.env.SUPERFRETE_SANDBOX === "true"
      ? "https://sandbox.superfrete.com/api/v0"
      : "https://api.superfrete.com/api/v0";

  const cleanZip = destinationZipcode.replace(/\D/g, "");
  const pkg = buildPackageDimensions(products);

  const payload = {
    from: { postal_code: getStoreZipcode() },
    to: { postal_code: cleanZip },
    services: "1,2,17", // 1 = PAC, 2 = SEDEX, 17 = Mini Envios
    options: {
      own_hand: false,
      receipt: false,
      insurance_value: 0,
      use_insurance_value: false,
    },
    package: pkg,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(`${baseUrl}/calculator`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": APP_USER_AGENT,
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const err = await response.text().catch(() => "");
      throw new Error(`SuperFrete HTTP ${response.status}: ${err.slice(0, 200)}`);
    }

    const data = await response.json();
    const list = Array.isArray(data) ? data : [];

    return list
      .filter((s: any) => !s.error && Number(s.price) > 0)
      .map((s: any) => {
        const days = Number(s.delivery_time ?? s.delivery_range?.max ?? 5);
        return {
          id: `sf_${s.id ?? s.name}`,
          name: `${s.name} (${s.company?.name ?? "Correios"})`,
          provider: "superfrete" as const,
          providerLabel: "SuperFrete",
          price: Number(Number(s.price).toFixed(2)),
          deliveryDays: days,
          deliveryTime: `${days} dia${days !== 1 ? "s" : ""} úte${days !== 1 ? "is" : "l"}`,
          carrierId: Number(s.company?.id ?? 0),
          serviceId: Number(s.id ?? 0),
        };
      });
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Cotação em tempo real via API oficial do Melhor Envio (PAC, SEDEX e Mini Envios).
 */
export async function calculateShipping(
  destinationZipcode: string,
  products: ShippingProduct[]
): Promise<ShippingOption[]> {
  const token = (process.env.MELHOR_ENVIO_TOKEN || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^Bearer\s+/i, "");
  if (!token) return [];

  const baseUrl =
    process.env.MELHOR_ENVIO_SANDBOX === "true"
      ? "https://sandbox.melhorenvio.com.br/api/v2"
      : "https://melhorenvio.com.br/api/v2";

  const cleanZip = destinationZipcode.replace(/\D/g, "");
  const pkg = buildPackageDimensions(products);

  const payload = {
    from: { postal_code: getStoreZipcode() },
    to: { postal_code: cleanZip },
    package: {
      height: Math.max(2, Math.round(pkg.height)),
      width: Math.max(11, Math.round(pkg.width)),
      length: Math.max(16, Math.round(pkg.length)),
      weight: Math.max(0.1, Number(pkg.weight)),
    },
    options: {
      insurance_value: 50,
      receipt: false,
      own_hand: false,
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(`${baseUrl}/me/shipment/calculate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": APP_USER_AGENT,
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const err = await response.text().catch(() => "");
      throw new Error(`Melhor Envio HTTP ${response.status}: ${err.slice(0, 200)}`);
    }

    const data = await response.json();
    const list = Array.isArray(data) ? data : [];

    return list
      .filter((s: any) => !s.error && Number(s.price) > 0)
      .map((s: any) => {
        const days = Number(s.delivery_time ?? 5);
        return {
          id: `me_${s.id ?? s.name}`,
          name: `${s.name} (${s.company?.name ?? "Correios"})`,
          provider: "melhor_envio" as const,
          providerLabel: "Melhor Envio",
          price: Number(Number(s.price).toFixed(2)),
          deliveryDays: days,
          deliveryTime: `${days} dia${days !== 1 ? "s" : ""} úte${days !== 1 ? "is" : "l"}`,
          carrierId: Number(s.company?.id ?? 0),
          serviceId: Number(s.id ?? 0),
        };
      });
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Multi-cotação paralela: consulta SuperFrete e Melhor Envio ao mesmo tempo,
 * consolida e ordena pelo menor preço (e depois menor prazo).
 */
export async function calculateMultiCarrierShipping(
  destinationZipcode: string,
  products: ShippingProduct[]
): Promise<ShippingOption[]> {
  const [sfResult, meResult] = await Promise.allSettled([
    calculateSuperFrete(destinationZipcode, products),
    calculateShipping(destinationZipcode, products),
  ]);

  const combined: ShippingOption[] = [];

  if (sfResult.status === "fulfilled") {
    combined.push(...sfResult.value);
  } else {
    console.warn("[Shipping] Falha na cotação SuperFrete:", sfResult.reason);
  }

  if (meResult.status === "fulfilled") {
    combined.push(...meResult.value);
  } else {
    console.warn("[Shipping] Falha na cotação Melhor Envio:", meResult.reason);
  }

  combined.sort((a, b) => a.price - b.price || a.deliveryDays - b.deliveryDays);

  if (combined.length > 0) {
    combined[0].isCheapest = true;
  }

  return combined;
}

/**
 * Adiciona uma etiqueta ao carrinho do Melhor Envio e a compra.
 * Retorna o código de rastreio dos Correios.
 */
export async function createShippingLabel(
  order: {
    id: string;
    totalAmount: number;
    shippingService?: string | null;
    shippingPrice?: number;
  },
  buyerAddress: {
    name: string;
    email: string;
    zipcode: string;
    address: string;
    number: string;
    city: string;
    state: string;
  },
  products: ShippingProduct[]
): Promise<ShippingLabel> {
  const token = process.env.MELHOR_ENVIO_TOKEN?.trim() || "";
  const baseUrl =
    process.env.MELHOR_ENVIO_SANDBOX === "true"
      ? "https://sandbox.melhorenvio.com.br/api/v2"
      : "https://melhorenvio.com.br/api/v2";

  const pkg = buildPackageDimensions(products);

  const cartPayload = {
    service: order.shippingService ?? "1",
    from: {
      name: "FEMMI Joias",
      email: process.env.CONTACT_EMAIL ?? "contato@femmijoias.com.br",
      postal_code: getStoreZipcode(),
      address: "Ateliê FEMMI Joias",
      number: "1",
      city: "Brasília",
      state_abbr: "DF",
    },
    to: {
      name: buyerAddress.name,
      email: buyerAddress.email,
      postal_code: buyerAddress.zipcode.replace(/\D/g, ""),
      address: buyerAddress.address,
      number: buyerAddress.number,
      city: buyerAddress.city,
      state_abbr: buyerAddress.state,
    },
    package: pkg,
    options: {
      insurance_value: order.totalAmount,
      receipt: false,
      own_hand: false,
    },
  };

  const cartRes = await fetch(`${baseUrl}/me/cart`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
      Accept: "application/json",
    },
    body: JSON.stringify(cartPayload),
  });

  if (!cartRes.ok) {
    const err = await cartRes.text();
    throw new Error(`Melhor Envio: Erro ao adicionar ao carrinho — ${err}`);
  }

  const cartData = await cartRes.json();
  const orderIdME = cartData.id;

  const checkoutRes = await fetch(`${baseUrl}/me/shipment/checkout`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
      Accept: "application/json",
    },
    body: JSON.stringify({ orders: [orderIdME] }),
  });

  if (!checkoutRes.ok) {
    const err = await checkoutRes.text();
    throw new Error(`Melhor Envio: Erro no checkout da etiqueta — ${err}`);
  }

  await fetch(`${baseUrl}/me/shipment/generate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
      Accept: "application/json",
    },
    body: JSON.stringify({ orders: [orderIdME] }),
  });

  const trackingRes = await fetch(`${baseUrl}/me/shipment/tracking`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
      Accept: "application/json",
    },
    body: JSON.stringify({ orders: [orderIdME] }),
  });

  let trackingCode = `ME-${orderIdME}`;
  if (trackingRes.ok) {
    const trackingData = await trackingRes.json();
    trackingCode = trackingData?.[orderIdME]?.tracking ?? trackingCode;
  }

  const labelUrl = `${baseUrl.replace("/api/v2", "")}/imprimir/publico/${orderIdME}`;
  return { trackingCode, labelUrl };
}
