import { randomUUID } from 'node:crypto'
import { relations } from 'drizzle-orm'
import { int, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { gymTable } from './gym'
import { userTable } from './user'

export const checkInTable = sqliteTable('check_ins', {
  id: text()
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  user_id: text()
    .notNull()
    .references(() => userTable.id),
  gym_id: text()
    .notNull()
    .references(() => gymTable.id),
  created_at: int({
    mode: 'timestamp',
  })
    .$defaultFn(() => new Date())
    .notNull(),
  validated_at: int({
    mode: 'timestamp',
  }),
})

export const checkInRelations = relations(checkInTable, ({ one }) => ({
  user: one(userTable, {
    fields: [checkInTable.user_id],
    references: [userTable.id],
  }),
  gym: one(gymTable, {
    fields: [checkInTable.gym_id],
    references: [gymTable.id],
  }),
}))
