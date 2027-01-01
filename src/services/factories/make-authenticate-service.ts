import { DrizzleUsersRepository } from '@/repositories/drizzle/drizzle-users-repository'
import { AuthenticateUserService } from '../authenticate-service'

export function makeAuthenticateService() {
  const usersRepository = new DrizzleUsersRepository()
  const service = new AuthenticateUserService(usersRepository)

  return service
}
