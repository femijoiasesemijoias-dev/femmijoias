// Script de teste do token Instagram
// Execute: node scripts/test-instagram.js

import { readFileSync } from "fs";
try {
  const env = readFileSync(".env", "utf-8");
  env.split("\n").forEach(line => {
    const match = line.match(/^(\w+)="?([^"]+)"?$/);
    if (match) process.env[match[1]] = match[2];
  });
} catch {}

const token = process.env.INSTAGRAM_ACCESS_TOKEN;

if (!token) {
  console.error("❌ INSTAGRAM_ACCESS_TOKEN não encontrado no .env");
  process.exit(1);
}

console.log(`\n🔍 Testando token: ${token.slice(0, 15)}...${token.slice(-6)}`);
console.log(`📏 Comprimento: ${token.length} caracteres\n`);

async function test() {
  // Teste 1: Verificar se o token é válido (endpoint /me)
  console.log("1️⃣  Testando endpoint /me (graph.instagram.com)...");
  const url1 = `https://graph.instagram.com/me?fields=id,username&access_token=${token}`;
  
  try {
    const res1 = await fetch(url1);
    const data1 = await res1.json();
    
    if (data1.error) {
      console.log(`❌ Erro: ${data1.error.message}`);
      console.log(`   Tipo: ${data1.error.type} | Código: ${data1.error.code}`);
      
      if (data1.error.code === 190) {
        console.log("\n💡 Token inválido ou expirado.");
        console.log("   Siga as instruções em docs/instagram-setup.md para gerar um novo.\n");
      }
    } else {
      console.log(`✅ Token válido!`);
      console.log(`   Usuário: @${data1.username}`);
      console.log(`   ID: ${data1.id}`);
      
      // Teste 2: Buscar posts
      console.log("\n2️⃣  Buscando posts...");
      const url2 = `https://graph.instagram.com/me/media?fields=id,media_type,permalink,timestamp&limit=4&access_token=${token}`;
      const res2 = await fetch(url2);
      const data2 = await res2.json();
      
      if (data2.error) {
        console.log(`❌ Erro ao buscar posts: ${data2.error.message}`);
      } else {
        console.log(`✅ ${data2.data?.length ?? 0} post(s) encontrado(s)!\n`);
        data2.data?.forEach((p, i) => {
          console.log(`   [${i+1}] ${p.media_type} — ${p.permalink}`);
        });
      }
    }
  } catch (err) {
    console.error("❌ Erro de rede:", err.message);
  }
}



test();
