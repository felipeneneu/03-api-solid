import { DrizzleGymsRepository } from '@/repositories/drizzle/drizzle-gyms-repository'
import { CreateGymService } from '../create-gym-service'

export function makeCreateGymService() {
  const gymsRepository = new DrizzleGymsRepository()
  const service = new CreateGymService(gymsRepository)

  return service
}
