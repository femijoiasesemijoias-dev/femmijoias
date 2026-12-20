const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.chatMessage.deleteMany({});
  await prisma.chatSession.deleteMany({});
  console.log('Memória do chat (banco de dados) limpa com sucesso!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
