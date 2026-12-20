# Plano de Implementação: Plataforma E-commerce Premium com IA e Automação

Este plano atualizado incorpora os recursos avançados de Inteligência Artificial, automação de funil de vendas, integrações de marketing/redes sociais e as tecnologias associadas ao novo projeto no diretório `c:\Users\rapha\Documents\SITE`.

---

## User Review Required

> [!IMPORTANT]
> Por favor, avalie a distribuição da estrutura de diretórios e o modelo de integração de IA propostos abaixo.

### 1. Organização do Roteamento Next.js (App Router)
* **Estrutura Proposta:** Para que o roteador do Next.js funcione adequadamente, as pastas de interface e endpoints (`admin` e `api`) ficarão dentro do diretório `/app`. As pastas utilitárias (`ai/`, `automation/`, `integrations/`, `analytics/`, `lib/`, `prisma/`, `components/`) ficarão no nível da raiz de `/SITE`.
* *Essa distribuição faz sentido para você para manter o padrão do Next.js App Router?*

### 2. Integração com IA (OpenAI / LangChain)
* Para o **Chat Inteligente** e **Sistema de Recomendação**, utilizaremos a API da OpenAI.
* O histórico de interações e as preferências do usuário para recomendações inteligentes serão persistidos no banco de dados (PostgreSQL) para que a IA possa acessar os dados via Prisma de maneira contextualizada.
* *Para a fase inicial de desenvolvimento, configuraremos as rotas da OpenAI com chaves mockadas/ambientadas para que o sistema funcione localmente antes de necessitar da chave de API real.*

---

## Estrutura do Projeto Atualizada

```txt
SITE/
├── app/                        # Next.js App Router (Roteamento de Páginas e APIs)
│   ├── (shop)/                 # Rotas públicas do e-commerce
│   ├── admin/                  # Painel Administrativo (Rotas e Dashboard)
│   ├── api/                    # Endpoints da API (checkout, admin, ai, automation)
│   │   ├── ai/                 # Endpoints do chatbot e recomendador
│   │   ├── checkout/           # Endpoints do Stripe/Mercado Pago
│   │   └── webhooks/           # Webhooks para integrações de pagamento/redes sociais
│   ├── layout.tsx              # Layout raiz (Google Fonts, Tailwind, Scripts de Analytics)
│   └── page.tsx                # Landing Page pública premium
├── components/                 # Componentes React (Navbar, Carrosséis, Chatbot UI, etc.)
├── ai/                         # Serviços e prompts da IA (LangChain, OpenAI Agents)
│   ├── config.ts               # Inicialização da OpenAI/LangChain
│   └── recommenders.ts         # Algoritmos de recomendação de produtos com IA
├── automation/                 # Serviços de automação de marketing (fluxos de e-mail/WhatsApp)
│   ├── email.ts                # Automações de e-mail
│   └── whatsapp.ts             # Funil de recuperação via WhatsApp
├── integrations/               # Conexões externas (Instagram Graph, Stripe, Mercado Pago)
│   ├── instagram.ts
│   └── payments.ts
├── analytics/                  # Configurações e scripts de Tracking (Meta Pixel, Google Tag Manager)
│   ├── pixel.ts
│   └── gtm.ts
├── prisma/                     # Configurações do Prisma ORM e Schema
│   └── schema.prisma
├── public/                     # Mídias e Assets
├── styles/                     # CSS Global e customizações do Tailwind
├── lib/                        # Utilitários compartilhados (Prisma Client, Helpers)
└── database/                   # Scripts de seed e migrações locais
```

---

## Detalhamento das Tecnologias do Projeto

* **IA & LangChain:** Implementaremos agentes usando `langchain` e `openai` para responder dúvidas sobre estoque, formas de pagamento, sugestões baseadas no histórico de navegação e cupons inteligentes.
* **Automação de Marketing:** Módulos que escutam gatilhos de banco de dados (ex: pedido pendente há mais de 2 horas) e disparam webhooks para recuperação via WhatsApp/E-mail.
* **Analytics/Marketing:** Componente de rastreamento no layout raiz que inicializa o Meta Pixel, TikTok Pixel e Google Tag Manager dinamicamente.
* **ORM e Banco:** Schema com tabelas de `AnalyticsLog` e `AbandonedCart` para alimentar a IA analítica.

---

## Plano de Execução

### Fase 1: Setup do Projeto e Inicialização
1. Criar a estrutura do Next.js via `npx.cmd create-next-app@latest` no diretório `SITE/` com suporte a Tailwind e TypeScript.
2. Instalar as dependências de IA, banco e design:
   `npm i prisma @prisma/client lucide-react framer-motion openai langchain @langchain/openai @langchain/core next-auth dotenv`
3. Criar os diretórios principais (`/ai`, `/automation`, `/integrations`, `/analytics`).

### Fase 2: Banco de Dados e Modelagem de IA/Automação
1. Desenhar o schema do Prisma contendo:
   - `User` (com permissões de admin/cliente)
   - `Product` e `Category` (semijoias, fotos, estoque, relevância)
   - `Order` e `OrderItem` (rastreamento de vendas)
   - `AbandonedCart` (para funil de recuperação de IA)
   - `ChatSession` (histórico de chat com IA)
2. Inicializar o cliente Prisma em `lib/prisma.ts`.

### Fase 3: Layout UI Premium e Componentes
1. Configurar tipografia (Playfair Display + Inter) e paleta luxuosa.
2. Criar a página inicial responsiva com banners modernos, feed do Instagram simulado e vitrine dinâmica.
3. Criar o **Chatbot Flutuante Premium** (UI interativa de IA com micro-animações).

### Fase 4: Integração dos Serviços de IA e Endpoints
1. Criar o endpoint de recomendação de produtos (`/api/ai/recommend`).
2. Criar o endpoint do chatbot interativo (`/api/ai/chat`) integrado com LangChain e histórico do cliente.
3. Implementar lógica de cupons e descontos automáticos gerados por IA.

### Fase 5: Integração de Analytics e Gateways de Pagamento
1. Adicionar scripts de pixel e tracking no layout do Next.js.
2. Criar mock de checkout transparente e integrações de webhook estruturadas.

---

## Plano de Verificação

### Testes de Fluxo
- Verificar a responsividade mobile e desktop.
- Simular uma conversa com o chatbot de IA (recebendo sugestões reais baseadas no estoque).
- Simular disparo de automação de carrinho abandonado.
