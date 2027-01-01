import { hash } from 'bcryptjs'
import type { FastifyInstance } from 'fastify'
import request from 'supertest'
import { userTable } from '@/db'
import { db } from '@/lib/drizzle'

export async function createAndAuthenticateUser(
  app: FastifyInstance,
  isAdmin: boolean = false,
) {
  await db.insert(userTable).values({
    name: 'Luffy',
    email: 'luffy@chapeudepalha.com',
    password_hash: await hash('123456', 6),
    role: isAdmin ? 'ADMIN' : 'MEMBER',
  })

  const authResponse = await request(app.server).post('/sessions').send({
    email: 'luffy@chapeudepalha.com',
    password: '123456',
  })

  const { token } = authResponse.body

  return { token }
}
