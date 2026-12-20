import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import "dotenv/config";

function getPgConnectionString(url: string | undefined): string | undefined {
  if (!url) return url;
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

const connectionString = getPgConnectionString(process.env.DATABASE_URL);
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Iniciando a semente do banco de dados...");

  // Limpa o banco antes de popular
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  // Cria a categoria de joias
  const category = await prisma.category.create({
    data: {
      name: "Semijoias Finas",
      slug: "semijoias-finas",
      description: "Coleção exclusiva de semijoias finas com banho em ouro 18k e ródio.",
    },
  });

  // Cria os 4 produtos do catálogo
  const productsData = [
    {
      name: "Anel Solitário Éden",
      price: 489.00,
      sku: "ring-eden",
      description: "Banhado em ouro 18k com acabamento polido e cravação artesanal de zircônias premium.",
      image: "/ring_gold.png",
    },
    {
      name: "Colar Esmeralda Imperial",
      price: 620.00,
      sku: "necklace-emerald",
      description: "Pingente gota lapidado em esmeralda sintética com corrente veneziana fina banhada a ouro.",
      image: "/necklace_emerald.png",
    },
    {
      name: "Brincos Pérola Celeste",
      price: 389.00,
      sku: "earrings-celeste",
      description: "Pérolas barrocas naturais selecionadas com pinos e sustentação em ouro 18k.",
      image: "/earrings_pearl.png",
    },
    {
      name: "Pulseira Elo Íris",
      price: 310.00,
      sku: "bracelet-iris",
      description: "Corrente minimalista texturizada com pingentes flutuantes banhados a ouro.",
      image: "/bracelet_minimal.png",
    },
  ];

  for (const item of productsData) {
    const product = await prisma.product.create({
      data: {
        name: item.name,
        price: item.price,
        sku: item.sku,
        description: item.description,
        categoryId: category.id,
        stock: 15,
      },
    });

    await prisma.productImage.create({
      data: {
        url: item.image,
        productId: product.id,
      },
    });
  }

  console.log("Banco de dados populado com sucesso!");
}

main()
  .catch((e) => {
    console.error("Erro ao popular o banco:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
