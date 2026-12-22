import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { callGeminiJson, hasGeminiKey } from "@/lib/gemini";

const GenerateCampaignSchema = z.object({
  productId: z.string().min(1, "Selecione uma peça."),
  objective: z
    .enum(["reels_desejo", "meta_ads", "presente", "lancamento"])
    .optional()
    .default("reels_desejo"),
  couponCode: z.string().trim().max(30).optional().default("BEMVINDA10"),
});

export async function GET() {
  try {
    const [products, sessions] = await Promise.all([
      prisma.product.findMany({
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          stock: true,
          description: true,
          category: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.chatSession.findMany({
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            take: 10,
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 15,
      }),
    ]);

    return NextResponse.json({
      geminiConfigured: hasGeminiKey(),
      products,
      sessions,
    });
  } catch (error) {
    console.error("Erro em GET /api/admin/ai-marketing:", error);
    return NextResponse.json(
      { error: "Erro ao carregar estúdio de IA." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = GenerateCampaignSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { productId, objective, couponCode } = parsed.data;

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: productId }, { sku: productId }] },
      include: { category: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
    }

    const pixPrice = (product.price * 0.95).toFixed(2).replace(".", ",");
    const fullPrice = product.price.toFixed(2).replace(".", ",");
    const installment = (product.price / 6).toFixed(2).replace(".", ",");
    const utmUrl = `https://www.femmijoias.com.br/produto/${encodeURIComponent(
      product.sku || product.id
    )}?utm_source=instagram&utm_campaign=${objective}_${(product.sku || "peca")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")}`;

    const objectiveMap: Record<string, string> = {
      reels_desejo: "Reels viral de alto desejo para converter seguidoras do Instagram",
      meta_ads: "Anúncio pago no Meta Ads (Instagram/Facebook) focado em conversão (Compra)",
      presente: "Campanha emocional para presente inesquecível",
      lancamento: "Lançamento exclusivo com senso de novidade e urgência",
    };

    if (hasGeminiKey()) {
      try {
        const prompt = `Você é o diretor criativo e gestor de tráfego da **FEMMI Joias** (Brasília/DF, envia para todo o Brasil).
Crie um pacote completo de campanha de vendas em português do Brasil para a peça abaixo:

PEÇA:
- Nome: ${product.name}
- Categoria: ${product.category?.name || "Semijoias"}
- Descrição: ${product.description}
- Preço Cartão: R$ ${fullPrice} (até 6x de R$ ${installment} sem juros)
- Preço PIX (5% OFF): R$ ${pixPrice}
- Cupom ativo: ${couponCode}
- Link rastreável (UTM): ${utmUrl}
- Objetivo: ${objectiveMap[objective]}

REGRAS OBRIGATÓRIAS:
- Materiais da marca: Prata 925 legítima ou Semijoias em banho Ouro 18k/Ródio 100% hipoalergênicas com 1 ano de garantia e embalagem especial FEMMI.
- NUNCA mencione Moissanite nem estojo de veludo.
- Inclua desconto progressivo (2 peças = 5% OFF, 3+ peças = 10% OFF) e frete grátis acima de R$ 350.

Retorne APENAS JSON válido neste formato exato:
{
  "reelsScript": "Roteiro prático de 15 segundos dividido em Cena 1 (0-3s Gancho), Cena 2 (3-10s Detalhe na pele) e Cena 3 (10-15s CTA)",
  "instagramCaption": "Legenda pronta e envolvente com CTA de comentário (ex: Comente QUERO para receber o link no Direct) e 5 hashtags estratégicas",
  "metaAdsCopies": [
    { "headline": "Título curto 1", "primaryText": "Texto persuasivo 1 focado em desejo e PIX 5% OFF" },
    { "headline": "Título curto 2", "primaryText": "Texto persuasivo 2 focado em quebra de objeção (hipoalergênica + 1 ano garantia)" },
    { "headline": "Título curto 3", "primaryText": "Texto persuasivo 3 focado em desconto progressivo de mix" }
  ],
  "whatsappScript": "Mensagem pronta e acolhedora para enviar a clientes interessadas já contendo o link ${utmUrl}"
}`;

        const campaign = await callGeminiJson<{
          reelsScript: string;
          instagramCaption: string;
          metaAdsCopies: { headline: string; primaryText: string }[];
          whatsappScript: string;
        }>({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          temperature: 0.7,
          maxOutputTokens: 1400,
        });

        return NextResponse.json({
          engine: "gemini-2.5-flash",
          utmUrl,
          campaign,
        });
      } catch (err) {
        console.warn("[ai-marketing] Falha no Gemini, usando template:", err);
      }
    }

    // Fallback estruturado caso a API esteja indisponível
    return NextResponse.json({
      engine: "template-fallback",
      utmUrl,
      campaign: {
        reelsScript: `Cena 1 (0-3s): Close na luz natural vestindo ${product.name} com texto na tela "O brilho que transforma qualquer look ✨".\nCena 2 (3-10s): Movimento suave mostrando o acabamento hipoalergênico e combinação com outra peça.\nCena 3 (10-15s): Texto na tela "R$ ${pixPrice} no PIX (5% OFF) • 1 ano de garantia" + CTA "Comente QUERO".`,
        instagramCaption: `Elegância que ilumina sem esforço ✨\n\nO ${product.name} combina acabamento refinado, conforto hipoalergênico e 1 ano de garantia.\n\n💳 R$ ${pixPrice} no PIX (5% OFF) ou 6x de R$ ${installment} sem juros\n🎁 Leve 2 peças = 5% OFF | 3+ peças = 10% OFF progressivo\n✈️ De Brasília para todo o Brasil (Frete Grátis acima de R$ 350)\n\nComente QUERO que envio o link direto + cupom ${couponCode} no seu Direct! 💍\n\n#femmijoias #semijoiasdeluxo #prata925 #banho18k #acessoriosfemininos`,
        metaAdsCopies: [
          {
            headline: `${product.name} — 5% OFF no PIX`,
            primaryText: `Descubra o brilho atemporal de ${product.name}. Peça hipoalergênica com 1 ano de garantia e envio rápido de Brasília para todo o Brasil. Use o cupom ${couponCode}!`,
          },
          {
            headline: `Sem alergia e 1 ano de garantia ✨`,
            primaryText: `Cansada de peças que escurecem ou dão alergia? Conheça ${product.name} da FEMMI Joias. Garanta por R$ ${pixPrice} no PIX ou 6x sem juros.`,
          },
          {
            headline: `Monte seu Mix com até 10% OFF`,
            primaryText: `Combine ${product.name} com outras peças FEMMI e ganhe até 10% OFF progressivo + 5% OFF no PIX. Clique e garanta o seu!`,
          },
        ],
        whatsappScript: `Oi! ✨ Separei o link direto do *${product.name}* para você:\n${utmUrl}\n\nNo PIX ele sai por *R$ ${pixPrice}* (5% OFF) e usando o cupom *${couponCode}* você garante ainda mais desconto! Posso sugerir outra peça para montar um mix com frete grátis? 💍`,
      },
    });
  } catch (error) {
    console.error("Erro em POST /api/admin/ai-marketing:", error);
    return NextResponse.json(
      { error: "Erro ao gerar campanha com IA." },
      { status: 500 }
    );
  }
}
