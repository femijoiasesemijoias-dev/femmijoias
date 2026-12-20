import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;

    // Se não há token ou o role não é admin, bloqueia
    if (!token || token.role !== "admin") {
      // Rotas de API retornam 401 JSON
      if (req.nextUrl.pathname.startsWith("/api/admin")) {
        return NextResponse.json(
          { error: "Não autorizado. Acesso restrito a administradores." },
          { status: 401 }
        );
      }
      // Páginas redirecionam para login
      return NextResponse.redirect(new URL("/login", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      // Permite que o proxy seja acionado mesmo sem token (para fazer o check acima)
      authorized: () => true,
    },
  }
);

// Intercepta todas as rotas do admin (página e API)
export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
