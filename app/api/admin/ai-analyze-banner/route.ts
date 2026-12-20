import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage } from "@langchain/core/messages";

const apiKey = process.env.OPENAI_API_KEY;
const hasApiKey = apiKey && apiKey !== "mock" && apiKey.trim() !== "";

const model = hasApiKey
  ? new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: "gpt-4o-mini",
      temperature: 0.7, // Um pouco mais alto para slogans criativos
    })
  : null;

function getMockBannerResult(imageUrl: string, imageName: string = "") {
  const urlLower = imageUrl.toLowerCase();
  const nameLower = imageName.toLowerCase();
  
  let title = "A Alta Joalheria do Seu Jeito";
  let subtitle = "Semijoias finas hipoalergênicas com banho nobre e 1 ano de garantia. Descubra a perfeição em cada detalhe de nossas coleções autorais.";
  let linkUrl = "#destaques";

  if (nameLower.includes("ring") || nameLower.includes("anel") || urlLower.includes("ring") || urlLower.includes("anel")) {
    title = "Sedução & Brilho nos Dedos";
    subtitle = "Conheça a Coleção Éden. Anéis cravejados artesanalmente com zircônias premium e acabamento polido de luxo.";
    linkUrl = "#destaques";
  } else if (nameLower.includes("necklace") || nameLower.includes("colar") || nameLower.includes("emerald") || urlLower.includes("necklace") || urlLower.includes("colar") || urlLower.includes("emerald")) {
    title = "Elegância que Emoldura o Colo";
    subtitle = "Sua nova assinatura de estilo. Colares com gemas de alta pureza e correntes venezianas banhadas a ouro 18k.";
    linkUrl = "#destaques";
  } else if (nameLower.includes("earring") || nameLower.includes("brinco") || nameLower.includes("pearl") || urlLower.includes("earring") || urlLower.includes("brinco") || urlLower.includes("pearl")) {
    title = "Pérolas Barrocas Selecionadas";
    subtitle = "Brincos Duquesa e Pérola Celeste. A nobreza clássica reinterpretada com design contemporâneo e pinos antialérgicos.";
    linkUrl = "#destaques";
  } else if (nameLower.includes("bracelet") || nameLower.includes("pulseira") || urlLower.includes("bracelet") || urlLower.includes("pulseira")) {
    title = "O Brilho Contínuo no Pulso";
    subtitle = "Rivieras e pulseiras de elos com fecho de joalheria. O toque final que transforma qualquer ocasião casual em especial.";
    linkUrl = "#destaques";
  } else if (nameLower.includes("model") || nameLower.includes("hero") || urlLower.includes("model") || urlLower.includes("hero")) {
    title = "A Essência do Luxo Eterno";
    subtitle = "Curadoria sob medida com Inteligência Artificial. Encontre a joia que expressa sua personalidade única.";
    linkUrl = "#curadoria";
  }

  // Adiciona variação aleatória de copy para evitar repetições
  const variants = [
    { prefix: "Exclusividade: ", suffix: " Edição limitada." },
    { prefix: "Lançamento: ", suffix: " Garanta a sua peça hoje." },
    { prefix: "", suffix: " Frete grátis acima de R$ 350." }
  ];
  const selectedVariant = variants[Math.floor(Math.random() * variants.length)];
  title = `${selectedVariant.prefix}${title}`;
  subtitle = `${subtitle}${selectedVariant.suffix}`;

  return { title, subtitle, linkUrl };
}

export async function POST(req: Request) {
  try {
    const { image, imageName } = await req.json();

    if (!image) {
      return NextResponse.json({ error: "A imagem do banner é necessária para análise." }, { status: 400 });
    }

    if (!model) {
      const mockResult = getMockBannerResult(image, imageName || "");
      return NextResponse.json(mockResult);
    }

    const fileContext = imageName ? `Nota: O nome do arquivo original da imagem do banner é "${imageName}". Use essa informação para orientar o contexto da copy.` : "";

    const prompt = `Analise a foto deste banner de e-commerce de semijoias finas e sugira slogans de marketing luxuosos em português do Brasil.
${fileContext}
Você deve retornar APENAS um objeto JSON válido contendo exatamente estes campos:
{
  "title": "Um título principal curto, imponente e muito marcante (Slogan de alta costura, ex: A essência do luxo eterno)",
  "subtitle": "Um subtítulo persuasivo de 1 a 2 linhas que apoie o título principal, destacando a sofisticação da peça, o brilho ou o banho de ouro/ródio",
  "linkUrl": "A âncora/link sugerido (escolha obrigatoriamente um destes: '#destaques' ou '#curadoria')"
}

Responda apenas com o JSON bruto, sem tags markdown ou comentários.`;

    const message = new HumanMessage({
      content: [
        { type: "text", text: prompt },
        {
          type: "image_url",
          image_url: {
            url: image, // URL ou base64
          },
        },
      ],
    });

    const response = await model.invoke([message]);
    const responseText = typeof response.content === "string" ? response.content.trim() : "";

    const cleanJsonText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
    const result = JSON.parse(cleanJsonText);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error("Erro na análise do banner por IA, recorrendo ao mock:", error);
    try {
      const body = await req.json().catch(() => ({}));
      const mockResult = getMockBannerResult(body.image || "", body.imageName || "");
      return NextResponse.json(mockResult);
    } catch {
      return NextResponse.json(getMockBannerResult("", ""));
    }
  }
}
