# PUBLI-BUS

Sistema web **full-stack** para gerenciamento e divulgação de publicidade em
transporte coletivo: anunciantes, empresas, ônibus, espaços publicitários,
campanhas, mídias, tablets de exibição, métricas e relatórios, com API REST
própria, autenticação JWT e controle de acesso por papel.

> **Status: em desenvolvimento.** O backend está implementado e coberto por
> testes smoke automatizados rodando contra um PostgreSQL real. Ainda **não há
> demo pública nem deploy de produção confirmados** (ver
> [Status e limitações](#status-e-limitações-conhecidas)).

---

## Sobre o projeto

O **PUBLI-BUS** conecta anunciantes aos espaços publicitários disponíveis em
veículos de transporte coletivo. A plataforma organiza o ciclo completo da
publicidade embarcada:

- cadastro de **empresas e anunciantes**;
- cadastro de **ônibus** e dos **espaços publicitários** de cada veículo
  (lateral externa, traseira, painel interno etc., com preço e status);
- criação de **campanhas** com período, orçamento, ônibus/espaços vinculados e
  **mídias** (imagem/vídeo) enviadas por upload;
- **tablets** instalados nos ônibus que exibem as campanhas ativas em tela
  cheia (página *Player*, com cache para funcionar offline) e registram
  **impressões** de exibição;
- **dashboard, métricas e relatórios** a partir das impressões registradas.

É um projeto de portfólio e laboratório de engenharia de software, construído
para evoluir em direção a uma solução real de mídia out-of-home em transporte
coletivo.

## Funcionalidades implementadas

### Autenticação e acesso

- Registro, login e perfil (`/auth/register`, `/auth/login`, `/auth/me`)
  com senha em hash **bcrypt** e sessão **JWT**
- Verificação de e-mail por código **OTP** de 6 dígitos
  (`/auth/verify-otp`, `/auth/resend-otp`)
- Recuperação de senha com token de uso único e expiração
  (`/auth/forgot-password`, `/auth/reset-password`)
- **RBAC** por papel: `ADMIN`, `OPERATOR` e `ADVERTISER`, aplicado nas rotas
  da API (anunciante só enxerga os próprios dados)
- Rate limiting global e mais rígido nas rotas de autenticação/OTP
- Planos `FREE` / `PLUS` / `PRO` com limites de anunciantes, campanhas e
  tablets definidos no backend

### Gestão (API REST + telas)

- **Empresas e anunciantes**: cadastro e edição (tela *Anunciantes*)
- **Ônibus**: cadastro com código, placa, modelo, linha e status
  (`ACTIVE` / `MAINTENANCE` / `INACTIVE`)
- **Espaços publicitários**: tipo, preço e status
  (`AVAILABLE` / `OCCUPIED` / `MAINTENANCE`); ao ativar uma campanha, os
  espaços vinculados passam a `OCCUPIED`
- **Campanhas**: criação/edição, vínculo com ônibus e espaços, e transições
  de status (`DRAFT` → `SCHEDULED` → `ACTIVE` → `PAUSED` / `FINISHED` /
  `CANCELLED`) (tela *Campanhas*)
- **Mídias**: upload com validação de tipo e tamanho (JPEG, PNG, WebP e
  MP4), via Multer + camada de storage (disco local em dev ou Supabase
  Storage)
- **Tablets**: cadastro, status (`ONLINE` / `OFFLINE` / `MAINTENANCE`) e
  último contato (`lastSeenAt`) (tela *Tablets*)
- **Player**: página de exibição em tela cheia para o tablet do ônibus:
  reproduz as mídias das campanhas ativas/agendadas dentro do período, com
  controles, relógio, indicador de conexão e cache de mídia (Cache API +
  `localStorage`) para continuar exibindo offline
- **Impressões**: registro de cada exibição (campanha + tablet + duração),
  que alimenta as métricas e atualiza o tablet para `ONLINE`
- **Dashboard**: indicadores agregados a partir dos dados reais do banco,
  escopados por papel (tela inicial)
- **Métricas e relatórios**: impressões por campanha, ônibus, tablet e
  período, com filtros e série diária

### Interface

- React com rotas protegidas (login, registro, esqueci/redefinir senha,
  dashboard, anunciantes, campanhas, tablets, perfil, configurações e central
  de ajuda)
- Tema claro/escuro, componentes acessíveis (Radix UI), animações com Framer
  Motion e ícones Lucide
- Cliente HTTP centralizado (`src/services/api.js`) com mapeamento
  snake_case ⇄ camelCase; `src/API/localClient.js` adapta a interface das
  telas para a API. O `localStorage` guarda apenas token/sessão e o cache do
  Player

## Arquitetura

```text
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Frontend (raiz do repo)    │  HTTP  │  Backend (backend/)          │
│  React 18 + Vite 6          │ ─────► │  Node.js + Express 4         │
│  Tailwind CSS 3 + Radix UI  │  /api  │  JWT + bcrypt + Zod          │
│  React Router + React Query │        │  Helmet + CORS + rate limit  │
└─────────────────────────────┘        └──────────────┬───────────────┘
                                                      │ Prisma 5
                                               ┌──────▼───────┐
                                               │  PostgreSQL  │
                                               └──────────────┘
        Uploads: Multer → storageService → disco local (dev)
                                        └► Supabase Storage (opcional)
```

Em desenvolvimento, o Vite faz proxy de `/api` e `/uploads` para o backend,
então não há problema de CORS localmente.

### Modelo de dados (Prisma)

`User` (papel + plano) · `AuthCode` (OTP/reset) · `Company` · `Advertiser` ·
`Bus` · `AdvertisingSpace` · `Campaign` · `CampaignBus` · `CampaignSpace` ·
`Media` · `Tablet` · `Impression`, com migrations versionadas em
`backend/prisma/migrations/`.

## Stack

| Camada          | Tecnologias                                                                 |
|-----------------|-----------------------------------------------------------------------------|
| Frontend        | React 18, Vite 6, Tailwind CSS 3, React Router 6, TanStack Query 5, Radix UI, Framer Motion, Lucide React, Zod |
| API REST        | Node.js, Express 4, Helmet, CORS, express-rate-limit                        |
| Autenticação    | JWT (`jsonwebtoken`) + `bcryptjs`, códigos OTP com hash no banco            |
| Validação       | Zod (payloads das rotas e variáveis de ambiente)                            |
| Banco de dados  | PostgreSQL via Prisma 5 (schema, migrations e seed)                         |
| Uploads         | Multer (memória) + `storageService` (local ou Supabase Storage)             |
| Testes          | Smoke test próprio com PostgreSQL embarcado (`embedded-postgres`)           |
| Ferramentas     | ESLint 9, PostCSS, Git/GitHub                                               |

## Estrutura do projeto

```text
PUBLI-BUS/
├── src/                        # frontend React (raiz do repositório)
│   ├── API/localClient.js      # adaptador consumido pelas telas
│   ├── services/api.js         # cliente HTTP centralizado da REST API
│   ├── components/             # Layout, ProtectedRoute, ui/ (Radix) etc.
│   ├── pages/                  # Home, Advertisers, Campaigns, Tablets,
│   │                           # Player, Login, Register, Profile...
│   ├── lib/  hooks/  utils/  config/
│   └── main.jsx / App.jsx      # rotas da aplicação
├── index.html
├── package.json                # scripts do frontend
├── vite.config.js              # alias @/ e proxy /api + /uploads
├── tailwind.config.js
├── vercel.json                 # rewrite de SPA (fallback p/ index.html)
├── docker-compose.yml          # banco + API + frontend com um comando
├── Dockerfile / nginx.conf     # build do frontend servido pelo nginx
├── .env.example                # variáveis do compose, sem segredos reais
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # modelos PostgreSQL
│   │   ├── migrations/         # migrations versionadas
│   │   └── seed.js             # dados de desenvolvimento
│   ├── scripts/
│   │   ├── dev-db.mjs          # PostgreSQL local embarcado (dev)
│   │   ├── smoke-test.mjs      # suíte de testes da API
│   │   └── integrity-check.mjs
│   ├── src/
│   │   ├── config/             # env (Zod), Prisma, limites de plano
│   │   ├── controllers/
│   │   ├── routes/             # rotas *Routes.js montadas em routes/index.js
│   │   ├── services/           # regras de negócio + storage/e-mail
│   │   ├── middlewares/        # auth JWT, RBAC, validação, upload, rate limit
│   │   ├── utils/
│   │   ├── app.js              # Express: Helmet, CORS, /uploads, /api
│   │   └── server.js
│   ├── package.json            # scripts do backend
│   ├── Dockerfile              # imagem da API (migrations ao iniciar)
│   ├── .env.example            # variáveis da API fora do Docker
│   └── README.md               # detalhes do backend
│
└── README.md
```

> Nota de manutenção: em `backend/src/routes`, `services`, `middlewares` e
> `utils` coexistem alguns arquivos com nomenclatura antiga (ex.:
> `routes/auth.js` ao lado de `routes/authRoutes.js`). O ponto de entrada
> (`routes/index.js`) usa os arquivos `*Routes.js`; os demais são legado a
> remover.

## Como rodar localmente

Pré-requisitos: **Node.js 18+** e npm. PostgreSQL instalado é opcional (há um
modo com banco embarcado para desenvolvimento).

### Como rodar com Docker (do zero)

Pré-requisito: Docker com o plugin Compose. Na raiz do repositório:

```bash
cp .env.example .env   # ajuste o JWT_SECRET dentro do .env
docker compose up --build
```

Isso sobe três serviços: PostgreSQL (`db`, porta 5432), API (`api`, porta
4000, aplicando as migrations versionadas ao iniciar) e frontend (`web`,
porta 5173, servido pelo nginx com `/api` e `/uploads` repassados para a
API). Confira com `GET http://localhost:4000/api/health` e abra
`http://localhost:5173`.

Para popular os dados de desenvolvimento (usuários e exemplos do seed),
rode uma vez, com os serviços no ar:

```bash
docker compose exec api npm run seed
```

As credenciais criadas são as da seção
[Credenciais de desenvolvimento](#credenciais-de-desenvolvimento-seed),
apenas para uso local. Para parar tudo: `docker compose down`. Os dados do
banco e os uploads ficam nos volumes `publibus-db` e `publibus-uploads`;
`docker compose down -v` apaga esses volumes e volta ao zero.

Sem Docker, o caminho manual é o abaixo.

### 1. Backend

```bash
cd backend
npm install
```

Crie o arquivo `backend/.env` (ele não é versionado) a partir do exemplo
versionado, que já combina com o banco do `docker compose up db`:

```bash
cp backend/.env.example backend/.env   # ajuste o JWT_SECRET dentro do .env
```

`JWT_SECRET` precisa ter pelo menos 16 caracteres. As demais variáveis são
opcionais e têm padrões de desenvolvimento, ver
[Variáveis de ambiente](#variáveis-de-ambiente).

**Opção A, sem PostgreSQL instalado (recomendado para testar):**

```bash
npm run db:dev:init   # sobe um PostgreSQL real local (embarcado),
                      # aplica as migrations e roda o seed
npm run dev           # em outro terminal: API em http://localhost:4000
```

**Opção B, com o seu PostgreSQL:**

```bash
# aponte DATABASE_URL no .env para o seu banco e então:
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev           # API em http://localhost:4000
```

Confira com `GET http://localhost:4000/api/health`.

### 2. Frontend

Em outro terminal, na raiz do repositório:

```bash
npm install
npm run dev           # http://localhost:5173
```

### Credenciais de desenvolvimento (seed)

Criadas pelo seed **apenas para desenvolvimento local**: nunca use em
produção:

```text
admin@publibus.dev      / admin123      (ADMIN)
operator@publibus.dev   / operator123   (OPERATOR)
anunciante@publibus.dev / anunciante123 (ADVERTISER)
```

O seed também cria empresas, ônibus, espaços, campanhas e tablets de exemplo
(marcados como DEV).

Em modo de desenvolvimento, os códigos OTP e links de recuperação de senha
são impressos no console do backend (não há provedor de e-mail configurado).

## Variáveis de ambiente

Apenas os nomes, valores reais nunca devem ser commitados. O backend valida
todas com Zod na inicialização (`backend/src/config/env.js`) e encerra com
erro se algo obrigatório estiver faltando ou inválido.

**Backend (`backend/.env`)**

| Variável                    | Obrigatória | Para quê                                              |
|-----------------------------|-------------|-------------------------------------------------------|
| `DATABASE_URL`              | Sim         | Conexão do Prisma com o PostgreSQL                    |
| `JWT_SECRET`                | Sim         | Assinatura dos tokens JWT (mín. 16 caracteres)        |
| `NODE_ENV`                  | Não         | `development`, `test` ou `production`                 |
| `PORT`                      | Não         | Porta da API                                          |
| `JWT_EXPIRES_IN`            | Não         | Validade do token JWT                                 |
| `FRONTEND_URL`              | Não         | Origens permitidas no CORS (separadas por vírgula)    |
| `API_URL`                   | Não         | URL pública da API (monta as URLs de upload local)    |
| `MAX_FILE_SIZE_MB`          | Não         | Tamanho máximo de upload de mídia                     |
| `STORAGE_DRIVER`            | Não         | `local` (disco) ou `supabase`                         |
| `SUPABASE_URL`              | Se Supabase | URL do projeto Supabase                               |
| `SUPABASE_SERVICE_ROLE_KEY` | Se Supabase | Chave de serviço do Supabase Storage                  |
| `SUPABASE_BUCKET`           | Não         | Bucket das mídias no Supabase Storage                 |
| `RATE_LIMIT_MAX`            | Não         | Limite geral de requisições                           |
| `RATE_LIMIT_AUTH_MAX`       | Não         | Limite nas rotas de autenticação                      |
| `RATE_LIMIT_OTP_MAX`        | Não         | Limite nas rotas de OTP                               |
| `AUTH_DEV_MODE`             | Não         | Em dev, expõe OTP/link de reset no console/resposta; deve ficar desligado em produção |

**Frontend (`.env` na raiz, opcional em dev)**

| Variável              | Para quê                                                                 |
|-----------------------|--------------------------------------------------------------------------|
| `VITE_API_URL`        | URL da API em produção; em dev, o padrão usa o proxy `/api` do Vite      |
| `VITE_DEV_API_TARGET` | Alvo do proxy de desenvolvimento do Vite (padrão: backend local)         |

## Scripts

**Frontend (raiz)**

| Comando             | O que faz                                  |
|---------------------|--------------------------------------------|
| `npm run dev`       | Servidor de desenvolvimento (Vite)         |
| `npm run build`     | Build de produção                          |
| `npm run preview`   | Pré-visualiza o build                      |
| `npm run lint`      | ESLint                                     |
| `npm run lint:fix`  | ESLint com correção automática             |
| `npm run typecheck` | Checagem de tipos via `jsconfig.json`      |

**Backend (`backend/`)**

| Comando                   | O que faz                                              |
|---------------------------|--------------------------------------------------------|
| `npm run dev`             | API com reload automático (`node --watch`)             |
| `npm start`               | API em modo normal                                     |
| `npm run db:dev`          | PostgreSQL embarcado de desenvolvimento                |
| `npm run db:dev:init`     | Banco embarcado + migrations + seed                    |
| `npm run prisma:generate` | Gera o Prisma Client                                   |
| `npm run prisma:migrate`  | Cria/aplica migrations em dev                          |
| `npm run prisma:deploy`   | Aplica migrations em produção                          |
| `npm run prisma:studio`   | Interface visual do banco                              |
| `npm run seed`            | Popula dados de desenvolvimento                        |
| `npm run test:smoke`      | Testes automatizados da API (ver abaixo)               |
| `npm test`                | Testes das regras de disponibilidade de espaços        |

## Testes

```bash
cd backend
npm run test:smoke
```

O smoke test sobe um **PostgreSQL real temporário** (embarcado), aplica as
migrations, roda o seed e valida os principais fluxos da API com dezenas de
verificações: health check, login dos três papéis, RBAC (403 para quem não
tem permissão), CRUD de ônibus/tablets/espaços/anunciantes/campanhas,
transição de status ocupando o espaço, impressões e métricas, dashboard
escopado por anunciante, isolamento entre anunciantes, upload válido e
inválido, e o ciclo completo de recuperação de senha (token de uso único,
expirado e inválido).

## Disponibilidade de espaços

Comecei a reformulação do PUBLI-BUS pela operação de mídia embarcada. Nesta
primeira fase, cada espaço publicitário tem calendário de disponibilidade e
bloqueio de conflito de reserva:

- Campanha agendada, ativa ou pausada reserva o espaço no período dela.
  Outra campanha no mesmo espaço e período cruzado recebe erro 409 com o
  nome do espaço e da campanha que já ocupa.
- Rascunho, campanha encerrada e cancelada não bloqueiam o espaço.
- Espaço ou ônibus em manutenção não aceita reserva.
- Reserva exige data de início e de fim, com fim a partir do início.
- `GET /api/advertising-spaces/:id/availability?from=2027-02-01&to=2027-02-28`
  devolve as reservas e o calendário dia a dia: livre, reservado, ocupado
  ou manutenção. Sem `from` e `to`, mostra os próximos 30 dias.

As regras ficam em `backend/src/services/availability.js`, com testes em
`backend/src/services/availability.test.js` (`cd backend && npm test`).

## Aprovação de arte

Nada entra no ônibus sem aprovação. Toda mídia nasce pendente e o operador
aprova, pede ajuste ou rejeita, com motivo obrigatório quando a arte não é
aprovada:

- `GET /api/media/pending-reviews` lista a fila de artes aguardando revisão
  (operador e administrador).
- `PATCH /api/media/:id/review` registra a decisão: `APPROVED`,
  `CHANGES_REQUESTED` ou `REJECTED`, com `reason` quando não aprova.
- `GET /api/media/:id/reviews` mostra o histórico completo: envio, pedidos
  de ajuste, rejeição e aprovação, com quem decidiu e quando.
- Campanha só agenda ou ativa com pelo menos uma arte aprovada. Sem arte
  aprovada, a API responde 409 e a campanha continua em rascunho.
- Trocar o arquivo da arte volta a mídia para pendente e registra novo envio
  no histórico. Aprovação antiga não vale para arte nova.
- O Player só exibe campanha com arte aprovada.
- Mídias que já existiam antes desta fase ficaram pendentes de propósito:
  nenhuma arte antiga foi aprovada retroativamente sem revisão.

As regras ficam em `backend/src/services/mediaApproval.js`, com testes em
`backend/src/services/mediaApproval.test.js` (`cd backend && npm test`). A
tela de campanhas mostra o selo de aprovação, o motivo registrado e os botões
de aprovar, pedir ajuste e rejeitar.

## Playlist do tablet

Cada tablet toca a playlist do ônibus dele, na ordem, só com o que pode
entrar no ar:

- `GET /api/tablets/:id/playlist` devolve os itens ordenados das campanhas
  ligadas ao ônibus do tablet, direto ou pelo espaço publicitário, que
  estejam agendadas ou ativas, dentro do período, dentro da janela de
  horário e com arte aprovada. Cada arte aprovada vira um item, com a
  duração dela ou a da campanha, e a resposta traz a duração total do ciclo.
- A campanha pode ter janela de horário opcional: `displayStartTime` e
  `displayEndTime` em `HH:MM` no fuso America/Sao_Paulo e
  `displayWeekdays` com os dias em que a janela abre (0 domingo até 6
  sábado, vazio é todo dia). Sem janela, toca o dia todo. Janela que cruza
  a meia-noite, como 22:00 até 02:00, pertence ao dia em que abriu e o fim
  é exclusivo. Janela incompleta ou com início igual ao fim recebe 422.
- `?at=` em ISO confere a playlist de outro horário sem marcar o tablet
  como visto. Sem `at`, sincronizar atualiza o último contato do tablet.
- Tablet em manutenção ou sem ônibus devolve playlist vazia.
- O Player aplica a mesma janela, reavalia a cada minuto e guarda as
  campanhas no cache: uma janela que abre depois entra sozinha, mesmo
  offline.

As regras ficam em `backend/src/services/playlist.js`, com testes em
`backend/src/services/playlist.test.js` (`cd backend && npm test`).

## Prova de exibição e painel de operação

A prova que o anúncio rodou sai das impressões registradas:

- `GET /api/reports/proof-of-play` devolve cada exibição com campanha,
  tablet, ônibus, linha, horário e duração, resumida por dia, linha,
  ônibus, tablet e campanha no fuso America/Sao_Paulo. Aceita
  `campaignId`, `startDate` e `endDate`. Anunciante só enxerga as
  próprias campanhas.
- Com `format=csv`, a mesma prova baixa em CSV com ponto e vírgula,
  horário local e célula protegida para não virar fórmula na planilha.
  A exportação tem teto de 10000 exibições e avisa quando corta.
- `GET /api/dashboard/operations`, só operador e administrador, mostra
  tablets online, offline e em manutenção pelo último contato (sem
  contato há mais de 15 minutos conta como offline), campanhas que
  começam e terminam nos próximos 7 dias, espaços livres para vender e
  artes aguardando revisão. A tela inicial mostra esse painel para quem
  opera.

As regras ficam em `backend/src/services/proofOfPlay.js`, com testes em
`backend/src/services/proofOfPlay.test.js` (`cd backend && npm test`).

## API (resumo)

Base: `/api`. Tudo exige JWT, exceto health check e as rotas de
autenticação.

| Grupo                 | Rotas principais                                             |
|-----------------------|--------------------------------------------------------------|
| Health                | `GET /health`                                                |
| Autenticação          | `POST /auth/register`, `/auth/login`, `GET/PATCH /auth/me`, `POST /auth/verify-otp`, `/auth/resend-otp`, `/auth/forgot-password`, `/auth/reset-password` |
| Usuários              | `/users`                                                     |
| Empresas              | `/companies`                                                 |
| Anunciantes           | `/advertisers`                                               |
| Ônibus                | `/buses`                                                     |
| Espaços publicitários | `/advertising-spaces`                                        |
| Campanhas             | `/campaigns`, `PATCH /campaigns/:id/status`, `/campaigns/:id/media` |
| Tablets               | `/tablets`                                                   |
| Impressões            | `/impressions`                                               |
| Métricas              | `/metrics` (por campanha/ônibus/tablet/período)              |
| Dashboard             | `/dashboard`                                                 |
| Relatórios            | `/reports` (campanhas, campanha, anunciante, com filtros)    |
| Mídias/uploads        | `/media`, `/uploads`                                         |

## Status e limitações conhecidas

**Em desenvolvimento ativo.** Implementado e testado localmente: API completa
com RBAC, campanhas/mídias/tablets/impressões, métricas/relatórios, Player
com cache offline e testes smoke.

Ainda **não** está pronto / não confirmado:

- [ ] **Deploy de produção** (backend e frontend) e demo pública, o
      `vercel.json` de SPA existe, mas não há URL pública confirmada
- [ ] **Envio real de e-mails**: em dev, OTP e link de reset vão para o
      console; em produção, sem provedor configurado, o serviço de e-mail
      responde 503 em vez de fingir o envio
- [ ] **Pagamentos**: planos e limites existem, mas a cobrança não está
      integrada (a tela de upgrade apenas informa que o pagamento online
      será integrado; nenhum gateway está conectado)
- [ ] **Storage definitivo validado em produção**: o driver Supabase está
      implementado atrás da `storageService`, mas o padrão é disco local e o
      caminho Supabase ainda não foi validado em ambiente real
- [ ] Limpeza dos arquivos legados duplicados no backend (ver nota na
      estrutura)

## Segurança e privacidade

- Modo de desenvolvimento da autenticação nunca é ligado em produção: OTP e
  link de redefinição não saem na resposta nem no log, e o seed de
  desenvolvimento é recusado com `NODE_ENV=production`.
- Trocar a senha revoga as sessões anteriores (`tokenVersion`, migration
  `20270102120000_token_version`). Operador não promove usuários nem troca
  e-mail ou senha de outra conta, e prova de exibição só é registrada por
  operador ou administrador, com arte aprovada.
- Upload confere a assinatura real do arquivo, paginação tem teto e as
  respostas da API não são cacheadas.
- Política de Privacidade em `/privacidade` e Termos de Uso em `/termos`.
  No perfil, o usuário exporta os próprios dados e exclui a própria conta.
- Reporte de vulnerabilidade e limites conhecidos em `SECURITY.md`.

## Documentação complementar

A raiz do repositório contém documentos de acompanhamento do desenvolvimento
(`SETUP_LOCAL.md`, `INTEGRATION_GUIDE.md`, `BACKEND_STATUS.md`,
`FINAL_STATUS.md`, entre outros) e `backend/README.md` detalha o backend.
São registros do processo e podem estar defasados em relação ao código; este
README descreve o estado atual.

## Objetivo

Aplicar conhecimentos de desenvolvimento web e engenharia de software na
construção de uma aplicação full-stack completa, autenticação, autorização,
modelagem relacional, uploads, métricas e uma interface moderna, que possa
evoluir de projeto de portfólio para uma solução real de gerenciamento de
publicidade em transporte coletivo.

## Desenvolvedor

**Gustavo Leão Mota**: estudante de Engenharia de Software, focado em
desenvolvimento web.

- GitHub: https://github.com/G-Leao
- Repositório: https://github.com/G-Leao/PUBLI-BUS
