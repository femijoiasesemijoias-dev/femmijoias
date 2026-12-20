/**
 * /api/cron/recover-carts — Cron Job de Recuperação de Carrinho Abandonado
 *
 * Deve ser chamado de hora em hora via Vercel Crons (configurado em vercel.json).
 * Protegido por token secreto no header "Authorization".
 *
 * Fluxo:
 * 1. Busca carrinhos abandonados há mais de 1 hora e ainda não recuperados
 * 2. Usa OpenAI para gerar e-mail personalizado com base nos produtos abandonados
 * 3. Simula o envio do e-mail (TODO: integrar Resend/Nodemailer)
 * 4. Marca o carrinho como recuperado para evitar reenvio
 */

import { NextResponse } from "next/server";
import { OpenAI } from "openai";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  // ── Proteção por token secreto ───────────────────────────────────────────
  const authHeader = req.headers.get("authorization");
  if (!authHeader || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    // ── 1. Busca carrinhos abandonados há mais de 1 hora ─────────────────
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const abandonedCarts = await prisma.abandonedCart.findMany({
      where: {
        isRecovered: false,
        createdAt: { lte: oneHourAgo },
        email: { not: "" },
      },
      take: 50, // Processa até 50 por execução para não extrapolar o timeout
    });

    if (abandonedCarts.length === 0) {
      return NextResponse.json({ success: true, processed: 0, message: "Nenhum carrinho para recuperar." });
    }

    let processed = 0;
    let errors = 0;

    for (const cart of abandonedCarts) {
      try {
        // ── 2. Monta o contexto dos produtos abandonados ──────────────────
        const items = cart.items as Array<{ productId: string; quantity: number; name?: string; price?: number }>;
        const productIds = items.map((i) => i.productId).filter(Boolean);

        let productNames: string[] = [];
        if (productIds.length > 0) {
          const dbProducts = await prisma.product.findMany({
            where: { id: { in: productIds } },
            select: { name: true, price: true },
          });
          productNames = dbProducts.map((p) => `${p.name} (R$ ${p.price.toFixed(2)})`);
        }

        const productList =
          productNames.length > 0
            ? productNames.join(", ")
            : "peças exclusivas da FEMMI Joias";

        // ── 3. Gera e-mail personalizado com OpenAI ───────────────────────
        let emailBody = "";

        if (process.env.OPENAI_API_KEY) {
          const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini", // Modelo mais rápido e barato para textos simples
            max_tokens: 300,
            messages: [
              {
                role: "system",
                content: `Você é a FEMMI, consultora de semijoias premium. 
Escreva um e-mail curto, elegante e persuasivo de recuperação de carrinho abandonado.
Use tom sofisticado mas acolhedor. Máximo 3 parágrafos curtos.
Mencione o cupom BEMVINDA10 para 10% OFF e que o frete é grátis acima de R$ 350.
Termine com uma chamada para ação clara.`,
              },
              {
                role: "user",
                content: `A cliente deixou no carrinho: ${productList}. Escreva o e-mail de recuperação.`,
              },
            ],
          });

          emailBody = completion.choices[0]?.message?.content ?? "";
        } else {
          // Fallback sem API key
          emailBody = `Olá! Notamos que você deixou ${productList} no seu carrinho na FEMMI Joias. 
Suas peças ainda estão reservadas para você! Use o cupom BEMVINDA10 para 10% de desconto.
Pedidos acima de R$ 350 têm frete grátis. Finalize sua compra agora! 💎`;
        }

        // ── 4. Envia o e-mail (simulado — TODO: integrar Resend) ──────────
        console.log(`
==========================================
📧 [E-MAIL DE RECUPERAÇÃO DE CARRINHO]
Para: ${cart.email}
Assunto: Sua seleção na FEMMI Joias está esperando por você 💎
------------------------------------------
${emailBody}
------------------------------------------
Link: https://femmijoias.com.br
Cupom: BEMVINDA10 (10% OFF)
==========================================
        `);

        // TODO: Substituir console.log acima pela integração real com Resend:
        // import { Resend } from "resend";
        // const resend = new Resend(process.env.RESEND_API_KEY);
        // await resend.emails.send({
        //   from: "FEMMI Joias <noreply@femmijoias.com.br>",
        //   to: cart.email,
        //   subject: "Sua seleção na FEMMI Joias está esperando por você 💎",
        //   text: emailBody,
        // });

        // ── 5. Marca como recuperado ──────────────────────────────────────
        await prisma.abandonedCart.update({
          where: { id: cart.id },
          data: { isRecovered: true },
        });

        processed++;
      } catch (cartErr) {
        console.error(`[Cron] Erro ao processar carrinho ${cart.id}:`, cartErr);
        errors++;
      }
    }

    return NextResponse.json({
      success: true,
      processed,
      errors,
      message: `${processed} carrinho(s) processado(s), ${errors} erro(s).`,
    });
  } catch (error) {
    console.error("[Cron] Erro geral no recover-carts:", error);
    return NextResponse.json(
      { error: "Erro interno no cron de recuperação de carrinhos." },
      { status: 500 }
    );
  }
}
