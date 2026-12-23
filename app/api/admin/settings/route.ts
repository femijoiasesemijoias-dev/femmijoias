import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";

const DEFAULT_SETTINGS: Record<string, string> = {
  domain: "femmijoias.com.br",
  instagram: "@femmijoias.oficial",
  pix_key: "contato@femmijoias.com.br",
  active_coupon: "BEMVINDA10",
  coupon_discount: "10",
  free_shipping_min: "350",
  contact_email: "contato@femmijoias.com.br",
  contact_phone: "(11) 99999-9999",
  badge1_title: "Frete Segurado Express",
  badge1_desc: "Entrega rápida com seguro total para todo o Brasil",
  badge2_title: "Garantia FEMMI Premium",
  badge2_desc: "1 ano de garantia com certificado de autenticidade",
  badge3_title: "Embalagem Especial FEMMI",
  badge3_desc: "Suas peças enviadas em embalagem exclusiva pronta para presentear",
  footer_copyright: "© 2026 Femmijoias Premium. Todos os direitos reservados | femmijoias.com.br",
  meta_domain_verification: ""
};

export async function GET() {
  try {
    const dbSettings = await prisma.siteSetting.findMany();
    
    // Converte lista em objeto chave-valor
    const settingsMap: Record<string, string> = {};
    dbSettings.forEach((item: any) => {
      settingsMap[item.key] = item.value;
    });

    // Mescla com valores default para garantir que chaves sempre existam
    const mergedSettings = { ...DEFAULT_SETTINGS, ...settingsMap };

    return NextResponse.json(mergedSettings);
  } catch (error) {
    console.error("Erro na rota GET /api/admin/settings:", error);
    return NextResponse.json({ error: "Erro ao carregar as configurações do site." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const payload = await req.json();

    if (!payload || typeof payload !== "object") {
      return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
    }

    // Filtra e prepara transação upsert em lote para as chaves recebidas
    const upsertPromises = Object.entries(payload).map(([key, value]) => {
      return prisma.siteSetting.upsert({
        where: { key },
        update: { value: String(value).trim() },
        create: { key, value: String(value).trim() }
      });
    });

    await prisma.$transaction(upsertPromises);

    // Revalida o layout/head imediatamente para atualizar meta tags (ex: verificação Meta)
    revalidatePath("/", "layout");

    return NextResponse.json({
      success: true,
      message: "Configurações gerais do site atualizadas com sucesso!"
    });
  } catch (error) {
    console.error("Erro na rota POST /api/admin/settings:", error);
    return NextResponse.json({ error: "Erro ao atualizar as configurações do site." }, { status: 500 });
  }
}
