import { drizzle } from 'drizzle-orm/libsql'
import { env } from '@/env'
import * as schema from '../db/index'

/**
 * Instância de conexão com o banco de dados (equivalente ao `new PrismaClient()` no Prisma).
 *
 * - Driver/Client por baixo do capô: `@libsql/client` (via adaptador `drizzle-orm/libsql`),
 *   que lê a string de conexão de `env.DATABASE_URL` (ex: arquivo SQLite local ou Turso).
 * - `{ schema }`: injeta as tabelas e `relations()` de `src/db/index.ts` para habilitar
 *   tipagem completa e Relational Queries (`db.query.userTable...`).
 */
export const db = drizzle(env.DATABASE_URL, {
  schema,
  logger: env.NODE_ENV === 'dev',
})

if (env.NODE_ENV === 'test') {
  ;(globalThis as { __drizzleClient?: typeof db.$client }).__drizzleClient =
    db.$client
}
