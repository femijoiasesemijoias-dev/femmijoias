import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return new NextResponse("Not found", { status: 404 });
    }

    const image = await prisma.productImage.findUnique({
      where: { id },
      select: { url: true },
    });

    if (!image?.url) {
      return new NextResponse("Image not found", { status: 404 });
    }

    const rawUrl = image.url.trim();

    // Se já for uma URL HTTP(S) externa, redireciona direto
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
      return NextResponse.redirect(rawUrl, 302);
    }

    // Decodifica data URI (data:image/webp;base64,...) em imagem binária real para Meta/Google
    const dataMatch = rawUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataMatch) {
      const mimeType = dataMatch[1];
      const buffer = Buffer.from(dataMatch[2], "base64");
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return new NextResponse("Unsupported image format", { status: 415 });
  } catch (error) {
    console.error("[GET /api/media/product-image] Erro:", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
