// import type { gymTable } from '@/db'

export interface Gym {
  id: string
  title: string
  description: string | null
  phone: string | null
  latitude: number
  longitude: number
}

export interface CreateGymInput {
  id?: string | undefined
  title: string
  description: string | null
  phone: string | null
  latitude: number
  longitude: number
}

export interface FindManyNearbyParams {
  latitude: number
  longitude: number
}

// type _Preview = typeof gymTable.$inferInsert

// export type Gym2 = typeof gymTable.$inferSelect // se sempre mantiver o drizzle orm podemos usar ao inves de tipar na mao

export interface GymsRepository {
  findById(id: string): Promise<Gym | null>
  findManyNearby(params: FindManyNearbyParams): Promise<Gym[]>
  searchMany(query: string, page: number): Promise<Gym[]>
  create(data: CreateGymInput): Promise<Gym>
}
