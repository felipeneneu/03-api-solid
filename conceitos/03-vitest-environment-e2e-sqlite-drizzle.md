# Capítulo 3 — Vitest Custom Environment para E2E (SQLite + Drizzle do Zero)

> **Objetivo:** Aprender a construir do zero um ambiente customizado do Vitest para testes End-to-End (E2E) com **Drizzle ORM + SQLite (`@libsql/client`)**, entendendo as diferenças para o modelo Prisma + PostgreSQL e evitando armadilhas de ciclo de vida.

---

## 1. Por Que Criar um Custom Environment para E2E?
Nos testes unitários, usamos repositórios em memória (`MemoryUsersRepository`). Já nos testes **E2E**, queremos testar a rota HTTP real passando por Fastify, Zod, JWT, Service, Repository e **SQLite real**.

Sem isolamento:
- Duas suítes rodando em paralelo disputam o mesmo arquivo `app.db`.
- Dados criados por um teste vazam para outro.
- O banco de desenvolvimento (`file:app.db`) acaba corrompido ou apagado.

O papel do **Vitest Custom Environment** é interceptar cada arquivo de teste E2E com dois ganchos:
- `setup()`: cria um banco limpo e exclusivo **antes** do teste importar a aplicação.
- `teardown()`: encerra conexões e destrói o banco temporário **depois** que o teste termina.

---

## 2. Prisma + PostgreSQL vs Drizzle + SQLite (`@libsql/client`)

Muitos tutoriais ensinam o environment usando **Prisma + Postgres**, onde o isolamento é feito por **schema**:

```ts
// Modelo Prisma + Postgres (NÃO funciona em SQLite)
url.searchParams.set('schema', schema)
execSync('npx prisma migrate deploy')
await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`)
await db.$disconnect()
```

No **SQLite**, não existe servidor multi-schema nem `DROP SCHEMA`. Cada banco é um **arquivo no sistema de arquivos**. Por isso, a adaptação correta muda 4 pilares:

| Pilar | Prisma + Postgres | Drizzle + SQLite (`@libsql/client`) |
| :--- | :--- | :--- |
| **Isolamento** | Query param `?schema=<uuid>` | Pasta temporária única via `mkdtempSync` em `os.tmpdir()` |
| **URL de conexão** | String `postgresql://...` | `pathToFileURL(dbPath).toString()` (`file:///...`) |
| **Migrations** | Subprocesso `npx prisma migrate deploy` | API nativa `migrate()` de `drizzle-orm/libsql/migrator` |
| **Encerramento** | `DROP SCHEMA` + `db.$disconnect()` | `db.$client.close()` + `rmSync(tempDir, { recursive: true, force: true })` |

---

## 3. Implementação Passo a Passo (Receita Completa)

```ts
// drizzle/vitest-environment-drizzle/drizzle-test-environment.ts
import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import type { Environment } from 'vitest/runtime'

export default (<Environment>{
  name: 'drizzle',
  viteEnvironment: 'ssr',
  async setup() {
    // 1. Cria diretório temporário isolado no SO
    const tempDir = mkdtempSync(
      path.join(tmpdir(), `vitest-drizzle-${randomUUID()}-`),
    )
    const dbPath = path.join(tempDir, 'test.db')

    // 2. Converte para URL file:///... (aceita pelo @libsql/client e pelo Zod z.url())
    const databaseUrl = pathToFileURL(dbPath).toString()
    process.env.DATABASE_URL = databaseUrl

    // 3. Aplica as migrations da pasta ./drizzle no banco temporário e fecha o cliente
    const migrationDb = drizzle(databaseUrl)
    await migrate(migrationDb, {
      migrationsFolder: path.resolve(process.cwd(), 'drizzle'),
    })
    migrationDb.$client.close()

    return {
      async teardown() {
        // 4. Import dinâmico garante fechar a conexão aberta pela aplicação durante o teste
        const { db } = await import('@/lib/drizzle')
        db.$client.close()

        // 5. Remove o arquivo .db e quaisquer arquivos auxiliares (-wal/-shm)
        rmSync(tempDir, { recursive: true, force: true })
      },
    }
  },
})
```

---

## 4. Os 4 Erros Mais Comuns ao Adaptar

1. **Importar `@/lib/drizzle` no topo do arquivo:**
   - Como `src/lib/drizzle.ts` importa `src/env/index.ts`, o Zod faz o parse de `process.env` no momento do `import`. Se isso acontecer antes do `setup()`, `env.DATABASE_URL` fica preso ao `file:app.db` do `.env`.
2. **Passar caminho de arquivo puro no Windows (`C:\...`) para `DATABASE_URL`:**
   - Se o `env.ts` valida com `z.url()`, um path cru falha na validação. `pathToFileURL(dbPath).toString()` resolve isso gerando uma URL `file:///` válida.
3. **Esquecer de fechar `db.$client.close()` no `teardown()`:**
   - No Windows, arquivos SQLite com handle aberto lançam `EBUSY` ao tentar apagar a pasta temporária.
4. **Rodar `execSync('npx drizzle-kit migrate')` para cada arquivo de teste:**
   - Abrir um subprocesso `npx` por suíte é lento e sensível ao shell. Usar `migrate()` de `drizzle-orm/libsql/migrator` executa o SQL das migrations diretamente em milissegundos.
