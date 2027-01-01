# Capítulo 2 — Descoberta, Entrevista de PRD, SDD e `AGENTS.md`

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Conduzir uma **entrevista estruturada de PRD em 12 etapas** para extrair contexto, dor real com números, métricas, escopo, requisitos funcionais e não-funcionais, arquitetura, trade-offs, dependências, riscos e critérios de aceitação.
2. Aplicar **Defaults Inteligentes** (marcados como hipótese) e **Checagens de Consistência** antes de escrever uma única linha de código.
3. Produzir uma **especificação de saída dual**: PRD em Markdown padronizado para humanos + **JSON estruturado** validável para automação e agentes.
4. Escrever um **`AGENTS.md` (Contract-First)** alinhado à estrutura real `src/*` e construir + auditar o **Projeto 2 completo (API de Desafios de Pelada)**.

**Pré-requisitos:** Capítulo 1 concluído (Estaleiro Universal, `tsconfig`, Biome, Vitest e Fastify).

---

## 2.1 A Dor Real: "Vibe Coding" e a Especificação Preguiçosa

Você já viu essa cena: alguém abre uma IA e digita *"Crie uma API em Node.js para gerenciar desafios de corrida e pelada com ranking."*
Em 15 segundos, a IA gera 250 linhas em um único arquivo `index.js`: mistura Express antigo, `any` no TypeScript, acesso direto ao banco dentro da rota, nenhum teste automatizado e erros genéricos retornando `500`.

Mas existe uma segunda armadilha, quase tão perigosa quanto o Vibe Coding puro: **a especificação preguiçosa**. Escrever *"RF01: criar desafio; RF02: registrar progresso"* sem levantar:
- **Onde** a feature vai rodar (sistema existente ou novo);
- **Qual métrica** prova que ela resolveu o problema de negócio;
- **O que está fora de escopo** para ninguém inventar moda;
- **Quais fluxos alternativos e erros previstos** precisam ser bloqueados;
- **Quais metas numéricas** de latência (p95), disponibilidade e segurança são exigidas;
- **Quais trade-offs e riscos** a equipe está assumindo.

> 🧠 **Conceito — A Metáfora do Leme sem Log Pose (Alabasta):**
> Na Grand Line, uma tripulação com força bruta infinita mas sem **Log Pose** e sem as cartas náuticas da Nami navega em círculos até bater no primeiro recife.
> Uma IA generativa tem força bruta de digitação, mas **não tem responsabilidade de produto nem arquitetural**. Sem **Entrevista de PRD** (levantamento completo da rota), **SDD** (o Log Pose testável) e **`AGENTS.md`** (as regras de navegação do navio), você vira passageiro do próprio código.

---

## 2.2 Engenharia de PRD: A Entrevista Estruturada em 12 Etapas

Antes de pedir código, um engenheiro sênior conduz uma **entrevista estruturada** (consigo mesmo, com o cliente/PM, ou programando um agente entrevistador). O objetivo do PRD final é responder com clareza absoluta a 4 perguntas:
1. **Por que** essa feature existe (problema + objetivo mensurável).
2. **O que** ela precisa fazer (escopo + requisitos funcionais e não-funcionais).
3. **Como** vamos saber que está pronto (critérios de aceitação + estratégia de testes).
4. **Onde** ela vai rodar (sistema existente ou novo + arquitetura e integrações).

### Princípios de Condução da Entrevista

Quando você usa um agente de IA para conduzir essa entrevista (ou faz isso em uma reunião de alinhamento), siga 6 regras rígidas:
1. **Uma pergunta por vez:** nunca faça perguntas duplas; aguarde a resposta antes de avançar.
2. **Opções realistas quando houver dúvida:** se o interlocutor não souber responder, ofereça 2 ou 3 opções plausíveis.
3. **Resumo de validação por etapa:** ao fim de cada etapa, faça um resumo curto (3 a 6 linhas) do que foi entendido e peça confirmação antes de seguir.
4. **Detecção de inconsistência:** se o escopo ou a arquitetura contradisserem um requisito anterior, pare e corrija na hora.
5. **Marque hipóteses explicitamente:** nunca invente dados técnicos silenciosamente; se usar um valor padrão, marque como `[HIPÓTESE]`.
6. **Defaults Inteligentes (apenas quando não houver resposta):**
   - Latência p95 de APIs síncronas: `< 150 ms`.
   - Disponibilidade alvo: `99.9%` para sistemas voltados ao cliente externo; `99.5%` para sistemas internos.
   - Observabilidade mínima: logs estruturados, métricas de erro por endpoint e tracing distribuído ponta a ponta.
   - Segurança mínima: autenticação, autorização por papel e auditoria de alterações sensíveis.
   - Confiabilidade: atualizações críticas (ex.: saldo, estoque, pontuação) devem ser **transacionais**.

### As 12 Etapas Obrigatórias

| Etapa | O que levantar | Exemplo prático (Projeto 2: Desafios de Pelada) |
| :--- | :--- | :--- |
| **1. Contexto e visão** | Produto, público-alvo, onde será implantada (sistema existente ou novo), objetivo de negócio. | Entra no **sistema existente** (App Atleta Pro). Público: peladeiros e corredores amadores. |
| **2. Problema e oportunidade** | Dor prática atual com números aproximados e o que já foi tentado. | Grupos usam planilhas/WhatsApp; 40% desistem na 2ª semana por falta de ranking automático. |
| **3. Objetivos e métricas** | Ligar cada **Objetivo → Métrica → Meta Alvo**. | Aumentar retenção semanal → % atletas com >= 2 registros/semana → Meta: 60% em 60 dias. |
| **4. Escopo** | Lista explícita do que está **Incluso** e do que está **Fora de escopo**. | Incluso: criar desafio, registrar metros, ranking. Fora: premiação em dinheiro e chat. |
| **5. Requisitos funcionais** | ID, nome, descrição, **fluxo principal**, **fluxos alternativos/exceções**, **erros previstos**, prioridade. | `RF02`: Registrar progresso. Erros: `400` (`meters <= 0`), `404` (não existe), `409` (expirado). |
| **6. Requisitos não-funcionais** | Performance, disponibilidade, segurança, observabilidade, confiabilidade, compatibilidade, compliance, acessibilidade. | p95 < 150 ms `[HIPÓTESE]`, 99.5% uptime, logs estruturados, validação Zod na borda. |
| **7. Arquitetura e abordagem** | Onde roda (monólito, microsserviço, agente), comunicação (síncrona/assíncrona), componentes e integrações. | Módulo no monólito modular Fastify + SQLite/Drizzle (extensível para fila local-first). |
| **8. Decisões e trade-offs** | Decisões assumidas, **justificativa** e **trade-off** (custo/limitação). | SQLite local em vez de Postgres agora: zero infra para rodar offline; trade-off: escrita concorrente limitada. |
| **9. Dependências** | Técnicas, organizacionais ou externas (outro time, design, jurídico). | Técnica: tabela `athletes` e `AppError` já existentes no Estaleiro Base. |
| **10. Riscos e mitigação** | Risco, probabilidade, impacto, **lista de mitigações** e **plano de contingência**. | Risco: envio duplicado por queda de Wi-Fi. Mitigação: chave idempotente + retry. Contingência: reconciliação manual. |
| **11. Critérios de aceitação** | Checklist objetivo e verificável (evitar "funciona bem"). | "Progresso após `endsAt` retorna HTTP 409 com código `CHALLENGE_EXPIRED`." |
| **12. Testes e validação** | Tipos obrigatórios (unitário, integração, carga, segurança) e estratégia. | Unitários com `MemoryRepository` + `vi.useFakeTimers()`; integração HTTP no Fastify. |

---

## 2.3 Checagens de Consistência e Saída Dual (Markdown + JSON)

Antes de declarar o PRD pronto, passe o **Checklist de Consistência**:
- Todo objetivo tem métrica e meta alvo?
- Todo RF tem nome, descrição, fluxo principal, erros previstos e prioridade?
- Os RNFs incluem pelo menos performance e disponibilidade (mesmo que marcados como hipótese)?
- O que está "fora de escopo" não contradiz o que está "incluso"?
- A arquitetura proposta suporta os RNFs declarados?
- Toda decisão técnica relevante tem justificativa e trade-off?
- Todo risco tem probabilidade, impacto, mitigação e plano de contingência?

### Por que gerar Markdown + JSON Estruturado?

O **Markdown** é lido por humanos (time de produto, tech lead, QA). O **JSON** (com chaves padronizadas em inglês e conteúdo em português, sem campos vazios) transforma o PRD em **dado tipado** que pode ser validado com Zod, versionado no Git e consumido por agentes geradores de código ou pipelines de CI.

Abaixo está um recorte do **JSON estruturado** gerado após a entrevista do **Projeto 2 (Desafios de Pelada)** — note como cada campo reflete exatamente o que foi coletado, sem inventar dados:

```json
{
  "meta": {
    "product": "Atleta Pro",
    "feature": "Módulo de Desafios de Pelada",
    "prd_owner": "Time Atleta Pro",
    "version": "1.0.0",
    "date": "2026-12-27"
  },
  "context": {
    "summary": "Módulo para criação de desafios semanais de distância e registro de progresso com ranking automático.",
    "target_audience": ["Atletas amadores de corrida", "Organizadores de peladas"],
    "key_use_cases": [
      "Criar desafio semanal com meta em metros e data de encerramento",
      "Registrar progresso em desafio ativo e consultar ranking"
    ],
    "deployment_context": {
      "type": "existing_system",
      "description": "Integrado ao backend Fastify + Drizzle/SQLite do App Atleta Pro."
    },
    "problems": [
      {
        "description": "Controle manual de desafios em planilhas e grupos de mensagem",
        "impact": "Perda de histórico e queda de engajamento após a segunda semana",
        "priority": "high"
      }
    ]
  },
  "goals": [
    {
      "goal": "Aumentar recorrência semanal dos atletas no app",
      "metric": "Percentual de atletas com ao menos 2 registros de progresso por semana",
      "target": "60% em 60 dias após o lançamento [HIPÓTESE]"
    }
  ],
  "scope": {
    "in_scope": ["Criação de desafios", "Registro de progresso em metros", "Ranking ordenado"],
    "out_of_scope": ["Premiação financeira", "Chat em tempo real dentro do desafio"]
  },
  "functional_requirements": [
    {
      "id": "FR-002",
      "name": "Registrar progresso em desafio",
      "description": "Permite que um atleta registre metros percorridos em um desafio ativo.",
      "main_flow": [
        "Cliente envia challengeId, athleteId e meters",
        "Sistema valida meters > 0 e existência do desafio",
        "Sistema verifica se a data atual é anterior ou igual a endsAt",
        "Sistema persiste o registro e retorna HTTP 201"
      ],
      "alternative_flows": ["Desafio já encerrado após endsAt bloqueia o registro"],
      "known_errors": [
        "400 INVALID_METERS quando meters <= 0",
        "404 RESOURCE_NOT_FOUND quando challengeId não existe",
        "409 CHALLENGE_EXPIRED quando desafio já encerrou"
      ],
      "priority": "high"
    }
  ],
  "non_functional_requirements": [
    {
      "category": "performance",
      "specifications": ["p95 de POST /challenges/:id/progress menor que 150 ms [HIPÓTESE]"]
    },
    {
      "category": "availability",
      "specifications": ["99.5 por cento de disponibilidade em ambiente local/servidor [HIPÓTESE]"]
    }
  ],
  "architecture": {
    "approach": "Módulo desacoplado em camadas (Controller -> Factory -> Service -> Repository) dentro do monólito Fastify",
    "components": ["Fastify HTTP Controller + Zod", "Services puros", "Repositories (InMemory e Drizzle SQLite)"],
    "integrations": ["Tabela challenges e challenge_progress no SQLite via Drizzle ORM"]
  },
  "decisions_tradeoffs": [
    {
      "decision": "Usar SQLite com Drizzle ORM como banco inicial",
      "justification": "Mantém arquitetura local-first com zero dependência de servidor externo",
      "trade_off": "Menor vazão de escrita concorrente pesada comparado a PostgreSQL dedicado"
    }
  ],
  "dependencies": [
    {
      "type": "technical",
      "title": "Classe base AppError e middleware global de erro",
      "description": "Necessários para mapear erros de domínio (404, 409) para respostas HTTP padronizadas."
    }
  ],
  "risks": [
    {
      "risk": "Registro de progresso com relógio dessincronizado em testes ou cliente",
      "probability": "medium",
      "impact": "Aceitar ou rejeitar progresso indevidamente próximo ao horário limite",
      "mitigation": [
        "Usar relógio único do servidor (UTC) na comparação de endsAt",
        "Cobrir fronteiras temporais com vi.useFakeTimers() nos testes"
      ],
      "contingency_plan": "Permitir ajuste administrativo de endsAt em caso de incidente de fuso horário"
    }
  ],
  "acceptance_criteria": [
    "Progresso válido em desafio ativo retorna HTTP 201 com id gerado",
    "Progresso em desafio expirado lança ChallengeExpiredError e retorna HTTP 409",
    "Progresso com meters <= 0 retorna HTTP 400"
  ],
  "testing_validation": {
    "test_types": ["Testes unitários de domínio com MemoryRepository e FakeTimers", "Testes de integração HTTP"],
    "strategy": "TDD para regras de expiração e invariantes de domínio, seguido de npm run check"
  }
}
```

---

## 2.4 Do PRD para a `SPEC.md` Executável e o `AGENTS.md`

Com o PRD fechado e consistente, destilamos a fatia de implementação na **`SPEC.md`** (o contrato operacional do dia a dia) e fixamos as regras do estaleiro no **`AGENTS.md`**:

```markdown
# AGENTS.md — Contrato de Engenharia Backend

## 1. Stack e Versões
- Node.js ESM (`"type": "module"`), TypeScript 7.0.2 (`strict: true`, proibido `any`)
- Fastify 5.12.8 + Zod 4.6.7
- Drizzle ORM 0.45.4 + @libsql/client 0.18.0 (SQLite)
- Vitest 5.1.2 + Biome 2.6.9

## 2. Convenção de Diretórios (`src/*`)
- `src/db/schemas/*`: apenas definições de tabelas Drizzle.
- `src/repositories/*-repository.ts`: interfaces (contratos) puras.
- `src/repositories/in-memory-repository/*`: implementações em memória para testes.
- `src/repositories/drizzle/*`: implementações reais com SQLite/Drizzle.
- `src/services/*-service.ts`: regras de negócio puras (NUNCA importam Fastify nem `db`).
- `src/services/errors/*`: classes de erro herdando de `AppError`.
- `src/services/factories/*`: funções `make-*-service.ts` para injeção de dependência.
- `src/http/controllers/*`: validam entrada com Zod, chamam factory/service, retornam HTTP.
- `src/http/routes.ts`: registra rotas no Fastify.

## 3. Regra de Qualidade
- Todo Service novo deve ter `*-service.spec.ts` colocalizado testando caminho feliz e erros de RN.
- Proibido `catch` vazio.
```

> ⚠️ **Regra de Ouro:** O PRD responde ao **"porquê, o quê e quais riscos"**; o `AGENTS.md` responde ao **"como e onde no código"**. Nunca misture os dois, e nunca peça para a IA implementar o PRD inteiro em um único prompt — fatiar por requisito funcional (`FR-001`, `FR-002`) é o que evita alucinações.

---

## 2.5 Projeto 2 Completo (Com IA + Auditoria Na Raça): API de Desafios de Pelada

Vamos implementar **do começo ao fim** a fatia `FR-002` (Registrar Progresso em Desafio) do nosso PRD usando exatamente a convenção `src/*` deste repositório, mostrando **cada peça** e **como você audita** o resultado.

### Passo 1: O Schema Drizzle (`src/db/schemas/challenge.ts`)

```ts
// src/db/schemas/challenge.ts
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const challenges = sqliteTable('challenges', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  targetMeters: integer('target_meters').notNull(),
  endsAt: text('ends_at').notNull(),
  createdAt: text('created_at').notNull(),
})

export const challengeProgress = sqliteTable('challenge_progress', {
  id: text('id').primaryKey(),
  challengeId: text('challenge_id')
    .notNull()
    .references(() => challenges.id, { onDelete: 'cascade' }),
  athleteId: text('athlete_id').notNull(),
  meters: integer('meters').notNull(),
  recordedAt: text('recorded_at').notNull(),
})
```

### Passo 2: Erros de Domínio (`src/services/errors/`)

```ts
// src/services/errors/resource-not-found-error.ts
import { AppError } from './app-error.js'

export class ResourceNotFoundError extends AppError {
  constructor(message = 'Resource not found.') {
    super(message, 404, 'RESOURCE_NOT_FOUND')
  }
}
```

```ts
// src/services/errors/challenge-expired-error.ts
import { AppError } from './app-error.js'

export class ChallengeExpiredError extends AppError {
  constructor() {
    super('This challenge has already ended.', 409, 'CHALLENGE_EXPIRED')
  }
}
```

### Passo 3: Contrato do Repositório (`src/repositories/challenges-repository.ts`)

```ts
// src/repositories/challenges-repository.ts
export interface ChallengeEntity {
  id: string
  title: string
  targetMeters: number
  endsAt: Date
  createdAt: Date
}

export interface ChallengeProgressEntity {
  id: string
  challengeId: string
  athleteId: string
  meters: number
  recordedAt: Date
}

export interface CreateChallengeProgressInput {
  challengeId: string
  athleteId: string
  meters: number
}

export interface ChallengesRepository {
  create(data: {
    title: string
    targetMeters: number
    endsAt: Date
  }): Promise<ChallengeEntity>
  findById(id: string): Promise<ChallengeEntity | null>
  addProgress(
    data: CreateChallengeProgressInput,
  ): Promise<ChallengeProgressEntity>
}
```

### Passo 4: Implementação em Memória (`src/repositories/in-memory-repository/memory-challenges-repository.ts`)

```ts
// src/repositories/in-memory-repository/memory-challenges-repository.ts
import { randomUUID } from 'node:crypto'
import type {
  ChallengeEntity,
  ChallengeProgressEntity,
  ChallengesRepository,
  CreateChallengeProgressInput,
} from '../challenges-repository.js'

export class MemoryChallengesRepository implements ChallengesRepository {
  public challenges: ChallengeEntity[] = []
  public progressLogs: ChallengeProgressEntity[] = []

  async create(data: {
    title: string
    targetMeters: number
    endsAt: Date
  }): Promise<ChallengeEntity> {
    const challenge: ChallengeEntity = {
      id: randomUUID(),
      title: data.title,
      targetMeters: data.targetMeters,
      endsAt: data.endsAt,
      createdAt: new Date(),
    }
    this.challenges.push(challenge)
    return challenge
  }

  async findById(id: string): Promise<ChallengeEntity | null> {
    return this.challenges.find((item) => item.id === id) ?? null
  }

  async addProgress(
    data: CreateChallengeProgressInput,
  ): Promise<ChallengeProgressEntity> {
    const entry: ChallengeProgressEntity = {
      id: randomUUID(),
      challengeId: data.challengeId,
      athleteId: data.athleteId,
      meters: data.meters,
      recordedAt: new Date(),
    }
    this.progressLogs.push(entry)
    return entry
  }
}
```

### Passo 5: O Service e a Auditoria Real (`src/services/register-challenge-progress-service.ts`)

Veja o que acontece na **auditoria humana**: se a IA esquecer de validar `meters <= 0` (violando `FR-002` / `400 INVALID_METERS`) ou usar `new Error(...)` em vez de `ResourceNotFoundError`, você pega na hora! Abaixo está a versão **auditada e corrigida**:

```ts
// src/services/register-challenge-progress-service.ts
import dayjs from 'dayjs'
import { AppError } from './errors/app-error.js'
import { ChallengeExpiredError } from './errors/challenge-expired-error.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'
import type { ChallengesRepository } from '@/repositories/challenges-repository.js'

interface RegisterChallengeProgressRequest {
  challengeId: string
  athleteId: string
  meters: number
}

export class RegisterChallengeProgressService {
  constructor(private challengesRepository: ChallengesRepository) {}

  async execute({
    challengeId,
    athleteId,
    meters,
  }: RegisterChallengeProgressRequest) {
    // Auditoria: garante invariante mesmo se chamado fora do HTTP
    if (meters <= 0) {
      throw new AppError('Meters must be greater than zero.', 400, 'INVALID_METERS')
    }

    const challenge = await this.challengesRepository.findById(challengeId)

    // Auditoria: erro específico 404 (nunca Error genérico que vira 500)
    if (!challenge) {
      throw new ResourceNotFoundError('Challenge not found.')
    }

    // Auditoria: verifica expiração com dayjs
    if (dayjs().isAfter(challenge.endsAt)) {
      throw new ChallengeExpiredError()
    }

    const progress = await this.challengesRepository.addProgress({
      challengeId,
      athleteId,
      meters,
    })

    return { progress }
  }
}
```

### Passo 6: Teste Temporal com `vi.useFakeTimers()` (`src/services/register-challenge-progress-service.spec.ts`)

```ts
// src/services/register-challenge-progress-service.spec.ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryChallengesRepository } from '@/repositories/in-memory-repository/memory-challenges-repository.js'
import { ChallengeExpiredError } from './errors/challenge-expired-error.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'
import { RegisterChallengeProgressService } from './register-challenge-progress-service.js'

let challengesRepository: MemoryChallengesRepository
let sut: RegisterChallengeProgressService

describe('Register Challenge Progress Service', () => {
  beforeEach(() => {
    challengesRepository = new MemoryChallengesRepository()
    sut = new RegisterChallengeProgressService(challengesRepository)
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 10, 10, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('deve registrar progresso em desafio ativo', async () => {
    const challenge = await challengesRepository.create({
      title: 'Desafio 10km da Semana',
      targetMeters: 10000,
      endsAt: new Date(2026, 0, 17, 23, 59, 59),
    })

    const { progress } = await sut.execute({
      challengeId: challenge.id,
      athleteId: 'athlete-1',
      meters: 3500,
    })

    expect(progress.id).toEqual(expect.any(String))
    expect(progress.meters).toBe(3500)
  })

  it('nao deve registrar progresso em desafio inexistente', async () => {
    await expect(() =>
      sut.execute({
        challengeId: 'id-inexistente',
        athleteId: 'athlete-1',
        meters: 1000,
      }),
    ).rejects.toBeInstanceOf(ResourceNotFoundError)
  })

  it('nao deve registrar progresso apos a data de encerramento', async () => {
    const challenge = await challengesRepository.create({
      title: 'Desafio Relampago',
      targetMeters: 5000,
      endsAt: new Date(2026, 0, 12, 23, 59, 59),
    })

    // Avança 3 dias no tempo simulado (sem esperar 3 dias reais!)
    vi.advanceTimersByTime(1000 * 60 * 60 * 24 * 3)

    await expect(() =>
      sut.execute({
        challengeId: challenge.id,
        athleteId: 'athlete-1',
        meters: 1200,
      }),
    ).rejects.toBeInstanceOf(ChallengeExpiredError)
  })
})
```

### Passo 7: Factory e Controller (`src/services/factories/` e `src/http/controllers/`)

```ts
// src/services/factories/make-register-challenge-progress-service.ts
import { DrizzleChallengesRepository } from '@/repositories/drizzle/drizzle-challenges-repository.js'
import { RegisterChallengeProgressService } from '../register-challenge-progress-service.js'

export function makeRegisterChallengeProgressService() {
  const challengesRepository = new DrizzleChallengesRepository()
  return new RegisterChallengeProgressService(challengesRepository)
}
```

```ts
// src/http/controllers/register-challenge-progress-controller.ts
import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { makeRegisterChallengeProgressService } from '@/services/factories/make-register-challenge-progress-service.js'

const paramsSchema = z.object({
  challengeId: z.uuid(),
})

const bodySchema = z.object({
  athleteId: z.string().min(1),
  meters: z.number().int().positive(),
})

export async function registerChallengeProgressController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { challengeId } = paramsSchema.parse(request.params)
  const { athleteId, meters } = bodySchema.parse(request.body)

  const service = makeRegisterChallengeProgressService()
  const { progress } = await service.execute({
    challengeId,
    athleteId,
    meters,
  })

  return reply.status(201).send({ progress })
}
```

E em `src/http/routes.ts`:
```ts
app.post(
  '/challenges/:challengeId/progress',
  registerChallengeProgressController,
)
```

---

## 2.6 Laboratório Prático (Exercícios Crescentes)

1. **[Fácil — Entrevista de PRD]** Pegue uma feature do seu próximo projeto e preencha as **Etapas 1 a 4** (Contexto, Problema com número aproximado, Objetivo → Métrica → Meta, e Escopo Incluso vs. Fora).
2. **[Médio — Consistência & Riscos]** Escreva 2 riscos reais para a feature de Ranking de Pelada (`FR-003`), cada um com probabilidade, impacto, **pelo menos 2 mitigações** e plano de contingência.
3. **[Difícil — Auditoria & TDD]** Implemente o `CreateChallengeService` e seu `.spec.ts` garantindo que `endsAt` no passado lança `AppError` (`400`) e `targetMeters <= 0` também é bloqueado no domínio.

---

## 2.7 Armadilhas Reais na Descoberta e SDD

- ❌ **Pular direto para o código sem definir o que está "Fora de escopo":** O projeto cresce sem controle e nunca fica pronto.
- ❌ **Inventar RNFs sem marcar `[HIPÓTESE]`:** A equipe trata um chute de latência ou uptime como requisito contratual não validado.
- ❌ **Confiar só no Zod do Controller:** Se o Service for chamado por um Worker ou CLI, a invariante de domínio (`meters <= 0`) precisa estar protegida dentro do Service.

---

## 2.8 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Alabasta   CAP. 2: PRD 12 Etapas, SDD & Code |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Especificacao rasa gera escopo infinito, RNFs ignorados e codigo sem     |
|    criterio objetivo de "pronto".                                           |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Entrevista de PRD = Cartas Nauticas completas.                           |
|    SDD = Log Pose. AGENTS.md = Regras de navegacao do navio.                |
|                                                                             |
| 3. FLUXO PROFISSIONAL (PRD DUAL -> FATIA -> AUDITORIA):                     |
|    [12 Etapas + Defaults] -> [Checagem Consistencia] -> [PRD MD + JSON]     |
|                                                               |             |
|    [npm run check] <--- [Auditoria Humana] <--- [1 Fatia (AGENTS.md)] <-----+
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Toda decisao arquitetural exige JUSTIFICATIVA + TRADE-OFF.               |
|    Todo risco exige MITIGACAO + PLANO DE CONTINGENCIA.                      |
+-----------------------------------------------------------------------------+
```

---

## 2.9 Resumo (TL;DR)

- Uma **entrevista de PRD em 12 etapas** (uma pergunta por vez, resumos de confirmação e marcação de hipóteses) elimina ambiguidades antes da primeira linha de código.
- **Saída Dual (Markdown + JSON)** garante legibilidade para humanos e contrato tipado para automações.
- **`AGENTS.md`** fixa a estrutura `src/*` e regras invioláveis do repositório.
- Com **Service + Repository (InMemory & Drizzle) + Factory + Controller**, cada fatia do PRD vira código auditado e testado em milissegundos no Vitest.
