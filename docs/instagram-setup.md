# Como Obter o Token do Instagram (Gratuito)

> Tempo estimado: **20–30 minutos** | Custo: **R$ 0,00**

---

## O que você vai precisar

- Perfil do Instagram **Business** ou **Creator** (gratuito)
- Página do Facebook conectada ao Instagram (gratuita)
- Conta em [developers.facebook.com](https://developers.facebook.com) (gratuita)

> **Atenção**: A Instagram Basic Display API foi descontinuada em 2024. O método correto agora é via **Instagram Graph API**, que exige conta Business ou Creator.

---

## Passo 1 — Converter o perfil para Business/Creator

1. Abra o Instagram → **Configurações** → **Tipo de conta**
2. Selecione **Conta Profissional** → escolha **Empresa** (Business)
3. Conecte a uma **Página do Facebook** (crie uma grátis se não tiver)

---

## Passo 2 — Criar o App no Meta Developers

1. Acesse [developers.facebook.com](https://developers.facebook.com)
2. Clique em **"Meus Apps"** → **"Criar App"**
3. Selecione o tipo: **"Outros"** → **"Avançar"**
4. Tipo de app: **"Business"** → **"Avançar"**
5. Dê um nome (ex: "FEMMI Joias Site") → **"Criar App"**

---

## Passo 3 — Adicionar o Produto Instagram

1. No painel do app, clique em **"Adicionar produto"**
2. Encontre **"Instagram Graph API"** → clique em **"Configurar"**

---

## Passo 4 — Gerar o Token de Acesso

### Método mais rápido: Graph API Explorer

1. Acesse: [developers.facebook.com/tools/explorer](https://developers.facebook.com/tools/explorer)
2. Selecione seu app recém-criado no dropdown
3. Clique em **"Gerar token de acesso"** → autorize com sua conta
4. Em **Permissões**, adicione:
   - `instagram_basic`
   - `instagram_content_publish` (opcional, mas recomendado)
   - `pages_show_list`
5. Clique em **"Gerar token de acesso"** → copie o token gerado

### Transformar em Token de Longa Duração (60 dias)

O token gerado acima dura apenas **1 hora**. Para converter em token de 60 dias, abra o terminal e execute:

```bash
curl -X GET "https://graph.facebook.com/v19.0/oauth/access_token?grant_type=fb_exchange_token&client_id=SEU_APP_ID&client_secret=SEU_APP_SECRET&fb_exchange_token=SEU_TOKEN_CURTO"
```

Substitua:
- `SEU_APP_ID` → ID do app (painel do Meta Developers → Configurações → Básico)
- `SEU_APP_SECRET` → Chave secreta do app (mesmo local)
- `SEU_TOKEN_CURTO` → Token gerado no passo anterior

A resposta terá `access_token` — esse é o **token de longa duração (60 dias)**.

---

## Passo 5 — Configurar no .env

Abra o arquivo `.env` e adicione:

```env
INSTAGRAM_ACCESS_TOKEN="SEU_TOKEN_LONGA_DURACAO_AQUI"
```

Para produção, adicione na Vercel:
- Dashboard → Settings → Environment Variables
- Nome: `INSTAGRAM_ACCESS_TOKEN`
- Valor: seu token

---

## Passo 6 — Renovar o Token (a cada 60 dias)

O token expira em 60 dias. Para renovar **antes de expirar**, execute:

```bash
curl -X GET "https://graph.facebook.com/v19.0/oauth/access_token?grant_type=ig_refresh_token&access_token=SEU_TOKEN_ATUAL"
```

> **Dica automática**: Você pode criar um cron job mensal que renova o token automaticamente. Fale com o desenvolvedor para implementar isso.

---

## Passo 7 — Testar a integração

Acesse o site localmente e veja se os posts aparecem:

```bash
# No diretório do projeto:
npm run dev

# Em outro terminal, teste a rota:
curl http://localhost:3000/api/instagram
```

Se os posts aparecerem no JSON, a configuração está correta!

---

## Verificação rápida no browser

Acesse: `https://femmijoias.com.br/api/instagram`

Se retornar `"configured": true` e um array de posts, está funcionando.

---

## Solução de Problemas

| Erro | Causa | Solução |
|---|---|---|
| `configured: false` | Token não configurado | Adicionar `INSTAGRAM_ACCESS_TOKEN` no .env |
| `token_expired` | Token de 60 dias expirou | Gerar novo token (Passo 4) |
| Posts vazios | Conta não é Business | Converter para Business (Passo 1) |
| `OAuthException` | Permissão faltando | Adicionar `instagram_basic` no Explorer |

---

## Custo

**R$ 0,00** — A Instagram Graph API é gratuita para exibição de posts do próprio perfil. Não há limite de requisições relevante para um e-commerce de baixo volume.
