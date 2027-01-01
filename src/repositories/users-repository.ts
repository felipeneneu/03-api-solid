export interface User {
  id: string
  name: string
  email: string
  password_hash: string
  created_at: Date
  role: 'ADMIN' | 'MEMBER'
}

export interface CreateUserInput {
  name: string
  email: string
  password_hash: string
  role?: 'ADMIN' | 'MEMBER'
}

// export type User = typeof userTable.$inferSelect // se sempre mantiver o drizzle orm podemos usar ao inves de tipar na mao

export interface UsersRepository {
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  create(data: CreateUserInput): Promise<User>
}
