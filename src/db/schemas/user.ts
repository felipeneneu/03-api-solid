import { randomUUID } from 'node:crypto'
import { relations } from 'drizzle-orm'
import { int, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { checkInTable } from './check-in'

export const userTable = sqliteTable('users', {
  id: text()
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  name: text().notNull(),
  role: text({ enum: ['ADMIN', 'MEMBER'] })
    .notNull()
    .default('MEMBER'),
  email: text().notNull().unique(),
  password_hash: text().notNull(),
  created_at: int({
    mode: 'timestamp',
  })
    .$defaultFn(() => new Date())
    .notNull(),
})

export const userRelations = relations(userTable, ({ many }) => ({
  checkIns: many(checkInTable),
}))
