import { DrizzleUsersRepository } from '@/repositories/drizzle/drizzle-users-repository'
import { AuthenticateUserService } from '../authenticate-service'

export function makeAuthenticateService() {
  const usersRepository = new DrizzleUsersRepository()
  const authenticateService = new AuthenticateUserService(usersRepository)

  return authenticateService
}
