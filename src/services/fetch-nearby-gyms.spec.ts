import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryGymsRepository } from '@/repositories/in-memory-repository/memory-gyms-repository'
import { FetchNearbyService } from './fetch-nearby-gyms'

let gymsRepository: MemoryGymsRepository
let sut: FetchNearbyService

describe('Fetch Nearby Gyms Service', () => {
  beforeEach(async () => {
    gymsRepository = new MemoryGymsRepository()
    sut = new FetchNearbyService(gymsRepository)
  })

  it('should be able to fetch nearby gyms', async () => {
    await gymsRepository.create({
      title: 'Near Gym',
      description: 'Academia do Zoro',
      phone: '123456789',
      latitude: -22.278682,
      longitude: -48.5487495,
    })

    await gymsRepository.create({
      title: 'Far Gym',
      description: 'Academia do Luffy',
      phone: '123456789',
      latitude: -22.2520995,
      longitude: -48.3523482,
    })
    const { gyms } = await sut.execute({
      userLatitude: -22.278682,
      userLongitude: -48.5487495,
    })

    expect(gyms).toHaveLength(1)
    expect(gyms).toEqual([expect.objectContaining({ title: 'Near Gym' })])
  })
})
