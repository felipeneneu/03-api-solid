# Capítulo 11 — Vitest Custom Environment: Drizzle + SQLite (`@libsql/client`)

**Arco:** Water 7 (Testes E2E & Isolamento de Infraestrutura)  
**Tema:** Adaptação de `drizzle-test-environment.ts`, diferenças entre Postgres/Prisma e SQLite/Drizzle, ordem de importação de `env` e limpeza segura no Windows

---

## 1. O Problema Real (A Dor)
Testes **E2E (End-to-End)** exercitam a aplicação inteira (HTTP -> Controller -> Service -> Repository -> Banco real). Se todas as suítes rodarem contra o mesmo `app.db`, os testes sujam os dados uns dos outros e quebram o banco de desenvolvimento.

No modelo clássico da Rocketseat com **Prisma + PostgreSQL**, cada suíte ganha um **schema** isolado dentro do mesmo servidor Postgres (`?schema=<uuid>`). Porém, no nosso estaleiro com **Drizzle ORM + SQLite (`@libsql/client`)**, o PostgreSQL não existe: cada banco SQLite é um **arquivo físico**.

---

## 2. Diferenças Críticas: Prisma/Postgres vs Drizzle/SQLite

| Aspecto | Prisma + PostgreSQL | Drizzle + SQLite (`@libsql/client`) |
| :--- | :--- | :--- |
| **Unidade de isolamento** | `schema` lógico dentro do mesmo banco (`?schema=<uuid>`) | Arquivo físico temporário único (`os.tmpdir()` + `test.db`) |
| **Formato da `DATABASE_URL`** | `postgresql://...?schema=<uuid>` | `pathToFileURL(dbPath).toString()` (`file:///...`) |
| **Aplicação de migrations** | `execSync('npx prisma migrate deploy')` | `migrate(db, { migrationsFolder })` de `drizzle-orm/libsql/migrator` |
| **Limpeza (`teardown`)** | `DROP SCHEMA IF EXISTS "..." CASCADE` + `db.$disconnect()` | `db.$client.close()` + `rmSync(tempDir, { recursive: true, force: true })` |
| **Vitest 5 (`Environment`)** | `transformMode: 'ssr'` (depreciado no Vitest 5) | `viteEnvironment: 'ssr'` |

---

## 3. A Armadilha da Ordem de Importação (`import` no topo)
Se você fizer `import { db } from '@/lib/drizzle'` no topo do `drizzle-test-environment.ts`:
1. O Node carrega `src/lib/drizzle.ts` -> `src/env/index.ts` **antes** do `setup()` rodar.
2. O Zod valida e congela `env.DATABASE_URL` com o valor do `.env` (`file:app.db`).
3. Quando o `setup()` altera `process.env.DATABASE_URL`, já é tarde demais: o `db` continua apontando para o banco de desenvolvimento!

**Regra de ouro:** Nunca importe `@/lib/drizzle` ou `@/env` no topo do environment. Atualize `process.env.DATABASE_URL` primeiro no `setup()`, rode as migrations com uma instância temporária de `drizzle(databaseUrl)` e só importe `@/lib/drizzle` **dinamicamente** dentro do `teardown()` para fechar o cliente (`db.$client.close()`).

---

## 4. Quadro de Transcrição para o Caderno (1 Página)

```text
+------------------------------------------------------------------------------+
| DATA: 2026-12-29 | ARCO: WATER 7 | CONCEITO: VITEST ENV (DRIZZLE + SQLITE)   |
+------------------------------------------------------------------------------+
| 1. O PROBLEMA REAL (A DOR)                                                   |
| - Testes E2E precisam de banco real isolado por suite para nao colidirem.    |
| - SQLite e arquivo fisico: nao tem CREATE/DROP SCHEMA nem ?schema= na URL.   |
+------------------------------------------------------------------------------+
| 2. A METAFORA DE ONE PIECE                                                   |
| - Cada suite E2E recebe um "mini-estaleiro descartavel" em os.tmpdir().      |
| - Importar `db` no topo = zarpar com o Log Pose apontando pro porto errado!  |
+------------------------------------------------------------------------------+
| 3. DIAGRAMA DE FLUXO (CICLO DE VIDA DO DRIZZLE-TEST-ENVIRONMENT)             |
|                                                                              |
|  [ Vitest inicia suite E2E ]                                                 |
|       |                                                                      |
|       v                                                                      |
|  setup() -> mkdtempSync(os.tmpdir()) -> DATABASE_URL = file:///.../test.db   |
|       |                                                                      |
|       +--> drizzle(databaseUrl) -> migrate(..., './drizzle') -> close()      |
|       |                                                                      |
|       v                                                                      |
|  [ Testes E2E importam app.ts -> env le NOVA DATABASE_URL isolada ]          |
|       |                                                                      |
|       v                                                                      |
|  teardown() -> await import('@/lib/drizzle') -> db.$client.close() -> rmSync |
+------------------------------------------------------------------------------+
| 4. LICAO DE SANGUE (GOTCHAS DE VITEST 5, ZOD & WINDOWS)                      |
| - `env` e parseado no import time: nunca importe `db` no topo do environment.|
| - Use `pathToFileURL(dbPath).toString()`: valido para libsql E `z.url()`.    |
| - No Windows, feche `db.$client.close()` antes de `rmSync` (evita EBUSY).    |
| - Vitest 5: prefira `viteEnvironment: 'ssr'` em vez de `transformMode`.      |
+------------------------------------------------------------------------------+
```
