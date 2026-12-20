/**
 * lib/shipping.ts — Helper de Frete (Melhor Envio)
 *
 * Abstrai todas as chamadas à API do Melhor Envio para:
 * 1. Calcular opções de frete em tempo real com base no CEP e dimensões dos produtos
 * 2. Emitir etiqueta de envio automaticamente após pagamento aprovado
 *
 * Documentação Melhor Envio: https://docs.melhorenvio.com.br/
 */

const MELHOR_ENVIO_BASE_URL =
  process.env.MELHOR_ENVIO_SANDBOX === "true"
    ? "https://sandbox.melhorenvio.com.br/api/v2"
    : "https://melhorenvio.com.br/api/v2";

const MELHOR_ENVIO_TOKEN = process.env.MELHOR_ENVIO_TOKEN!;
const STORE_ZIPCODE = (process.env.STORE_ZIPCODE ?? "01310100").replace(/\D/g, "");

// User-Agent obrigatório pela API do Melhor Envio
const APP_USER_AGENT = "FEMMI Joias (contato@femmijoias.com.br)";

// ─── Tipos ───────────────────────────────────────────────────────────────────

export interface ShippingProduct {
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
  quantity: number;
}

export interface ShippingOption {
  id: string;       // Identificador único da opção (ex: "pac", "sedex")
  name: string;     // Nome legível (ex: "PAC - Correios")
  price: number;    // Preço em reais
  deliveryDays: number; // Prazo em dias úteis
  deliveryTime: string; // Texto formatado (ex: "3 a 5 dias úteis")
  carrierId: number;    // ID interno da transportadora no Melhor Envio
  serviceId: number;    // ID do serviço no Melhor Envio (para emitir etiqueta)
}

export interface ShippingLabel {
  trackingCode: string;
  labelUrl: string; // URL para download/impressão da etiqueta
}

// ─── Funções Exportadas ───────────────────────────────────────────────────────

/**
 * Calcula as opções de frete em tempo real via Melhor Envio.
 * Agrupa as dimensões de todos os produtos do carrinho.
 */
export async function calculateShipping(
  destinationZipcode: string,
  products: ShippingProduct[]
): Promise<ShippingOption[]> {
  const cleanZip = destinationZipcode.replace(/\D/g, "");

  // Agrega dimensões: maior altura/largura/comprimento + soma dos pesos
  const totalWeight = products.reduce((sum, p) => sum + (p.weightGrams / 1000) * p.quantity, 0); // kg
  const maxHeight = Math.max(...products.map((p) => p.heightCm));
  const maxWidth = Math.max(...products.map((p) => p.widthCm));
  const maxLength = Math.max(...products.map((p) => p.lengthCm));

  const payload = {
    from: { postal_code: STORE_ZIPCODE },
    to: { postal_code: cleanZip },
    package: {
      height: maxHeight,
      width: maxWidth,
      length: maxLength,
      weight: Math.max(totalWeight, 0.1), // Mínimo 100g
    },
    options: {
      insurance_value: 0,
      receipt: false,
      own_hand: false,
    },
    services: "1,2", // 1 = PAC, 2 = SEDEX (Correios via Melhor Envio)
  };

  const response = await fetch(`${MELHOR_ENVIO_BASE_URL}/me/shipment/calculate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${MELHOR_ENVIO_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Melhor Envio: Erro ao calcular frete — ${err}`);
  }

  const data = await response.json();

  // Filtra serviços com erro e mapeia para o formato interno
  const options: ShippingOption[] = (Array.isArray(data) ? data : [])
    .filter((s: any) => !s.error)
    .map((s: any) => ({
      id: s.id?.toString() ?? s.name,
      name: `${s.name} - ${s.company?.name ?? "Correios"}`,
      price: Number(s.price ?? 0),
      deliveryDays: s.delivery_time ?? 0,
      deliveryTime: `${s.delivery_time} dia${s.delivery_time !== 1 ? "s" : ""} útil${s.delivery_time !== 1 ? "s" : ""}`,
      carrierId: s.company?.id ?? 0,
      serviceId: s.id ?? 0,
    }));

  return options;
}

/**
 * Adiciona uma etiqueta ao carrinho do Melhor Envio e a compra.
 * Retorna o código de rastreio dos Correios.
 */
export async function createShippingLabel(order: {
  id: string;
  totalAmount: number;
  shippingService?: string | null;
  shippingPrice?: number;
}, buyerAddress: {
  name: string;
  email: string;
  zipcode: string;
  address: string;
  number: string;
  city: string;
  state: string;
}, products: ShippingProduct[]): Promise<ShippingLabel> {
  // 1. Adicionar ao carrinho do Melhor Envio
  const cartPayload = {
    service: order.shippingService ?? "1", // PAC como padrão
    from: {
      name: "FEMMI Joias",
      email: process.env.CONTACT_EMAIL ?? "contato@femmijoias.com.br",
      postal_code: STORE_ZIPCODE,
      address: "Endereço do Ateliê FEMMI",
      number: "1",
      city: "São Paulo",
      state_abbr: "SP",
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
    package: {
      height: Math.max(...products.map((p) => p.heightCm)),
      width: Math.max(...products.map((p) => p.widthCm)),
      length: Math.max(...products.map((p) => p.lengthCm)),
      weight: products.reduce((sum, p) => sum + (p.weightGrams / 1000) * p.quantity, 0),
    },
    options: {
      insurance_value: order.totalAmount,
      receipt: false,
      own_hand: false,
      tags: [{ tag: `FEMMI-${order.id}`, url: "" }],
    },
  };

  const cartRes = await fetch(`${MELHOR_ENVIO_BASE_URL}/me/cart`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${MELHOR_ENVIO_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
    },
    body: JSON.stringify(cartPayload),
  });

  if (!cartRes.ok) {
    const err = await cartRes.text();
    throw new Error(`Melhor Envio: Erro ao adicionar ao carrinho — ${err}`);
  }

  const cartData = await cartRes.json();
  const shipmentId = cartData.id;

  // 2. Comprar a etiqueta
  const purchaseRes = await fetch(`${MELHOR_ENVIO_BASE_URL}/me/shipment/checkout`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${MELHOR_ENVIO_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
    },
    body: JSON.stringify({ orders: [shipmentId] }),
  });

  if (!purchaseRes.ok) {
    throw new Error("Melhor Envio: Erro ao comprar etiqueta.");
  }

  // 3. Gerar a etiqueta
  const generateRes = await fetch(`${MELHOR_ENVIO_BASE_URL}/me/shipment/generate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${MELHOR_ENVIO_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": APP_USER_AGENT,
    },
    body: JSON.stringify({ orders: [shipmentId] }),
  });

  if (!generateRes.ok) {
    throw new Error("Melhor Envio: Erro ao gerar etiqueta.");
  }

  const generateData = await generateRes.json();
  const shipmentInfo = generateData[shipmentId];

  return {
    trackingCode: shipmentInfo?.tracking ?? "",
    labelUrl: shipmentInfo?.print ?? "",
  };
}
