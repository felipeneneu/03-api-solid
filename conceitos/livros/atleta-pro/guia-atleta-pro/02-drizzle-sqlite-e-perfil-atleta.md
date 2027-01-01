# Capítulo 2 — Modelagem Relacional com Drizzle ORM + SQLite e Perfil do Atleta (`RF01`–`RF03`)

**Objetivo de aprendizado:** Ao final deste capítulo, você será capaz de:
1. Configurar o **SQLite em modo WAL** com `@libsql/client` `0.18.0` e **Drizzle ORM `0.45.4`** em `src/lib/drizzle.ts`.
2. Modelar os schemas relacionais de `athletes` e `weight_logs` em `src/db/schemas/` e gerar migrations com `drizzle-kit`.
3. Implementar funções puras de domínio fisiológico (**IMC** e **Fórmula de MET** — `RF02`) e os Services completos de cadastro e evolução de peso (`RF01`, `RF03`) com testes unitários e repositórios Drizzle reais.

**Pré-requisitos:** Capítulo 1 do Guia Prático.

---

## 2.1 A Dor Real: Banco Travado (`SQLITE_BUSY`) e Regras de Saúde Espalhadas

Dois erros clássicos derrubam projetos SQLite locais:
1. **Concorrência sem modo WAL:** Enquanto o worker em background escreve métricas no SQLite, uma consulta do Dashboard tenta ler dados e recebe `SQLITE_BUSY: database is locked`.
2. **Matemática espalhada em Controllers:** Calcular IMC em uma rota e gasto calórico em outra com constantes diferentes faz o card do treino mostrar `420 kcal` enquanto o resumo semanal mostra `380 kcal`.

> 🧠 **Conceito — A Metáfora de Marineford (Integridade de Dados):**
> Em Marineford, cada informação errada no campo de batalha custa caro. Ativar o **WAL (Write-Ahead Logging)** no SQLite permite que leitores (Dashboard) leiam o banco ao mesmo tempo em que escritores (Worker) gravam novos treinos, sem travar a guerra. E centralizar IMC e MET em funções puras garante que a verdade seja única.

---

## 2.2 Configurando `src/lib/drizzle.ts` com Modo WAL

Por padrão, o SQLite usa modo *rollback journal*, que bloqueia leitores durante escritas. Ao inicializar a conexão em `src/lib/drizzle.ts`, ativamos `PRAGMA journal_mode = WAL;` e `PRAGMA foreign_keys = ON;`:

```ts
// src/lib/drizzle.ts
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import * as schema from '@/db/index.js'
import { env } from '@/env/index.js'

export const sqliteClient = createClient({
  url: env.DATABASE_URL,
})

// Garante integridade referencial (FKs) e leitura concorrente sem bloqueio
await sqliteClient.execute('PRAGMA foreign_keys = ON;')
await sqliteClient.execute('PRAGMA journal_mode = WAL;')

export const db = drizzle(sqliteClient, { schema })
```

> ⚠️ **Atenção:** No SQLite, chaves estrangeiras (`FOREIGN KEY`) vêm **desativadas por padrão** em muitas conexões! Sem `PRAGMA foreign_keys = ON;`, um `onDelete: 'cascade'` simplesmente não funciona.

---

## 2.3 Schemas Modulares (`src/db/schemas/athlete.ts` e `src/db/index.ts`)

```ts
// src/db/schemas/athlete.ts
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const athletes = sqliteTable('athletes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  weightKg: real('weight_kg').notNull(),
  heightCm: integer('height_cm').notNull(),
  age: integer('age').notNull(),
  goal: text('goal', {
    enum: ['fat_loss', 'football_endurance', 'speed_explosiveness'],
  }).notNull(),
  createdAt: text('created_at').notNull(),
})

export const weightLogs = sqliteTable('weight_logs', {
  id: text('id').primaryKey(),
  athleteId: text('athlete_id')
    .notNull()
    .references(() => athletes.id, { onDelete: 'cascade' }),
  weightKg: real('weight_kg').notNull(),
  recordedAt: text('recorded_at').notNull(),
})
```

```ts
// src/db/index.ts
export * from './schemas/athlete.js'
export * from './schemas/sync-queue.js'
```

E o `drizzle.config.ts` na raiz do projeto:

```ts
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit'
import { env } from './src/env/index.js'

export default defineConfig({
  schema: './src/db/index.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: env.DATABASE_URL,
  },
})
```

Comandos para gerar e aplicar as migrations no SQLite:
```bash
npx drizzle-kit generate
npx drizzle-kit migrate
```

---

## 2.4 Domínio Puro: IMC e Gasto Calórico via MET (`RF02`)

Criamos `src/utils/athlete-metrics.ts` com funções puras (zero dependência de banco ou HTTP):

```ts
// src/utils/athlete-metrics.ts
import type { SyncMode } from '@/repositories/sync-queue-repository.js'

const MET_BY_MODE: Record<SyncMode, number> = {
  walk: 3.5,
  workout: 5.0,
  run: 9.8,
  football: 10.0,
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) {
    throw new Error('Weight and height must be positive numbers.')
  }
  const heightMeters = heightCm / 100
  return Number((weightKg / (heightMeters * heightMeters)).toFixed(2))
}

export function calculateCaloriesByMet(
  mode: SyncMode,
  weightKg: number,
  durationSeconds: number,
): number {
  if (weightKg <= 0 || durationSeconds < 0) return 0
  const met = MET_BY_MODE[mode]
  const durationHours = durationSeconds / 3600
  return Math.round(met * weightKg * durationHours)
}
```

---

## 2.5 Implementação Completa: Repositório, Service, Drizzle e Testes (`RF01`, `RF03`)

### 2.5.1 Interface e Repositório Drizzle (`src/repositories/`)

```ts
// src/repositories/athletes-repository.ts
export type AthleteGoal =
  | 'fat_loss'
  | 'football_endurance'
  | 'speed_explosiveness'

export interface AthleteEntity {
  id: string
  name: string
  weightKg: number
  heightCm: number
  age: number
  goal: AthleteGoal
  createdAt: string
}

export interface WeightLogEntity {
  id: string
  athleteId: string
  weightKg: number
  recordedAt: string
}

export interface AthletesRepository {
  create(data: Omit<AthleteEntity, 'id' | 'createdAt'>): Promise<AthleteEntity>
  findById(id: string): Promise<AthleteEntity | null>
  logWeight(
    athleteId: string,
    weightKg: number,
    recordedAt: string,
  ): Promise<WeightLogEntity>
  listWeightLogs(athleteId: string): Promise<WeightLogEntity[]>
}
```

```ts
// src/repositories/drizzle/drizzle-athletes-repository.ts
import { randomUUID } from 'node:crypto'
import { asc, eq } from 'drizzle-orm'
import { athletes, weightLogs } from '@/db/schemas/athlete.js'
import { db } from '@/lib/drizzle.js'
import type {
  AthleteEntity,
  AthletesRepository,
  WeightLogEntity,
} from '../athletes-repository.js'

export class DrizzleAthletesRepository implements AthletesRepository {
  async create(
    data: Omit<AthleteEntity, 'id' | 'createdAt'>,
  ): Promise<AthleteEntity> {
    const now = new Date().toISOString()
    const id = randomUUID()

    await db.transaction(async (tx) => {
      await tx.insert(athletes).values({
        id,
        ...data,
        createdAt: now,
      })
      // Registra o peso inicial automaticamente na linha do tempo
      await tx.insert(weightLogs).values({
        id: randomUUID(),
        athleteId: id,
        weightKg: data.weightKg,
        recordedAt: now,
      })
    })

    return { id, ...data, createdAt: now }
  }

  async findById(id: string): Promise<AthleteEntity | null> {
    const [row] = await db
      .select()
      .from(athletes)
      .where(eq(athletes.id, id))
      .limit(1)
    return row ?? null
  }

  async logWeight(
    athleteId: string,
    weightKg: number,
    recordedAt: string,
  ): Promise<WeightLogEntity> {
    const id = randomUUID()

    await db.transaction(async (tx) => {
      await tx.insert(weightLogs).values({
        id,
        athleteId,
        weightKg,
        recordedAt,
      })
      await tx
        .update(athletes)
        .set({ weightKg })
        .where(eq(athletes.id, athleteId))
    })

    return { id, athleteId, weightKg, recordedAt }
  }

  async listWeightLogs(athleteId: string): Promise<WeightLogEntity[]> {
    return db
      .select()
      .from(weightLogs)
      .where(eq(weightLogs.athleteId, athleteId))
      .orderBy(asc(weightLogs.recordedAt))
  }
}
```

> 🔧 **Na prática (Atomicidade ACID):** Repare no uso de `db.transaction(async (tx) => ...)` dentro de `logWeight`. Se inserirmos o registro em `weight_logs` e a atualização do `weightKg` atual em `athletes` falhar no meio, a transação faz *rollback* automático. Nunca deixe o perfil do atleta dessincronizado com o seu último log de peso!

### 2.5.2 Service de Evolução de Peso (`src/services/record-weight-service.ts`)

```ts
// src/services/record-weight-service.ts
import type { AthletesRepository } from '@/repositories/athletes-repository.js'
import { calculateBmi } from '@/utils/athlete-metrics.js'
import { AppError } from './errors/app-error.js'
import { ResourceNotFoundError } from './errors/resource-not-found-error.js'

export class RecordWeightService {
  constructor(private athletesRepository: AthletesRepository) {}

  async execute(input: {
    athleteId: string
    weightKg: number
    recordedAt?: string
  }) {
    if (input.weightKg < 25 || input.weightKg > 300) {
      throw new AppError('Weight must be between 25 kg and 300 kg.', 400)
    }

    const athlete = await this.athletesRepository.findById(input.athleteId)
    if (!athlete) {
      throw new ResourceNotFoundError('Athlete not found.')
    }

    const log = await this.athletesRepository.logWeight(
      athlete.id,
      input.weightKg,
      input.recordedAt ?? new Date().toISOString(),
    )

    const currentBmi = calculateBmi(input.weightKg, athlete.heightCm)
    return { log, currentBmi }
  }
}
```

---

## 2.6 Laboratório Prático (Exercícios)

1. **[Fácil — Testes Puros]** Crie `src/utils/athlete-metrics.spec.ts` testando `calculateBmi(75, 175)` (`24.49`) e `calculateCaloriesByMet('football', 80, 5400)` (`1200` kcal).
2. **[Médio — InMemory + Service]** Implemente `MemoryAthletesRepository` em `src/repositories/in-memory-repository/memory-athletes-repository.ts` e escreva `record-weight-service.spec.ts` cobrindo atleta inexistente (`404`), peso inválido (`400`) e atualização do `currentBmi`.
3. **[Difícil — HTTP + Drizzle]** Crie `create-athlete-controller.ts` e `record-weight-controller.ts` em `src/http/controllers/`, registre em `src/http/routes.ts` e valide via requisição HTTP real ou `app.inject()`.

---

## 2.7 Armadilhas Comuns

- ❌ **Esquecer `PRAGMA foreign_keys = ON;` no SQLite:** Permite deletar um atleta e deixar milhares de logs órfãos.
- ❌ **Não usar `db.transaction` ao atualizar duas tabelas relacionadas:** Gera inconsistência entre o peso atual do perfil e o histórico de `weight_logs`.
- ❌ **Armazenar altura em metros (`1.75`) misturada com centímetros (`175`):** Padronize `heightCm` (inteiro) no banco e converta apenas na função de cálculo.

---

## 2.8 Quadro de Transcrição para o Caderno (1 Página)

```text
+-----------------------------------------------------------------------------+
| DATA: ____/____/______   ARCO: Marineford   CAP. 2 (Guia): Drizzle & Perfil |
+-----------------------------------------------------------------------------+
| 1. A DOR REAL:                                                              |
|    SQLite sem WAL trava leituras (SQLITE_BUSY) e atualizar perfil sem       |
|    transacao dessincroniza o historico de peso.                             |
|                                                                             |
| 2. METAFORA DE ONE PIECE:                                                   |
|    Marineford: dados criticos exigem atomicidade (ACID) e integridade       |
|    referencial (PRAGMA foreign_keys = ON).                                  |
|                                                                             |
| 3. ESTRUTURA & FORMULAS:                                                    |
|    [athletes (1)] ---(cascade)---< [weight_logs (N)]                        |
|    db.transaction() -> insere weight_logs + atualiza athletes.weightKg      |
|    IMC = kg / (cm/100)^2  |  Calorias = MET[modo] * kg * (seg / 3600)       |
|                                                                             |
| 4. LICAO DE SANGUE (GOTCHA):                                                |
|    Ative WAL + foreign_keys no src/lib/drizzle.ts e use db.transaction()    |
|    sempre que uma acao alterar mais de uma tabela!                          |
+-----------------------------------------------------------------------------+
```

---

## 2.9 Resumo (TL;DR)
- **WAL mode + `foreign_keys = ON`** transformam o SQLite em um banco local robusto e concorrente.
- **Transações ACID (`db.transaction`)** mantêm `athletes` e `weight_logs` sempre consistentes.
- **Funções puras** (`calculateBmi`, `calculateCaloriesByMet`) isolam a matemática fisiológica da camada HTTP.
