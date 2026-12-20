import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";

const ContactSchema = z.object({
  name: z.string().min(2, "Nome muito curto.").max(100, "Nome muito longo.").trim(),
  email: z.string().email("E-mail inválido.").max(254, "E-mail muito longo.").toLowerCase().trim(),
  message: z.string().min(10, "Mensagem muito curta.").max(2000, "Mensagem muito longa.").trim(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ContactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { name, email, message } = parsed.data;

    // Salva a mensagem de contato no banco PostgreSQL via Prisma
    const contact = await prisma.contactMessage.create({
      data: {
        name,
        email,
        message,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Agradecemos o seu contato! Sua mensagem foi enviada com sucesso e responderemos em breve.",
      contactId: contact.id
    });
  } catch (error) {
    console.error("Erro na rota /api/contact:", error);
    return NextResponse.json({ error: "Erro interno no servidor ao enviar mensagem." }, { status: 500 });
  }
}
