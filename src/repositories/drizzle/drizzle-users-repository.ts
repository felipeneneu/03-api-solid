import { userTable } from '@/db'
import { db } from '@/lib/drizzle'
import type { User, UsersRepository } from '../users-repository'

export class DrizzleUsersRepository implements UsersRepository {
  findById(id: string): Promise<User | null> {
    throw new Error('Method not implemented.')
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
