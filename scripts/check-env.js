require("dotenv").config();
const hash = process.env.ADMIN_PASSWORD_HASH;
const email = process.env.ADMIN_EMAIL;
console.log("EMAIL lido:", email);
console.log("HASH lido:", hash);
console.log("HASH length:", hash ? hash.length : 0);

// Verifica se começa com $2b$ (formato bcrypt correto)
if (hash && hash.startsWith("$2b$")) {
  console.log("✅ Hash bcrypt parece válido");
} else {
  console.log("❌ Hash parece corrompido! Verifique o arquivo .env");
}
