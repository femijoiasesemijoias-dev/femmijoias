import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credenciais",
      credentials: {
        email: { label: "E-mail ou Login", type: "text" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const inputEmail = credentials.email.trim().toLowerCase();
        const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
        // Remove barras invertidas acidentais caso o hash tenha sido colado com \$ na Vercel
        const adminHash = (process.env.ADMIN_PASSWORD_HASH ?? "")
          .trim()
          .replace(/\\\$/g, "$");

        // 1. Verifica credenciais do Administrador via variáveis de ambiente
        if (adminEmail && inputEmail === adminEmail && adminHash) {
          const isValidAdmin = bcrypt.compareSync(credentials.password, adminHash);
          if (isValidAdmin) {
            return {
              id: "admin",
              email: adminEmail,
              name: "Administrador FEMMI",
              role: "admin",
            };
          }
        }

        // 2. Verifica cliente cadastrado no banco PostgreSQL (tabela User)
        try {
          const user = await prisma.user.findUnique({
            where: { email: inputEmail },
          });

          if (!user || !user.password) {
            return null;
          }

          const isValidUser = await bcrypt.compare(
            credentials.password,
            user.password
          );
          if (!isValidUser) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name || "Cliente FEMMI",
            role: user.role === "ADMIN" ? "admin" : "client",
          };
        } catch (err) {
          console.error("[NextAuth] Erro ao consultar usuário no banco:", err);
          return null;
        }
      },
    }),
  ],

  secret: process.env.NEXTAUTH_SECRET,

  pages: {
    signIn: "/login",
    error: "/login",
  },

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 dias
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = token.role;
      }
      return session;
    },
  },
};
