import { DrizzleGymsRepository } from '@/repositories/drizzle/drizzle-gyms-repository'
import { FetchNearbyService } from '../fetch-nearby-gyms'

export function makeFetchNearbyGymsService() {
  const gymsRepository = new DrizzleGymsRepository()
  const service = new FetchNearbyService(gymsRepository)

  return service
}
