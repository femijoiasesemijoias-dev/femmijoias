const bcrypt = require("bcryptjs");

// Testa o hash que está no .env.local
const hash = "$2b$12$Z76CjaZzNC/CnfiBDChg1eU2P5eHvEqQ5bO7O.r5rPUVHE83.WBqq";
const senha = "SuaSenhaAqui123";

const isValid = bcrypt.compareSync(senha, hash);
console.log("\n=========================================");
console.log("  Teste de Autenticação bcrypt");
console.log("=========================================");
console.log("Senha testada:", senha);
console.log("Hash:", hash);
console.log("Resultado bcrypt.compareSync:", isValid);
console.log(isValid ? "✅ Login funcionaria!" : "❌ Login falharia!");
console.log("=========================================\n");
