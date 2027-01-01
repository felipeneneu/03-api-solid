# Capítulo 1 — Pensando como Engenheiro Backend: System Design do Zero, Fundamentos e o Estaleiro Universal

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Decompor qualquer problema de software do zero usando o **método científico de engenharia** (antes de escrever uma linha de código).
2. Entender o que acontece **por baixo do capô** do Node.js (Event Loop, TCP, HTTP e memória) para tomar decisões técnicas conscientes.
3. Projetar um **System Design completo** — com estimativa de volume (*back-of-the-envelope*), diagramas de fluxo e análise de *trade-offs* — aplicando-o ao projeto real `requisitos_funcionais_clone_nrc_futebol_pro.md`.
4. Construir, do começo ao fim e sem atalhos, um **Workspace Backend Reutilizável** (Node.js ESM, TypeScript `7.0.2`, Fastify `5.12.8`, Biome `2.6.9`, Zod `4.6.7`, Vitest `5.1.2`) com *graceful shutdown*, *Fail-Fast* e testes reais.

**Pré-requisitos:** Noções básicas de lógica de programação e terminal. Não pressupomos que você já saiba arquitetar sistemas ou configurar ferramentas modernas do zero — vamos construir esse raciocínio juntos.

---

## 1.1 A Dor Real: Por que "Saber Sintaxe" Não Torna Ninguém Profissional

A maioria dos tutoriais ensina você a copiar comandos: *"crie essa pasta, cole esse código, rode `npm run dev` e pronto, funcionou!"*. O problema aparece no dia em que você está sozinho diante de um problema novo no trabalho ou em um projeto próprio:
- Ninguém te disse qual banco usar;
- A documentação tem 40 páginas e você não sabe o que procurar;
- Um erro vermelho aparece no terminal (`ERR_MODULE_NOT_FOUND` ou `SQLITE_BUSY`) e você sai colando `console.log("teste 1")` em dez lugares diferentes sem entender o fluxo;
- O servidor trava quando recebe um arquivo grande, e você não sabe se a culpa é do banco, da rede ou do Node.js.

> 🧠 **Conceito — A Metáfora do Carpinteiro de Water 7 (One Piece):**
> Qualquer pirata sabe pregar duas tábuas e chamar de jangada. Mas quando o Going Merry começou a quebrar a quilha, os carpinteiros da **Galley-La em Water 7** não trocaram apenas uma tábua da superfície — eles diagnosticaram a **estrutura inteira** do casco, explicaram *por que* a madeira cedeu sob a pressão das ondas e projetaram o **Thousand Sunny** com cálculo estrutural.
> Este livro não vai te ensinar a "colar tábuas". Vai te ensinar a enxergar a quilha do navio: **como pensar, como diagnosticar e como projetar sistemas do zero.**

---

## 1.2 O Método de Ensino: Como um Desenvolvedor Pensa e Acha a Resposta

Antes de falarmos de Fastify, Drizzle ou SQLite, você precisa internalizar o **algoritmo mental** que todo engenheiro sênior usa quando enfrenta um problema inédito.

### 1.2.1 As 4 Perguntas Fundamentais (Antes de Abrir o Editor)

Sempre que receber um requisito ou ideia, responda nesta ordem:
1. **Qual é o contrato de entrada e saída?** *(O que entra pela rede/CLI e o que precisa sair?)*
2. **Qual é o estado que precisa sobreviver se a energia acabar?** *(O que vai para o banco em disco vs. o que pode viver só na memória RAM?)*
3. **O que acontece quando algo falha no meio?** *(E se o Wi-Fi cair? E se o celular enviar o mesmo treino duas vezes? E se o disco estiver cheio?)*
4. **Qual é a ordem de grandeza dos dados?** *(São 10 registros por dia ou 50.000 pontos de sensor em 90 minutos?)*

### 1.2.2 Como Ler Documentação e Stack Traces (Sem Pânico)

Quando um erro estoura no terminal do Node.js, iniciantes leem apenas a última linha ou copiam tudo sem ler. O método profissional é o **diagnóstico em 3 passos**:

```text
TypeError: Cannot read properties of undefined (reading 'lat')
    at analyzeMovement (file:///.../src/domain/football/analytics.ts:24:18)
    at processSyncJob (file:///.../src/use-cases/process-sync.ts:41:12)
    at Object.<anonymous> (file:///.../src/server.ts:15:3)
```

1. **Leia a mensagem de topo:** *"Não foi possível ler a propriedade `lat` de `undefined`."* Isso diz **o quê** quebrou.
2. **Encontre a primeira linha do SEU código no stack trace:** Ignore linhas de `node_modules` ou `node:internal` num primeiro momento. Aqui é `src/domain/football/analytics.ts:24:18`. Isso diz **onde** quebrou.
3. **Pergunte "Por que estava `undefined` ali?"** Em vez de colocar um `if (ponto)` para esconder o bug, investigue a origem (`process-sync.ts:41`): o array de pontos veio vazio? O índice `i - 1` passou do limite? O filtro anterior removeu todos os pontos?

> 💡 **Dica de Pesquisa Profissional:** Ao buscar na documentação oficial (Node.js, Fastify, Drizzle), nunca pesquise *"meu código deu erro X"*. Pesquise pelo **conceito + versão** (ex.: `"Fastify v5 setErrorHandler typescript"` ou `"Node.js ESM module resolution tsconfig"`). Isso leva você direto à fonte primária, e não a respostas desatualizadas de 2018.

---

## 1.3 Por Baixo do Capô: O que Acontece Quando Você Sobe um Backend Node.js

Para tomar boas decisões de arquitetura, você não pode tratar o Node.js como uma caixa mágica. Veja o que acontece no seu computador quando você executa `node dist/server.js`:

```text
+-----------------------------------------------------------------------+
|                    PROCESSO NODE.JS (1 Thread Principal JS)           |
|                                                                       |
|  [Seu Codigo TS/JS] ---> [V8 Engine] ---> [Call Stack]                |
|                                                |                      |
|                                                v                      |
|  [Cliente HTTP] <---(TCP Socket)---> [libuv: Event Loop & ThreadPool] |
|                                                |                      |
|                                                v                      |
|                                      [Disco (SQLite) / Rede (Wi-Fi)]  |
+-----------------------------------------------------------------------+
```

1. **Single-Threaded Event Loop:** O código JavaScript que você escreve roda em **uma única thread principal**. Operações de rede e disco são delegadas para a biblioteca em C chamada **libuv** (que conversa com o Sistema Operacional de forma assíncrona).
2. **A Consequência Prática (Por que isso importa no nosso projeto!):**
   - Se uma rota HTTP faz um cálculo matemático pesado e síncrono (por exemplo, rodar Filtro de Kalman + Homografia 2D sobre 50.000 pontos dentro de um `for` gigante na requisição `POST /sync`), **a thread principal fica travada**. Enquanto esse cálculo não termina, *nenhuma outra requisição* (nem um simples `GET /health`) é respondida!
   - É exatamente por entender o Event Loop que vamos separar **Recebimento Rápido (HTTP + Fila)** de **Processamento Pesado (Pipeline Assíncrono)** no nosso System Design.

> **Checkpoint de compreensão:**
> 1. Se você colocar um loop `while (true) {}` dentro de uma rota do Fastify, o que acontece com as outras rotas do servidor?
> 2. Por que ler a primeira linha do *seu* código no stack trace é mais eficiente do que espalhar `console.log`?

---

## 1.4 System Design do Zero: Projetando o Motor do App Atleta Pro

Agora vamos pegar a especificação real do projeto ([requisitos_funcionais_clone_nrc_futebol_pro.md](file:///D:/www/2026/cursos/rocketseat/node/03-api-solid/conceitos/livros/requisitos_funcionais_clone_nrc_futebol_pro.md)) e fazer um **System Design completo do zero**, exatamente como em uma entrevista de engenharia sênior ou no início de um produto real.

### Passo 1: Requisitos e Restrições do Sistema
- **Objetivo:** Construir o Backend Local que roda no PC do usuário (mesma rede Wi-Fi do celular) para armazenar e processar treinos de Corrida, Caminhada, Calistenia e Futebol Pro.
- **Restrições Críticas:**
  - O celular grava tudo **offline** na quadra/rua e sincroniza depois em lote.
  - O PC pode ter internet intermitente (recursos online como geocodificação reversa são opcionais e nunca podem derrubar o sistema).
  - Não queremos exigir que o usuário instale Docker, PostgreSQL ou Redis manualmente — o backend precisa rodar com **zero infraestrutura externa**.

### Passo 2: Estimativa de Volume (*Back-of-the-Envelope Estimation*)
Nunca projete um banco ou API sem fazer contas aproximadas de tamanho de dados:
- **Corrida de 1 hora (`RF09`):** GPS a `0.5 Hz` (1 ponto a cada 2s) = `1.800` pontos. Cada ponto JSON (`lat, lng, accuracy, alt, ts`) ≈ `110 bytes` → `~200 KB` por corrida.
- **Partida de Futebol Pro de 90 min (`RF07`):**
  - GPS a `1 Hz` (1 ponto/s) = `5.400` pontos ≈ `600 KB`.
  - Acelerômetro a `10 Hz` (10 leituras/s) = `54.000` amostras (`ts, x, y, z` ≈ `65 bytes`) ≈ `3,5 MB` por partida!
- **Conclusão de Engenharia:** Um único payload `POST /sync` de futebol pode ter **4 MB+**.
  - O limite padrão de body no Fastify é `1 MB` (`bodyLimit: 1048576`)! Se não soubéssemos fazer essa conta antes, **a primeira partida real de 90 minutos falharia com `413 Payload Too Large`!**
  - Além disso, processar 54.000 amostras + Homografia 2D de forma síncrona na rota HTTP causaria *timeout* no celular. Logo, o endpoint `/sync` deve **validar, salvar o pacote bruto, enfileirar e responder `202 Accepted` imediatamente**!

### Passo 3: Arquitetura e Fluxo de Dados (Write Path vs. Processing Path vs. Read Path)

```text
===============================================================================
                  SYSTEM DESIGN — BACKEND LOCAL ATLETA PRO
===============================================================================

 [App Mobile Offline]
         |
         | 1. WRITE PATH (Wi-Fi LAN: 0.0.0.0:3333, bodyLimit: 15MB)
         |    POST /sync/activities (com clientActivityId = UUID idempotente)
         v
 +-----------------------+      Zod valida       +---------------------------+
 |  Fastify 5 HTTP API   | --------------------> | SyncActivityUseCase       |
 +-----------------------+   (400 se invalido)   +---------------------------+
         ^                                                    |
         | 202 Accepted { syncId, status }                    | Grava pacote bruto
         +----------------------------------------------------+
                                                              |
                                                              v
 +-----------------------+    Leitura/Escrita    +---------------------------+
 |  Worker Assincrono    | <===================> | SQLite (WAL Mode)         |
 |  (Processamento)      |                       | - athletes / weight_logs  |
 +-----------------------+                       | - sync_queue              |
         |                                       | - activities / pitches    |
         | 2. PROCESSING PATH                    | - activity_analytics      |
         |  - Descarta accuracy > 15m            +---------------------------+
         |  - Filtro de Kalman 1D                             ^
         |  - Zonas Z1-Z5, Sprints, Fadiga                    |
         |  - Homografia 2D (Mapa de Calor)                   | 3. READ PATH
         |  - Douglas-Peucker + IA Fake                       |    GET /dashboard/*
         |  - (Opcional) Geocoding/Clima c/ fallback          |    GET /export.gpx
         v                                                    |
 [Atualiza status: CONCLUIDO]                   [Dashboard Web / App Consulta]
===============================================================================
```

### Passo 4: Análise de *Trade-offs* (Por que cada escolha?)

| Decisão | Alternativa Escolhida | Alternativa Descartada | Por que escolhemos assim? |
| :--- | :--- | :--- | :--- |
| **Banco de Dados** | **SQLite (`@libsql/client`) em modo WAL** | PostgreSQL em Docker | Zero instalação externa; 1 arquivo portátil (`app.db`); modo WAL permite leituras concorrentes sem travar durante escritas. *Trade-off:* não escala para múltiplos servidores, mas o sistema é local-first para 1 PC. |
| **Framework HTTP** | **Fastify `5.12.8`** | Express `4.x` | Validação/serialização veloz, encapsulamento limpo de plugins e `app.inject()` nativo para testes sem abrir porta. |
| **ORM** | **Drizzle ORM `0.45.4`** | Prisma ou SQL puro | Tipagem TypeScript próxima do SQL real, bundle minúsculo e controle total de queries sem motor binário pesado. |
| **Linter/Formatter** | **Biome `2.6.9`** | ESLint + Prettier | 1 único arquivo de config, 10x–30x mais rápido e zero conflito entre regras de lint e formatação. |

---

## 1.5 Construindo o Estaleiro Reutilizável do Começo ao Fim (Na Raça)

Agora que o System Design está claro, vamos construir a **fundação reutilizável** (nosso Estaleiro Universal) passo a passo. Ao final desta seção, você terá um projeto completo que sobe na rede, valida ambiente, trata erros globalmente, encerra conexões com segurança e passa em todos os testes.

### Passo 1: Inicialização e Dependências Exatas

Crie a pasta do projeto e inicialize o `package.json`:

```bash
mkdir atleta-pro-backend
cd atleta-pro-backend
npm init -y
```

Instale as dependências exatas da stack deste livro:

```bash
# Produção
npm install fastify@5.12.8 zod@4.6.7 drizzle-orm@0.45.4 @libsql/client@0.18.0 dotenv@18.0.10 dayjs@1.11.23 bcryptjs@3.0.3

# Desenvolvimento
npm install -D typescript@7.0.2 @types/node@26.6.11 tsx@4.23.15 tsup@9.0.0 @biomejs/biome@2.6.9 vitest@5.1.2 vite-tsconfig-paths@6.1.1 drizzle-kit@0.31.11
```

Configure o `package.json` completo:

```json
{
  "name": "atleta-pro-backend",
  "version": "1.0.0",
  "description": "Backend Local-First para App Atleta Pro (NRC + Futebol Pro)",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsup src --format esm",
    "start": "node dist/server.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "check": "biome check . && tsc --noEmit && vitest run"
  },
  "dependencies": {
    "@libsql/client": "0.18.0",
    "bcryptjs": "3.0.3",
    "dayjs": "1.11.23",
    "dotenv": "18.0.10",
    "drizzle-orm": "0.45.4",
    "fastify": "5.12.8",
    "zod": "4.6.7"
  },
  "devDependencies": {
    "@biomejs/biome": "2.6.9",
    "@types/node": "26.6.11",
    "@vitest/ui": "5.1.2",
    "drizzle-kit": "0.31.11",
    "tsup": "9.0.0",
    "tsx": "4.23.15",
    "typescript": "7.0.2",
    "vite-tsconfig-paths": "6.1.1",
    "vitest": "5.1.2"
  }
}
```

### Passo 2: `tsconfig.json`, `biome.json` e `vitest.config.ts`

Crie `tsconfig.json` entendendo **por que** cada trava existe:

```json
{
  "compilerOptions": {
    "module": "esnext",
    "target": "es2022",
    "types": ["node"],
    "sourceMap": true,
    "declaration": true,
    "declarationMap": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "noUncheckedSideEffectImports": true,
    "moduleDetection": "force",
    "skipLibCheck": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

- `noUncheckedIndexedAccess`: Obriga você a checar `if (!ponto)` ao acessar `pontos[0]`, evitando `Cannot read properties of undefined` em algoritmos de GPS.
- `verbatimModuleSyntax`: Exige `import type { ... }` para tipos, garantindo que o compilador remova imports de tipos sem quebrar o ESM em runtime.
- `exactOptionalPropertyTypes`: Impede passar `{ age: undefined }` onde a propriedade é `age?: number` (evita bugs sutis ao atualizar colunas parciais no banco).

Crie `biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "files": { "ignoreUnknown": false },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 80,
    "lineEnding": "lf"
  },
  "linter": { "enabled": true, "rules": { "preset": "recommended" } },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "semicolons": "asNeeded",
      "trailingCommas": "all",
      "arrowParentheses": "always"
    }
  },
  "assist": { "enabled": true, "actions": { "source": { "organizeImports": "on" } } }
}
```

Crie `vitest.config.ts`:

```ts
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
  },
})
```

### Passo 3: Variáveis de Ambiente com Fail-Fast (`src/env/index.ts`)

Crie `.env` e `.env.example`:

```env
NODE_ENV=development
PORT=3333
HOST=0.0.0.0
DATABASE_URL=file:./app.db
MAX_SYNC_BODY_MB=15
```

Crie `src/env/index.ts`:

```ts
// src/env/index.ts
import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  MAX_SYNC_BODY_MB: z.coerce.number().int().positive().default(15),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error(
    '❌ Falha na inicialização — variáveis de ambiente inválidas:',
    z.treeifyError(parsed.error),
  )
  process.exit(1)
}

export const env = parsed.data
```

### Passo 4: Classe Base de Erro (`src/services/errors/app-error.ts`) e Handler Global

Seguindo exatamente a convenção `src/*` deste repositório (`src/services/errors/` para erros de domínio, `src/http/controllers/` para controllers e `src/http/routes.ts` para registro de rotas), um backend profissional nunca deixa erros vazarem como stack traces crus para o cliente. Crie `src/services/errors/app-error.ts`:

```ts
// src/services/errors/app-error.ts
export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode = 400,
    public readonly code = 'APP_ERROR',
  ) {
    super(message)
    this.name = this.constructor.name
  }
}
```

### Passo 5: Controllers (`src/http/controllers/`), `src/http/routes.ts`, `app.ts` e `server.ts`

Crie `src/http/controllers/health-controller.ts` e `src/http/routes.ts`:

```ts
// src/http/controllers/health-controller.ts
import type { FastifyReply, FastifyRequest } from 'fastify'

export async function healthController(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  return reply.status(200).send({
    status: 'ok',
    service: 'atleta-pro-backend',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  })
}
```

```ts
// src/http/routes.ts
import type { FastifyInstance } from 'fastify'
import { healthController } from './controllers/health-controller.js'

export async function appRoutes(app: FastifyInstance) {
  app.get('/health', healthController)
}
```

Crie `src/app.ts` registrando `appRoutes` e o `setErrorHandler` global, aplicando o `bodyLimit` calculado no nosso System Design (`MAX_SYNC_BODY_MB * 1024 * 1024`):

```ts
// src/app.ts
import fastify from 'fastify'
import { ZodError, z } from 'zod'
import { env } from './env/index.js'
import { appRoutes } from './http/routes.js'
import { AppError } from './services/errors/app-error.js'

export function buildApp() {
  const app = fastify({
    logger: env.NODE_ENV !== 'test',
    bodyLimit: env.MAX_SYNC_BODY_MB * 1024 * 1024,
  })

  app.register(appRoutes)

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Validation error.',
        issues: z.treeifyError(error),
      })
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        code: error.code,
        message: error.message,
      })
    }

    request.log.error({ err: error, url: request.url }, 'Unhandled error')

    return reply.status(500).send({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        env.NODE_ENV === 'production'
          ? 'Internal server error.'
          : error.message,
    })
  })

  return app
}
```

Agora crie `src/server.ts` com **Graceful Shutdown**: quando você aperta `Ctrl+C` no terminal (`SIGINT`) ou o sistema reinicia o processo (`SIGTERM`), o servidor para de aceitar novas conexões e termina as requisições em andamento antes de fechar o processo — essencial para não corromper transações do SQLite!

```ts
// src/server.ts
import { buildApp } from './app.js'
import { env } from './env/index.js'

const app = buildApp()

async function shutdown(signal: string) {
  app.log.info(`Recebido ${signal}. Encerrando servidor com segurança...`)
  try {
    await app.close()
    process.exit(0)
  } catch (err) {
    app.log.error(err, 'Erro ao encerrar servidor')
    process.exit(1)
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))

async function start() {
  try {
    await app.listen({ host: env.HOST, port: env.PORT })
    console.log(`🚀 Estaleiro online em http://${env.HOST}:${env.PORT}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

start()
```

### Passo 6: Teste de Integração Real (`src/app.spec.ts`)

```ts
// src/app.spec.ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildApp } from './app.js'

describe('Estaleiro Base — HTTP & Error Handler', () => {
  const app = buildApp()

  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('deve responder 200 OK em GET /health', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.status).toBe('ok')
    expect(body.service).toBe('atleta-pro-backend')
    expect(typeof body.uptimeSeconds).toBe('number')
  })

  it('deve retornar 404 para rota inexistente', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/rota-que-nao-existe',
    })

    expect(response.statusCode).toBe(404)
  })
})
```

### Saída Esperada ao Rodar `npm run check`

```text
> biome check . && tsc --noEmit && vitest run

Checked 8 files in 14ms. No fixes applied.

 RUN  v5.1.2

 ✓ src/app.spec.ts (2 tests) 38ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

---

## 1.6 Laboratório Prático de Investigação e Código (Exercícios)

1. **[Diagnóstico de Erro]** Remova `DATABASE_URL` do seu `.env`, execute `npm run dev` e leia o output completo do Zod. Explique com suas palavras por que o processo encerrou antes de abrir a porta `3333`.
2. **[System Design na Prática]** Calcule o tamanho aproximado em MB de 1 mês de uso de um atleta que corre 3x por semana (1h cada, GPS `0.5 Hz`) e joga futebol 2x por semana (90 min cada, GPS `1 Hz` + acelerômetro `10 Hz`). O SQLite local suporta esse volume em 1 ano?
3. **[Código + Teste]** Adicione um controller `src/http/controllers/debug-echo-controller.ts` usando `zod` e registre `POST /debug/echo` em `src/http/routes.ts` exigindo `{ athleteName: string }` com mínimo de 3 caracteres. Envie `{ athleteName: "A" }` no teste com `app.inject()` e valide que o `setErrorHandler` retorna `400` com `code: 'VALIDATION_ERROR'`.
4. **[Portabilidade]** Crie um repositório template com esses arquivos (excluindo `.env` e `node_modules`) para reutilizar em qualquer próximo projeto backend em menos de 1 minuto.

---

## 1.7 Armadilhas Reais de Produção

- ❌ **Usar `bodyLimit` padrão (1 MB) em APIs de telemetria/IoT/GPS:** Derruba uploads de partidas longas com erro `413` sem entrar no seu controller.
- ❌ **Esquecer o *Graceful Shutdown* (`SIGINT`/`SIGTERM`):** Matar o processo no meio de uma escrita no SQLite pode deixar locks pendentes ou corromper transações em andamento.
- ❌ **Acoplar `app.listen()` dentro de `app.ts`:** Impede testes rápidos com `app.inject()` e causa conflito de portas (`EADDRINUSE`) quando vários arquivos de teste rodam em paralelo.
- ❌ **Depurar com `console.log("passou aqui")`:** Use o logger estruturado (`request.log.info({ syncId }, '...')`), testes isolados no Vitest e leitura disciplinada de stack traces.

---

## 1.8 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______  ARCO: Water 7 (Estaleiro)  CAP. 1: System Design    |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Saber sintaxe sem metodo de pensamento, sem System Design e sem base     |
|    solida faz o backend travar com payload grande, erros 500 e bugs de rede.|
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Carpinteiros da Galley-La: nao pregue tabuas soltas. Diagnostique o      |
|    casco, calcule a pressao das ondas (volume) e monte um estaleiro padrao. |
|                                                                             |
| 3. METODO DO ZERO AO CODIGO + SYSTEM DESIGN:                                |
|    [4 Perguntas] -> [Estimativa MB/Hz] -> [Write/Process/Read Path]         |
|         |                                                                   |
|         v                                                                   |
|    [.env Zod Fail-Fast] -> [app.ts (bodyLimit + ErrorHandler)] -> [Vitest]  |
|                                 |                                           |
|                                 v                                           |
|                           [server.ts (0.0.0.0 + Graceful Shutdown)]         |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Calcule o volume ANTES de codar: 90min futebol (GPS 1Hz + Acel 10Hz)     |
|    gera ~4 MB (estoura bodyLimit padrao de 1 MB) e trava o Event Loop       |
|    se processado de forma sincrona na rota HTTP!                            |
+-----------------------------------------------------------------------------+
```

---

## 1.9 Resumo (TL;DR)

- **Pensar como dev** começa antes do código: 4 perguntas de contrato, estado, falha e volume + leitura disciplinada de stack traces.
- **Event Loop:** nunca bloqueie a thread principal do Node.js com processamento pesado dentro de uma rota HTTP síncrona.
- **System Design:** estimar tamanho de payload (`~4 MB` por jogo) e separar *Write Path* (rápido) de *Processing Path* (assíncrono) evita erros `413` e *timeouts*.
- **Estaleiro Universal:** `tsconfig` estrito + Biome + Zod Fail-Fast + `ErrorHandler` global + `app.ts`/`server.ts` separados + *Graceful Shutdown* + Vitest formam a base profissional para qualquer backend.
