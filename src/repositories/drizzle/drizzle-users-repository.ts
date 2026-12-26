import { userTable } from '@/db'
import { db } from '@/lib/drizzle'
import type { UsersRepository } from '../users-repository'

export class DrizzleUsersRepository implements UsersRepository {
  async findById(id: string) {
    const user = await db.query.userTable.findFirst({
      where: (users, { eq }) => eq(users.id, id),
    })
    return user ?? null
  }

  async findByEmail(email: string) {
    const user = await db.query.userTable.findFirst({
      where: (users, { eq }) => eq(users.email, email),
    })

    return user ?? null
  }

  async create(data: typeof userTable.$inferInsert) {
    const [user] = await db.insert(userTable).values(data).returning()

    if (!user) {
      throw new Error('Failed to create user.')
    }

    return user
  }
}
