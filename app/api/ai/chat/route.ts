import { NextResponse } from "next/server";
import { askAurea } from "@/ai/config";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { message, history: clientHistory, sessionId, currentPath } = await req.json();

    if (!message) {
      return NextResponse.json({ error: "Mensagem vazia." }, { status: 400 });
    }

    // ── Memória Longa: carrega histórico do banco se a sessão já existe ──
    // Isso evita perda de contexto após refresh e garante que o agente
    // "lembre" de tudo que foi conversado anteriormente.
    let history = clientHistory || [];

    if (sessionId) {
      try {
        const dbMessages = await prisma.chatMessage.findMany({
          where: { sessionId },
          orderBy: { createdAt: "asc" },
          take: 20, // Últimas 20 mensagens (~10 turnos de conversa)
        });

        if (dbMessages.length > 0) {
          history = dbMessages.map((m) => ({
            role: m.sender === "USER" ? "user" : "assistant",
            content: m.message,
          }));
        }
      } catch (historyErr) {
        console.warn("[Chat] Não foi possível carregar histórico do banco:", historyErr);
        // Continua com o history do cliente como fallback
      }
    }

    // Chama a consultora FEMMI (Gemini 2.5 Flash com contexto da página)
    const reply = await askAurea(message, history, currentPath);
    console.log(`[Chat API] Mensagem processada pelo agente: ${reply.agent}`);

    // ── Persistência no banco ──────────────────────────────────────────────
    let activeSessionId = sessionId;

    try {
      if (!activeSessionId) {
        // Cria uma nova sessão de chat se não houver
        const session = await prisma.chatSession.create({
          data: {
            title: message.substring(0, 30) + (message.length > 30 ? "..." : ""),
          },
        });
        activeSessionId = session.id;
      }

      // Salva a mensagem do usuário e a resposta da IA em paralelo
      await Promise.all([
        prisma.chatMessage.create({
          data: { sessionId: activeSessionId, sender: "USER", message },
        }),
        prisma.chatMessage.create({
          data: { sessionId: activeSessionId, sender: "AI", message: reply.text },
        }),
      ]);
    } catch (dbError) {
      console.error("[Chat] Erro ao persistir mensagens no banco:", dbError);
      // Não quebra a requisição — o chat continua mesmo sem persistência
    }

    return NextResponse.json({
      text: reply.text,
      reply: reply.text,
      product: reply.product,
      products: reply.products || (reply.product ? [reply.product] : []),
      sessionId: activeSessionId,
      agent: reply.agent,
    });
  } catch (error) {
    console.error("Erro na rota /api/ai/chat:", error);
    return NextResponse.json({ error: "Erro interno no servidor de chat." }, { status: 500 });
  }
}
