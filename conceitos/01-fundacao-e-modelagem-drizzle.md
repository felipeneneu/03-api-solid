# Capítulo 1 — Fundação do Estaleiro & Modelagem Relacional (PeladaPass)

> **Objetivo:** Subir a base de qualquer API Node.js moderna do zero — sem copiar tutorial — com validação de ambiente, linter rápido e schema relacional tipado.

---

## 1. Como Pensar a Fundação Antes da Primeira Linha de Regra
Quando você inicia um projeto novo (seja academia, futebol, logística ou fintech), a ordem de construção do casco é sempre a mesma:

1. **Contratos de Ambiente (`src/env/index.ts`):** Nunca confie que `process.env.DATABASE_URL` existe. Valide na subida da aplicação com `zod` (`z.object(...)`) — se faltar variável, a aplicação falha rápido (*Fail-Fast*) antes de abrir porta HTTP.
2. **Isolamento de Build & Lint (`tsconfig.json` + `biome.json`):** Configure *path aliases* (`@/* -> ./src/*`) e regras de formatação/lint desde o dia 1 para evitar código sujo.
3. **Banco de Dados Modular (`src/db/schemas/`):** Em vez de um arquivo gigante, separe uma tabela por arquivo e exporte tudo em `src/db/index.ts`.

---

## 2. Modelando o PeladaPass no Drizzle (`players`, `arenas`, `presences`)

No SQLite com Drizzle (`drizzle-orm/sqlite-core`), cada entidade vira uma tabela com UUID gerado na aplicação (`randomUUID()`):

```ts
// src/db/schemas/player.ts
import { randomUUID } from 'node:crypto'
import { relations } from 'drizzle-orm'
import { int, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { presenceTable } from './presence'

export const playerTable = sqliteTable('players', {
  id: text().primaryKey().$defaultFn(() => randomUUID()),
  name: text().notNull(),
  email: text().notNull().unique(),
  password_hash: text().notNull(),
  created_at: int({ mode: 'timestamp' }).$defaultFn(() => new Date()).notNull(),
})

export const playerRelations = relations(playerTable, ({ many }) => ({
  presences: many(presenceTable),
}))
```

```ts
// src/db/schemas/arena.ts
import { randomUUID } from 'node:crypto'
import { relations } from 'drizzle-orm'
import { real, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { presenceTable } from './presence'

export const arenaTable = sqliteTable('arenas', {
  id: text().primaryKey().$defaultFn(() => randomUUID()),
  title: text().notNull(),
  description: text(),
  phone: text(),
  latitude: real().notNull(),
  longitude: real().notNull(),
})

export const arenaRelations = relations(arenaTable, ({ many }) => ({
  presences: many(presenceTable),
}))
```

```ts
// src/db/schemas/presence.ts
import { randomUUID } from 'node:crypto'
import { relations } from 'drizzle-orm'
import { int, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { arenaTable } from './arena'
import { playerTable } from './player'

export const presenceTable = sqliteTable('presences', {
  id: text().primaryKey().$defaultFn(() => randomUUID()),
  player_id: text().notNull().references(() => playerTable.id),
  arena_id: text().notNull().references(() => arenaTable.id),
  created_at: int({ mode: 'timestamp' }).$defaultFn(() => new Date()).notNull(),
  validated_at: int({ mode: 'timestamp' }),
})

export const presenceRelations = relations(presenceTable, ({ one }) => ({
  player: one(playerTable, {
    fields: [presenceTable.player_id],
    references: [playerTable.id],
  }),
  arena: one(arenaTable, {
    fields: [presenceTable.arena_id],
    references: [arenaTable.id],
  }),
}))
```

### Por que essa estrutura funciona em qualquer projeto?
- **UUID na aplicação (`$defaultFn(() => randomUUID())`):** Você não depende de `autoincrement` do banco e já consegue gerar IDs previsíveis até em *In-Memory Repositories*.
- **Timestamp em `int({ mode: 'timestamp' })`:** No SQLite não existe tipo `DATETIME` nativo; o Drizzle converte `Date` ↔ inteiro automaticamente.
- **Integridade via `.references(...)`:** Garante no banco que não exista `presence` órfã sem `player` ou `arena`.
