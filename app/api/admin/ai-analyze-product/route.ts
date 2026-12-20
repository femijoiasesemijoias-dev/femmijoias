import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage } from "@langchain/core/messages";

const apiKey = process.env.OPENAI_API_KEY;
const hasApiKey = apiKey && apiKey !== "mock" && apiKey.trim() !== "";

// Inicializa o modelo multimodal da OpenAI para visão
const model = hasApiKey
  ? new ChatOpenAI({
      openAIApiKey: apiKey,
      modelName: "gpt-4o-mini",
      temperature: 0.7, // Mantemos temperatura para riqueza descritiva
    })
  : null;

// Lógica de fallback mockada para preenchimento inteligente com categoria sugerida, nome de arquivo e alta variação
function getMockVisionResult(imageUrl: string, imageName: string = "", categoryHint: string = "") {
  const urlLower = imageUrl.toLowerCase();
  const cat = categoryHint.trim().toLowerCase();
  const nameLower = imageName.trim().toLowerCase();
  
  // Verificação específica baseada no nome do arquivo original da foto
  const isEmerald = nameLower.includes("emerald") || nameLower.includes("esmeralda");
  const isPearl = nameLower.includes("pearl") || nameLower.includes("perola");
  const isRingFile = nameLower.includes("ring") || nameLower.includes("anel");
  const isBraceletFile = nameLower.includes("bracelet") || nameLower.includes("pulseira");
  const isEarringFile = nameLower.includes("earring") || nameLower.includes("brinco");

  // Detecção de categoria baseada no input do usuário ou no nome do arquivo
  const isRing = cat.includes("anel") || cat.includes("anéis") || cat.includes("ring") || isRingFile;
  const isEarring = cat.includes("brinco") || cat.includes("earring") || isPearl || isEarringFile;
  const isBracelet = cat.includes("pulseira") || cat.includes("bracelet") || isBraceletFile;
  const isNecklace = cat.includes("colar") || cat.includes("necklace") || isEmerald;

  // Se for o Colar de Esmeralda colombiano padrão
  if (isEmerald || (isNecklace && (nameLower.includes("colar") || nameLower.includes("necklace") || cat.includes("colares") || cat.includes("colar")))) {
    return {
      name: "Colar Veneziana Esmeralda Imperial",
      description: "Um colar sublime banhado a ouro 18k, com pingente de gota em fusão de esmeralda colombiana de brilho profundo, lapilado à mão com perfeição milimétrica. A corrente veneziana de alta joalheria possui verniz antialérgico de proteção prolongada.",
      price: 349.00,
      category: "Colares",
      sku: "COL-EM-01"
    };
  }

  // Se for o Brinco de Pérolas clássico
  if (isPearl || (isEarring && (nameLower.includes("brinco") || nameLower.includes("earring") || cat.includes("brincos") || cat.includes("brinco")))) {
    return {
      name: "Brincos de Pérolas Orgânicas Celeste",
      description: "Brincos clássicos de tarraxa banhados a ouro 18k, adornados com pérolas naturais de água doce rigorosamente selecionadas por seu formato oval orgânico e brilho nacarado único. Luxo discreto e sofisticação atemporal para iluminar o semblante.",
      price: 269.00,
      category: "Brincos",
      sku: "BR-PE-02"
    };
  }

  // Se for o Anel de Ouro solitário
  if (isRingFile || (isRing && (nameLower.includes("anel") || nameLower.includes("ring") || cat.includes("anéis") || cat.includes("anel")))) {
    return {
      name: "Anel Solitário Minimalista Eternity",
      description: "Anel de design minimalista e refinado, com banho robusto em ouro 18k de 10 milésimos. Apresenta um aro fino com acabamento polido espelhado e uma zircônia central premium de lapidação brilhante, garantindo elegância discreta e perene.",
      price: 199.00,
      category: "Anéis",
      sku: "AN-AU-03"
    };
  }

  // Se for a Pulseira minimalista
  if (isBraceletFile || (isBracelet && (nameLower.includes("pulseira") || nameLower.includes("bracelet") || cat.includes("pulseiras") || cat.includes("pulseira")))) {
    return {
      name: "Pulseira Riviera Minimalista Splendor",
      description: "Pulseira de elos delicados com banho premium em ouro 18k. Design flexível de caimento perfeito no pulso, ideal para composições de pulseirismo ou para ser usada de forma solitária com elegância sutil.",
      price: 289.00,
      category: "Pulseiras",
      sku: "PL-AU-04"
    };
  }

  // Fallback aleatório sofisticado respeitando a categoria se indicada
  const gems = ["Esmeralda Imperial", "Zircônias Premium", "Pérolas Barrocas Selecionadas", "Safira Azul Sintética", "Quartzo Rosa Lapidado", "Zircônias Navete"];
  const plating = ["banhado em ouro 18k de até 10 milésimos", "banhado em ródio branco nobre hipoalergênico", "banhado em ródio negro com acabamento de alta joalheria"];
  
  const selectedGem = gems[Math.floor(Math.random() * gems.length)];
  const selectedPlating = plating[Math.floor(Math.random() * plating.length)];
  const randomPrice = 240 + Math.floor(Math.random() * 300);

  if (isRing) {
    return {
      name: `Anel Cravejado ${selectedGem.split(" ")[0]}`,
      description: `Um verdadeiro tributo ao design clássico de alta joalheria. Este anel é ${selectedPlating} e apresenta cravação manual de ${selectedGem}. Seu brilho cintilante oferece o ápice da sofisticação para qualquer ocasião.`,
      price: randomPrice,
      category: "Anéis",
      sku: `AN-${selectedGem.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 90) + 10}`
    };
  } else if (isEarring) {
    return {
      name: `Brincos Gota ${selectedGem.split(" ")[0]}`,
      description: `Delicados e atemporais, estes brincos combinam ${selectedGem} com uma base geométrica ${selectedPlating}. Uma semijoia versátil e hipoalergênica que ilumina o semblante com elegância de alta costura.`,
      price: randomPrice,
      category: "Brincos",
      sku: `BR-${selectedGem.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 90) + 10}`
    };
  } else if (isBracelet) {
    return {
      name: `Pulseira Riviera ${selectedGem.split(" ")[0]}`,
      description: `O brilho contínuo que seu pulso merece. Esta pulseira é cravejada em ${selectedGem} com fecho de segurança de joalheria. Totalmente ${selectedPlating}, é uma peça imponente de presença marcante.`,
      price: randomPrice,
      category: "Pulseiras",
      sku: `PL-${selectedGem.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 90) + 10}`
    };
  } else {
    return {
      name: `Colar Gargantilha ${selectedGem.split(" ")[0]}`,
      description: `Uma peça sublime de alta conversão visual. Este colar apresenta um pingente luxuoso lapilado em ${selectedGem}, ${selectedPlating}. Perfeito para trazer sofisticação e nobreza ao seu colo com verniz protetor italiano.`,
      price: randomPrice,
      category: "Colares",
      sku: `COL-${selectedGem.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 90) + 10}`
    };
  }
}

export async function POST(req: Request) {
  try {
    const { image, imageName, category } = await req.json();

    if (!image) {
      return NextResponse.json({ error: "A imagem do produto é necessária para análise." }, { status: 400 });
    }

    if (!model) {
      // Passa a categoria informada pelo usuário e o nome da imagem original para o mock acertar o tipo de joia
      const mockResult = getMockVisionResult(image, imageName || "", category || "");
      return NextResponse.json(mockResult);
    }

    const categoryContext = category ? `Nota: A categoria pré-selecionada da semijoia é "${category}". Foque as descrições e o nome nesse tipo de peça.` : "";
    const fileContext = imageName ? `Nota: O nome do arquivo original da imagem é "${imageName}". Use essa informação para deduzir as características físicas reais do produto na foto.` : "";

    const prompt = `Analise a foto desta semijoia e sugira detalhes de cadastro para e-commerce focados em alta conversão de vendas.
${categoryContext}
${fileContext}
Atenção: A sua descrição deve ser baseada estritamente nas características físicas reais mostradas na foto. 
Identifique e descreva com precisão:
1. O tipo de peça (deve corresponder à categoria se fornecida).
2. O banho e cor do metal (ouro dourado, ródio prateado ou ródio negro escuro).
3. Detalhes de cravação ou pedrarias visíveis (pérolas, cristais, gemas esmeralda verdes, rubi, etc.).
4. O estilo físico e lapidação.

Gere uma descrição persuasiva, rica, elegante, e única (cerca de 3 a 4 linhas) focada no luxo, brilho e valor estético. Evite frases prontas genéricas repetitivas.
Você deve retornar APENAS um objeto JSON válido contendo exatamente estes campos:
{
  "name": "Nome curto, realista e sofisticado do produto em português (ex: Colar Riviera Esmeralda)",
  "description": "A descrição rica e realista focada na joia da foto (3 a 4 linhas)",
  "price": um número sugerido baseado no requinte da peça (ex: 299.00),
  "category": "A categoria correspondente (escolha APENAS uma destas: Anéis, Colares, Brincos, Pulseiras)",
  "sku": "Um código de SKU único gerado para controle interno (ex: COL-ES-01)"
}

Responda apenas com o JSON bruto, sem tags markdown ou comentários.`;

    const message = new HumanMessage({
      content: [
        { type: "text", text: prompt },
        {
          type: "image_url",
          image_url: {
            url: image, // Suporta URL direta ou base64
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
    console.error("Erro na análise da imagem por IA, recorrendo ao mock:", error);
    try {
      const body = await req.json().catch(() => ({}));
      const mockResult = getMockVisionResult(body.image || "", body.imageName || "", body.category || "");
      return NextResponse.json(mockResult);
    } catch {
      return NextResponse.json(getMockVisionResult("", "", ""));
    }
  }
}
