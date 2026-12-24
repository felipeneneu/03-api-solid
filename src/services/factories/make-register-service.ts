import { DrizzleUsersRepository } from '@/repositories/drizzle/drizzle-users-repository'
import { RegisterService } from '../register-service'

export function makeRegisterService() {
  const usersRepository = new DrizzleUsersRepository()
  const registerService = new RegisterService(usersRepository)

  return registerService
}
