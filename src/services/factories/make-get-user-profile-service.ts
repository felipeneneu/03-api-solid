import { DrizzleUsersRepository } from '@/repositories/drizzle/drizzle-users-repository'
import { GetUserProfileService } from '../get-user-profile-service'

export function makeGetUserProfileService() {
  const usersRepository = new DrizzleUsersRepository()
  const service = new GetUserProfileService(usersRepository)

  return service
}
