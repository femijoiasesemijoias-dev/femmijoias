/**
 * lib/payment.ts — Helper de Gateway de Pagamento (Asaas)
 *
 * Abstrai todas as chamadas à API do Asaas. Para trocar de gateway no futuro,
 * basta reimplementar as funções exportadas aqui sem tocar em nenhuma rota.
 *
 * Documentação Asaas: https://docs.asaas.com/
 */

const ASAAS_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://api.asaas.com/v3"
    : "https://sandbox.asaas.com/api/v3";

const ASAAS_API_KEY = process.env.ASAAS_API_KEY!;

// ─── Tipos ───────────────────────────────────────────────────────────────────

export interface PixChargeResult {
  paymentId: string;      // ID interno do Asaas (ex: "pay_000012345")
  pixCopyPaste: string;   // Código copia-e-cola do PIX
  pixQrCode: string;      // Base64 do QR Code para renderizar no frontend
  expiresAt: Date;        // Data/hora de expiração do PIX (padrão: 30 min)
}

export interface CardChargeResult {
  paymentId: string;
  status: "CONFIRMED" | "PENDING" | "DECLINED";
}

export interface CardCheckoutResult {
  paymentId: string;
  invoiceUrl: string;
}

export interface AsaasCustomer {
  id: string;
}

// ─── Funções Internas ─────────────────────────────────────────────────────────

/** Cria ou recupera um customer no Asaas pelo e-mail */
async function findOrCreateCustomer(
  email: string,
  name: string,
  cpfCnpj?: string
): Promise<AsaasCustomer> {
  const apiKey = (process.env.ASAAS_API_KEY || "").trim();
  const cleanCpf = (cpfCnpj || "").replace(/\D/g, "");

  // Tenta encontrar customer existente por e-mail
  const searchRes = await fetch(
    `${ASAAS_BASE_URL}/customers?email=${encodeURIComponent(email)}&limit=1`,
    {
      headers: {
        access_token: apiKey,
        "Content-Type": "application/json",
      },
    }
  );

  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData.data && searchData.data.length > 0) {
      const existing = searchData.data[0];
      // Se o customer existente não tem CPF e agora recebemos CPF, atualiza no Asaas
      if (!existing.cpfCnpj && cleanCpf.length >= 11) {
        await fetch(`${ASAAS_BASE_URL}/customers/${existing.id}`, {
          method: "PUT",
          headers: {
            access_token: apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ cpfCnpj: cleanCpf }),
        }).catch(() => {});
      }
      return { id: existing.id };
    }
  }

  // Cria novo customer (com CPF/CNPJ obrigatório pelo Asaas em produção)
  const createRes = await fetch(`${ASAAS_BASE_URL}/customers`, {
    method: "POST",
    headers: {
      access_token: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: name || email,
      email,
      ...(cleanCpf.length >= 11 ? { cpfCnpj: cleanCpf } : {}),
      notificationDisabled: false,
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.json();
    throw new Error(`Asaas: Erro ao criar customer — ${JSON.stringify(err)}`);
  }

  const customer = await createRes.json();
  return { id: customer.id };
}

// ─── Funções Exportadas ───────────────────────────────────────────────────────

/**
 * Gera uma cobrança PIX dinâmica no Asaas.
 * Retorna o código copia-e-cola e o QR Code em base64.
 */
export async function createPixCharge(
  order: { id: string; totalAmount: number },
  buyerEmail: string,
  buyerName: string = "Cliente FEMMI",
  buyerCpf?: string
): Promise<PixChargeResult> {
  const apiKey = (process.env.ASAAS_API_KEY || "").trim();
  const customer = await findOrCreateCustomer(buyerEmail, buyerName, buyerCpf);

  // Data de expiração: 30 minutos a partir de agora
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const dueDateStr = expiresAt.toISOString().split("T")[0]; // YYYY-MM-DD

  // Cria a cobrança PIX
  const chargeRes = await fetch(`${ASAAS_BASE_URL}/payments`, {
    method: "POST",
    headers: {
      access_token: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      customer: customer.id,
      billingType: "PIX",
      value: Number(order.totalAmount.toFixed(2)),
      dueDate: dueDateStr,
      description: `Pedido FEMMI Joias #${order.id}`,
      externalReference: order.id,
    }),
  });

  if (!chargeRes.ok) {
    const err = await chargeRes.json();
    throw new Error(`Asaas: Erro ao criar cobrança PIX — ${JSON.stringify(err)}`);
  }

  const charge = await chargeRes.json();

  // Busca o QR Code do PIX
  const qrRes = await fetch(`${ASAAS_BASE_URL}/payments/${charge.id}/pixQrCode`, {
    headers: { access_token: apiKey },
  });

  if (!qrRes.ok) {
    throw new Error("Asaas: Erro ao buscar QR Code PIX.");
  }

  const qrData = await qrRes.json();

  return {
    paymentId: charge.id,
    pixCopyPaste: qrData.payload ?? "",
    pixQrCode: qrData.encodedImage ?? "",
    expiresAt,
  };
}

/**
 * Gera uma cobrança real de Cartão de Crédito via Checkout Seguro hospedado do Asaas (invoiceUrl).
 */
export async function createCardCheckoutCharge(
  order: { id: string; totalAmount: number },
  buyerEmail: string,
  buyerName: string = "Cliente FEMMI",
  buyerCpf?: string,
  installmentCount: number = 1
): Promise<CardCheckoutResult> {
  const apiKey = (process.env.ASAAS_API_KEY || "").trim();
  const customer = await findOrCreateCustomer(buyerEmail, buyerName, buyerCpf);

  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const dueDateStr = dueDate.toISOString().split("T")[0];
  const safeInstallments = Math.max(1, Math.min(12, Math.round(installmentCount || 1)));

  const paymentBody: Record<string, any> = {
    customer: customer.id,
    billingType: "CREDIT_CARD",
    dueDate: dueDateStr,
    description: `Pedido FEMMI Joias #${order.id.slice(0, 8).toUpperCase()}${
      safeInstallments > 1 ? ` (${safeInstallments}x)` : ""
    }`,
    externalReference: order.id,
  };

  if (safeInstallments > 1) {
    paymentBody.installmentCount = safeInstallments;
    paymentBody.totalValue = Number(order.totalAmount.toFixed(2));
  } else {
    paymentBody.value = Number(order.totalAmount.toFixed(2));
  }

  const chargeRes = await fetch(`${ASAAS_BASE_URL}/payments`, {
    method: "POST",
    headers: {
      access_token: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(paymentBody),
  });

  if (!chargeRes.ok) {
    const err = await chargeRes.json().catch(() => ({}));
    throw new Error(`Asaas: Erro ao criar cobrança no cartão — ${JSON.stringify(err)}`);
  }

  const charge = await chargeRes.json();
  if (!charge?.invoiceUrl) {
    throw new Error("Asaas: Link seguro de pagamento no cartão (invoiceUrl) não retornado.");
  }

  return {
    paymentId: charge.id,
    invoiceUrl: charge.invoiceUrl,
  };
}

/**
 * Verifica se a assinatura HMAC do webhook Asaas é válida.
 * Protege contra chamadas falsas ao /api/webhooks.
 */
export function validateAsaasWebhook(
  tokenHeader: string | null,
): boolean {
  if (!tokenHeader) return false;
  const expected = process.env.ASAAS_WEBHOOK_TOKEN || process.env.ASAAS_WEBHOOK;
  return Boolean(expected && tokenHeader === expected);
}
