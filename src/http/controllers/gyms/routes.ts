import type { FastifyInstance } from 'fastify'

import { verifyJwt } from '@/http/middlewares/verify-jwt'
import { verifyUserRole } from '@/http/middlewares/verify-user-role'
import { createGymsController } from './create-gyms-controller'
import { nearbyGymsController } from './nearby-gyms-controller'
import { searchGymsController } from './search-gyms-controller'

export async function gymsRoutes(app: FastifyInstance) {
  app.addHook('onRequest', verifyJwt)

  app.get('/gyms/search', searchGymsController)
  app.get('/gyms/nearby', nearbyGymsController)

  app.post(
    '/gyms/create',
    { onRequest: [verifyUserRole('ADMIN')] },
    createGymsController,
  )
}
