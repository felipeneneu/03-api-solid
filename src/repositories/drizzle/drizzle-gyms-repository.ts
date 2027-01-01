import { sql } from 'drizzle-orm'
import { gymTable } from '@/db'
import { db } from '@/lib/drizzle'
import type {
  CreateGymInput,
  FindManyNearbyParams,
  Gym,
  GymsRepository,
} from '../gym-repository'

export class DrizzleGymsRepository implements GymsRepository {
  async findById(id: string) {
    const gym = await db.query.gymTable.findFirst({
      where: (gyms, { eq }) => eq(gyms.id, id),
    })
    return gym ?? null
  }

  async findManyNearby({ latitude, longitude }: FindManyNearbyParams) {
    const gyms = await db.all<Gym>(
      sql`
      SELECT *
      FROM ${gymTable}
      WHERE (
        6371 * acos(
          MIN(1.0, MAX(-1.0,
            cos(radians(${latitude})) *
            cos(radians(${gymTable.latitude})) *
            cos(radians(${gymTable.longitude}) - radians(${longitude})) +
            sin(radians(${latitude})) *
            sin(radians(${gymTable.latitude}))
          ))
        )
      ) <= 10
    `,
    )

    return gyms
  }

  async searchMany(query: string, page: number) {
    const gyms = await db.query.gymTable.findMany({
      where: (gyms, { like }) => like(gyms.title, `%${query}%`),
      limit: 20,
      offset: (page - 1) * 20,
    })

    return gyms
  }

  async create(data: CreateGymInput) {
    const [gym] = await db.insert(gymTable).values(data).returning()

    if (!gym) {
      throw new Error('Failed to create gym.')
    }

    return gym
  }
}
