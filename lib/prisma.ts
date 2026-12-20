import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

/**
 * Suporta dois formatos de DATABASE_URL:
 * 1. postgres://... — conexão direta (dev local com prisma dev, ou Neon/Vercel Postgres em prod)
 * 2. prisma+postgres://... — protocolo Prisma com api_key (legado)
 */
function getPgConnectionString(url: string | undefined): string | undefined {
  if (!url) return url;

  // Conexão direta padrão — não precisa de decodificação
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    return url;
  }

  // Protocolo legado prisma+postgres:// — decodifica o api_key para extrair a URL real
  if (url.startsWith("prisma+postgres://")) {
    try {
      const urlObj = new URL(url);
      const apiKey = urlObj.searchParams.get("api_key");
      if (apiKey) {
        const decoded = JSON.parse(Buffer.from(apiKey, "base64").toString("utf-8"));
        if (decoded.databaseUrl) {
          return decoded.databaseUrl;
        }
      }
    } catch (e) {
      console.error("Erro ao decodificar api_key do Prisma Postgres:", e);
    }
  }

  return url;
}

const prismaClientSingleton = () => {
  const connectionString = getPgConnectionString(process.env.DATABASE_URL);
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma;

