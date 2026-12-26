import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryGymsRepository } from '@/repositories/in-memory-repository/memory-gyms-repository'
import { CreateGymService } from './create-gym-service'

let gymsRepository: MemoryGymsRepository
let sut: CreateGymService

describe('Create Gym Service', () => {
  beforeEach(() => {
    gymsRepository = new MemoryGymsRepository()
    sut = new CreateGymService(gymsRepository)
  })
  it('should be able to register a new gym', async () => {
    const { gym } = await sut.execute({
      title: 'Academia do Zoro',
      description: 'Academia do Zoro',
      phone: '123456789',
      latitude: -22.278682,
      longitude: -48.5487495,
      // 10, 20, 23, 6, 43, 3 me da virada
    })

    expect(gym.id).toEqual(expect.any(String))
  })
})
