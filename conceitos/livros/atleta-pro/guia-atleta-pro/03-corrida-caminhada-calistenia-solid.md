# Capítulo 3 — Fastify, Zod e SOLID para Corrida, Caminhada e Calistenia (`RF09`–`RF15`)

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Aplicar **SRP (Responsabilidade Única)** e **DIP (Inversão de Dependência)** seguindo exatamente a arquitetura de `src/services/`, `src/repositories/` e `src/http/controllers/` deste repositório.
2. Modelar contratos polimórficos seguros com `z.discriminatedUnion` (Zod `4.6.7`) para **Corrida (`run`)**, **Caminhada (`walk` com marcadores manuais)** e **Calistenia (`workout` com foco, nível e percepção de esforço)**.
3. Implementar o `RegisterActivityService`, `FetchActivitiesHistoryService` (com paginação), `MemoryActivitiesRepository` e testes completos no Vitest.

**Pré-requisitos:** Capítulo 2 do Guia Prático.

---

## 3.1 A Dor Real: O "If Gigante" Dentro da Rota HTTP

Quando um sistema tem 3 modalidades diferentes (`run`, `walk`, `workout`), iniciantes costumam criar uma única rota `POST /activities` com um `if (body.mode === 'run') { ... } else if (body.mode === 'workout') { ... }` gigante misturado com SQL. Em pouco tempo, ninguém tem coragem de mexer naquela função com medo de quebrar outra modalidade.

> 🧠 **Conceito — A Metáfora da Galley-La (Water 7):**
> Na construção do **Thousand Sunny**, cada mestre tem fronteira clara:
> - **Controller (`src/http/controllers/`):** Recebe o pedido na doca, confere o manifesto com **Zod** e chama o Service via **Factory**.
> - **Service (`src/services/`):** Executa a regra de negócio pura (calcula calorias via MET, valida existência do atleta) sem saber se os dados vieram de HTTP, CLI ou Fila.
> - **Repository (`src/repositories/`):** Contrato abstrato com duas implementações intercambiáveis: `MemoryActivitiesRepository` (testes em 2ms) e `DrizzleActivitiesRepository` (SQLite real).

---

## 3.2 Contratos Polimórficos com `z.discriminatedUnion` (`RF09`–`RF15`)

O `z.discriminatedUnion('mode', [...])` do Zod escolhe o schema correto olhando apenas para a propriedade `mode`, gerando mensagens de erro muito mais claras e tipagem TypeScript exata (*narrowing* automático):

```ts
// src/http/schemas/activity-schemas.ts
import { z } from 'zod'

export const gpsSampleSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative(),
  altitude: z.number().optional(),
  timestamp: z.string(),
})

export const registerActivityBodySchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('run'),
    clientActivityId: z.uuid(),
    athleteId: z.string().min(1),
    startedAt: z.string(),
    durationSeconds: z.number().int().positive(),
    distanceMeters: z.number().nonnegative(),
    points: z.array(gpsSampleSchema).min(2),
  }),
  z.object({
    mode: z.literal('walk'),
    clientActivityId: z.uuid(),
    athleteId: z.string().min(1),
    startedAt: z.string(),
    durationSeconds: z.number().int().positive(),
    distanceMeters: z.number().nonnegative(),
    points: z.array(gpsSampleSchema).min(2),
    markers: z
      .array(
        z.object({
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
          note: z.string().min(1).max(140),
        }),
      )
      .default([]),
  }),
  z.object({
    mode: z.literal('workout'),
    clientActivityId: z.uuid(),
    athleteId: z.string().min(1),
    startedAt: z.string(),
    durationSeconds: z.number().int().positive(),
    focus: z.enum(['core', 'legs_power', 'upper_endurance', 'mobility']),
    level: z.enum(['beginner', 'intermediate', 'athlete']),
    perceivedEffort: z.enum(['easy', 'medium', 'hard']),
    completedSets: z.number().int().positive(),
  }),
])
```

---

## 3.3 Schema Drizzle, Repository e Service Completos

### 3.3.1 `src/db/schemas/activity.ts`

```ts
// src/db/schemas/activity.ts
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { athletes } from './athlete.js'

export const activities = sqliteTable('activities', {
  id: text('id').primaryKey(),
  clientActivityId: text('client_activity_id').notNull().unique(),
  athleteId: text('athlete_id')
    .notNull()
    .references(() => athletes.id, { onDelete: 'cascade' }),
  mode: text('mode', {
    enum: ['run', 'walk', 'workout', 'football'],
  }).notNull(),
  startedAt: text('started_at').notNull(),
  durationSeconds: integer('duration_seconds').notNull(),
  distanceMeters: real('distance_meters').notNull().default(0),
  calories: integer('calories').notNull(),
  metadataJson: text('metadata_json').notNull(),
  createdAt: text('created_at').notNull(),
})
```

### 3.3.2 `src/repositories/activities-repository.ts` e `MemoryActivitiesRepository`

```ts
// src/repositories/activities-repository.ts
import type { SyncMode } from './sync-queue-repository.js'

export interface ActivityEntity {
  id: string
  clientActivityId: string
  athleteId: string
  mode: SyncMode
  startedAt: string
  durationSeconds: number
  distanceMeters: number
  calories: number
  metadataJson: string
  createdAt: string
}

export interface ActivitiesRepository {
  create(data: Omit<ActivityEntity, 'id' | 'createdAt'>): Promise<ActivityEntity>
  findByClientActivityId(clientActivityId: string): Promise<ActivityEntity | null>
  findManyByAthleteId(
    athleteId: string,
    page: number,
  ): Promise<ActivityEntity[]>
}
```

```ts
// src/repositories/in-memory-repository/memory-activities-repository.ts
import { randomUUID } from 'node:crypto'
import type {
  ActivitiesRepository,
  ActivityEntity,
} from '../activities-repository.js'

export class MemoryActivitiesRepository implements ActivitiesRepository {
  public items: ActivityEntity[] = []

  async create(
    data: Omit<ActivityEntity, 'id' | 'createdAt'>,
  ): Promise<ActivityEntity> {
    const activity: ActivityEntity = {
      id: randomUUID(),
      ...data,
      createdAt: new Date().toISOString(),
    }
    this.items.push(activity)
    return activity
  }

  async findByClientActivityId(
    clientActivityId: string,
  ): Promise<ActivityEntity | null> {
    return (
      this.items.find((item) => item.clientActivityId === clientActivityId) ??
      null
    )
  }

  async findManyByAthleteId(
    athleteId: string,
    page: number,
  ): Promise<ActivityEntity[]> {
    const pageSize = 20
    return this.items
      .filter((item) => item.athleteId === athleteId)
      .slice((page - 1) * pageSize, page * pageSize)
  }
}
```

### 3.3.3 `src/services/register-activity-service.ts` e Teste Unitário

```ts
// src/services/register-activity-service.ts
import type { ActivitiesRepository } from '@/repositories/activities-repository.js'
import type { AthletesRepository } from '@/repositories/athletes-repository.js'
import type { SyncMode } from '@/repositories/sync-queue-repository.js'
import { calculateCaloriesByMet } from '@/utils/athlete-metrics.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'

interface RegisterActivityRequest {
  clientActivityId: string
  athleteId: string
  mode: SyncMode
  startedAt: string
  durationSeconds: number
  distanceMeters: number
  metadata: Record<string, unknown>
}

export class RegisterActivityService {
  constructor(
    private activitiesRepository: ActivitiesRepository,
    private athletesRepository: AthletesRepository,
  ) {}

  async execute(input: RegisterActivityRequest) {
    const athlete = await this.athletesRepository.findById(input.athleteId)
    if (!athlete) {
      throw new ResourceNotFoundError('Athlete not found.')
    }

    const existing = await this.activitiesRepository.findByClientActivityId(
      input.clientActivityId,
    )
    if (existing) {
      return { activity: existing, deduplicated: true }
    }

    const calories = calculateCaloriesByMet(
      input.mode,
      athlete.weightKg,
      input.durationSeconds,
    )

    const activity = await this.activitiesRepository.create({
      clientActivityId: input.clientActivityId,
      athleteId: athlete.id,
      mode: input.mode,
      startedAt: input.startedAt,
      durationSeconds: input.durationSeconds,
      distanceMeters: input.distanceMeters,
      calories,
      metadataJson: JSON.stringify(input.metadata),
    })

    return { activity, deduplicated: false }
  }
}
```

---

## 3.4 Laboratório Prático (Exercícios)

1. **[Fácil]** Crie `register-activity-service.spec.ts` testando que um treino `workout` de 30 minutos (`1800s`) para um atleta de `80 kg` calcula exatamente `200 kcal` (`MET = 5.0`).
2. **[Médio]** Crie o `FetchActivitiesHistoryService` com paginação (`page >= 1`, 20 itens por página) e seu `.spec.ts` inserindo 22 atividades e verificando que a página `2` retorna apenas `2` itens.
3. **[Difícil]** Implemente `DrizzleActivitiesRepository` em `src/repositories/drizzle/drizzle-activities-repository.ts` usando `.limit(20).offset((page - 1) * 20)`.

---

## 3.5 Armadilhas Comuns

- ❌ **Retornar todos os registros sem paginação (`limit`/`offset`):** Quando o atleta tiver 500 treinos, o endpoint trava o celular/navegador.
- ❌ **Acoplar o Service ao FastifyRequest:** Impede chamar `RegisterActivityService` de dentro do Worker da fila de sincronização!

---

## 3.6 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Water 7   CAP. 3 (Guia): Fastify/Zod/SOLID   |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    Misturar SQL, Zod e regra de negocio no controller cria codigo fragil e  |
|    impossivel de reutilizar na fila de processamento em background.         |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Galley-La: Controller confere carga (Zod); Service calcula regra pura;   |
|    Repository abstrai o armazem (InMemory nos testes, Drizzle no SQLite).   |
|                                                                             |
| 3. INVERSAO DE DEPENDENCIA (DIP):                                           |
|    [Controller / Worker] ---> [RegisterActivityService]                     |
|                                     |                                       |
|                                     v                                       |
|                         <<ActivitiesRepository>>                            |
|                            ^                ^                               |
|                  [MemoryRepo (2ms)]   [DrizzleRepo (SQLite)]                |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Sempre pagine listagens (limit 20 + offset) e use discriminatedUnion     |
|    para contratos polimorficos (run, walk, workout, football).              |
+-----------------------------------------------------------------------------+
```

---

## 3.7 Resumo (TL;DR)
- `z.discriminatedUnion` valida cada modalidade com segurança e mensagens claras.
- **SOLID (SRP + DIP)** permite usar o mesmo `RegisterActivityService` tanto na rota HTTP quanto no Worker da fila.
- **Paginação desde o dia 1** evita gargalos de memória e rede quando o histórico cresce.
