import { DrizzleCheckInsRepository } from '@/repositories/drizzle/drizzle-check-ins-repository'
import { GetUserMetricsService } from '../get-user-metrics-service'

export function makeGetUserMetricsService() {
  const checkInsRepository = new DrizzleCheckInsRepository()
  const service = new GetUserMetricsService(checkInsRepository)

  return service
}
