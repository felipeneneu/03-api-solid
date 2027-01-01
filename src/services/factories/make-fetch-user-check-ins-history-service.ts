import { DrizzleCheckInsRepository } from '@/repositories/drizzle/drizzle-check-ins-repository'
import { FetchUserCheckInsHistoryService } from '../fetch-user-check-ins-history-service'

export function makeFetchUserCheckInsHistoryService() {
  const checkInsRepository = new DrizzleCheckInsRepository()
  const service = new FetchUserCheckInsHistoryService(checkInsRepository)

  return service
}
