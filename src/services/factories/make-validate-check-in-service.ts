import { DrizzleCheckInsRepository } from '@/repositories/drizzle/drizzle-check-ins-repository'
import { ValidateCheckInService } from '../validate-check-in-service'

export function makeValidateCheckInService() {
  const checkInsRepository = new DrizzleCheckInsRepository()
  const service = new ValidateCheckInService(checkInsRepository)

  return service
}
