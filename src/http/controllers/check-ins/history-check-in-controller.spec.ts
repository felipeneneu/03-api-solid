import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '@/app'
import { checkInTable, userTable } from '@/db'
import { db } from '@/lib/drizzle'
import { createAndAuthenticateUser } from '@/utils/test/create-and-authenticate-user'

describe('Check-in History (e2e)', () => {
  beforeAll(async () => {
    await app.ready()
  })
  afterAll(async () => {
    await app.close()
  })

  it('should be able to list the history of check-ins', async () => {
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

    await db.insert(checkInTable).values([
      {
        user_id: user.id,
        gym_id: gym.id,
      },
      {
        user_id: user.id,
        gym_id: gym.id,
      },
    ])

    const response = await request(app.server)
      .get('/check-ins/history')
      .set('Authorization', `Bearer ${token}`)
      .send()

    expect(response.statusCode).toEqual(200)
    expect(response.body.checkIns).toEqual([
      expect.objectContaining({
        gym_id: gym.id,
        user_id: user.id,
      }),
      expect.objectContaining({
        gym_id: gym.id,
        user_id: user.id,
      }),
    ])
  })
})
