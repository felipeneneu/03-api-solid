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
    const tempDir = mkdtempSync(
      path.join(tmpdir(), `vitest-drizzle-${randomUUID()}-`),
    )
    const dbPath = path.join(tempDir, 'test.db')
    const databaseUrl = pathToFileURL(dbPath).toString()

    process.env.DATABASE_URL = databaseUrl

    const migrationDb = drizzle(databaseUrl)
    await migrate(migrationDb, {
      migrationsFolder: path.resolve(process.cwd(), 'drizzle'),
    })
    migrationDb.$client.close()

    return {
      teardown() {
        ;(
          globalThis as { __drizzleClient?: { close: () => void } }
        ).__drizzleClient?.close()

        rmSync(tempDir, {
          recursive: true,
          force: true,
          maxRetries: 5,
          retryDelay: 50,
        })
      },
    }
  },
})
