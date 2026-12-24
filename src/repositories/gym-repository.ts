import type { gymTable } from '@/db'

export interface Gym {
  id: string
  title: string
  description: string | null
  phone: string | null
  latitude: number
  longitude: number
}

export interface CreateUserInput {
  name: string
  email: string
  password_hash: string
}

// export type Gym2 = typeof gymTable.$inferSelect // se sempre mantiver o drizzle orm podemos usar ao inves de tipar na mao

export interface GymsRepository {
  findById(id: string): Promise<Gym | null>
}
