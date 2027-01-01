import { DrizzleCheckInsRepository } from '@/repositories/drizzle/drizzle-check-ins-repository'
import { DrizzleGymsRepository } from '@/repositories/drizzle/drizzle-gyms-repository'
import { CheckInService } from '../check-in-service'

export function makeCheckInService() {
  const checkInsRepository = new DrizzleCheckInsRepository()
  const gymsRepository = new DrizzleGymsRepository()

  const service = new CheckInService(checkInsRepository, gymsRepository)

  return service
}
