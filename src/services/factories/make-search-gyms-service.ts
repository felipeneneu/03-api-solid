import { DrizzleGymsRepository } from '@/repositories/drizzle/drizzle-gyms-repository'
import { SearchGymsService } from '../search-gyms-service'

export function makeSearchGymsService() {
  const gymsRepository = new DrizzleGymsRepository()
  const service = new SearchGymsService(gymsRepository)

  return service
}
