import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '@/app'
import { checkInTable, userTable } from '@/db'
import { db } from '@/lib/drizzle'
import { createAndAuthenticateUser } from '@/utils/test/create-and-authenticate-user'

describe('Validate Check-in (e2e)', () => {
  beforeAll(async () => {
    await app.ready()
  })
  afterAll(async () => {
    await app.close()
  })

  it('should be able to validate a check-in', async () => {
    const { token } = await createAndAuthenticateUser(app, true)
    const [user] = await db.select().from(userTable)

    const createGymResponse = await request(app.server)
      .post('/gyms/create')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Academia do Zoro',
        description: 'Academia do Zoro',
        phone: '123456789',
        latitude: -22.278682,
        longitude: -48.5487495,
      })

    const { gym } = createGymResponse.body

    if (!user) {
      throw new Error('User not found')
    }

    const [checkIn] = await db
      .insert(checkInTable)
      .values({
        user_id: user.id,
        gym_id: gym.id,
      })
      .returning()

    if (!checkIn) {
      throw new Error('Check-in not found')
    }

    const response = await request(app.server)
      .patch(`/check-ins/${checkIn.id}/validate`)
      .set('Authorization', `Bearer ${token}`)
      .send()

    expect(response.statusCode).toEqual(204)

    const newDateCheckIn = await db.query.checkInTable.findFirst({
      where: (check_ins, { eq }) => eq(check_ins.id, checkIn.id),
    })

    if (!newDateCheckIn) {
      throw new Error('Check-in not found')
    }

    expect(newDateCheckIn.validated_at).toEqual(expect.any(Date))
  })
})
