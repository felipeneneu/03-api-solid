import type { userTable } from '@/db'

export class MemoryUsersRepository {
  public users: any[] = []
  async create(data: typeof userTable.$inferInsert) {
    this.users.push(data)
  }
}
