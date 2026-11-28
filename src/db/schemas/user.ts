import { randomUUID } from 'node:crypto'
import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const userTable = sqliteTable('users', {
  id: text()
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  name: text().notNull(),
  email: text().notNull().unique(),
})

