import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const NewsletterSchema = z.object({
  email: z.string().email("E-mail inválido.").max(254, "E-mail muito longo.").toLowerCase().trim(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = NewsletterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { email } = parsed.data;

    try {
      // Tenta gravar o lead de e-mail na tabela do banco
      const lead = await prisma.newsletterLead.create({
        data: {
          email: email.toLowerCase().trim()
        }
      });

      // Simulação rica de envio de e-mail de boas-vindas
      console.log(`
=========================================
📧 [E-MAIL SIMULADO - NEWSLETTER FEMMI]
Destinatário: ${email.toLowerCase().trim()}
Assunto: Bem-vinda à FEMMI Joias! | Seu cupom de 10% OFF
-----------------------------------------
Olá!

Seu cadastro na nossa lista VIP de alta joalheria foi confirmado.
Use o cupom abaixo em sua primeira compra:

🌟 Cupom: BEMVINDA10 (10% de desconto)

Explore nossas coleções no site: femmijoias.com.br
=========================================
      `);

      return NextResponse.json({
        success: true,
        message: "Seu e-mail foi cadastrado com sucesso! Aproveite 10% de desconto com o cupom: BEMVINDA10",
        leadId: lead.id
      });
    } catch (dbError: any) {
      // Trata a duplicidade de e-mail (Código P2002 no Prisma para campos @unique)
      if (dbError.code === "P2002") {
        return NextResponse.json({
          success: true, // Retorna sucesso de forma simpática, pois o cliente já é cadastrado
          message: "Seu e-mail já está cadastrado na nossa lista! Fique de olho na sua caixa de entrada para não perder as ofertas."
        });
      }
      throw dbError;
    }
  } catch (error) {
    console.error("Erro na rota /api/newsletter:", error);
    return NextResponse.json({ error: "Erro interno no servidor ao cadastrar e-mail." }, { status: 500 });
  }
}
