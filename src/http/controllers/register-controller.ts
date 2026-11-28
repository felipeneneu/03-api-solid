import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { DrizzleUsersRepository } from '@/repositories/drizzle/drizzle-users-repository'
import { UserAlreadyExistisError } from '@/services/errors/user-already-existis-error'
import { RegisterService } from '@/services/register-service'

export async function registerController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const registerBodySchema = z.object({
    name: z.string(),
    email: z.string().email(),
    password: z.string().min(6),
  })

  const { name, email, password } = registerBodySchema.parse(request.body)

  try {
    const usersRepository = new DrizzleUsersRepository()
    const registerService = new RegisterService(usersRepository)

    await registerService.execute({
      name,
      email,
      password,
    })
  } catch (err) {
    if (err instanceof UserAlreadyExistisError) {
      return reply.status(409).send({
        message: err.message,
      })
    }
    return reply.status(500).send() // TODO fix error
  }

  return reply.status(201).send()
}
