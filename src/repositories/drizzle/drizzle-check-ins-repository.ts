import dayjs from 'dayjs'
import { eq, gte } from 'drizzle-orm'
import { checkInTable } from '@/db'
import { db } from '@/lib/drizzle'
import type {
  CheckIn,
  CheckInInput,
  CheckInsRepository,
} from '../check-in-repository'

export class DrizzleCheckInsRepository implements CheckInsRepository {
  async findById(id: string) {
    const checkIn = await db.query.checkInTable.findFirst({
      where: (check_ins, { eq }) => eq(check_ins.id, id),
    })
    return checkIn ?? null
  }

  async findByUserIdOnDate(userId: string, date: Date) {
    const startOfTheDay = dayjs(date).startOf('date')
    const endOfTheDay = dayjs(date).endOf('date')

    const checkIn = await db.query.checkInTable.findFirst({
      where: (check_ins, { and, eq, gte, lte }) =>
        and(
          eq(check_ins.user_id, userId),
          gte(check_ins.created_at, startOfTheDay.toDate()),
          lte(check_ins.created_at, endOfTheDay.toDate()),
        ),
    })

    if (!checkIn) {
      return null
    }

    return checkIn
  }

  async findManyByUserId(userId: string, page: number) {
    const checkIns = await db.query.checkInTable.findMany({
      where: (check_ins, { eq }) => eq(check_ins.user_id, userId),
      limit: 20,
      offset: (page - 1) * 20,
    })

    return checkIns
  }

  async countByUserId(userId: string) {
    const count = await db.$count(
      checkInTable,
      eq(checkInTable.user_id, userId),
    )

    return count
  }

  async create(data: CheckInInput) {
    const [checkIn] = await db.insert(checkInTable).values(data).returning()

    if (!checkIn) {
      throw new Error('Failed to create user.')
    }

    return checkIn
  }

  async save(data: CheckIn) {
    const [checkIn] = await db
      .update(checkInTable)
      .set({
        validated_at: data.validated_at,
      })
      .where(eq(checkInTable.id, data.id))
      .returning()

    if (!checkIn) {
      throw new Error('Failed to validation check-in.')
    }
    return checkIn
  }
}
