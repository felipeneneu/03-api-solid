import { randomUUID } from 'node:crypto'
import { relations } from 'drizzle-orm'
import { real, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { checkInTable } from './check-in'

export const gymTable = sqliteTable('gyms', {
  id: text()
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  title: text().notNull(),
  description: text(),
  phone: text(),
  latitude: real().notNull(),
  longitude: real().notNull(),
})

export const gymRelations = relations(gymTable, ({ many }) => ({
  checkIns: many(checkInTable),
}))
