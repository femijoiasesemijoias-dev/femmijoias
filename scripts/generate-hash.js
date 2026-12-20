const bcrypt = require("bcryptjs");

const senha = process.argv[2] || "admin123";
const hash = bcrypt.hashSync(senha, 12);

console.log("\n=========================================");
console.log("  FEMMI — Gerador de Hash de Senha Admin");
console.log("=========================================");
console.log("\nSenha fornecida :", senha);
console.log("Hash bcrypt     :", hash);
console.log("\n⚠️  IMPORTANTE: No arquivo .env.local, escape os cifrões ($) com barra invertida!");
console.log("Copie exatamente a linha abaixo para o seu .env.local:");
console.log(`ADMIN_PASSWORD_HASH="${hash.replace(/\$/g, "\\$")}"`);
console.log("=========================================\n");
