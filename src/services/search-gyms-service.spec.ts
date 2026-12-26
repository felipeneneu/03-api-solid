import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryGymsRepository } from '@/repositories/in-memory-repository/memory-gyms-repository'
import { SearchGymsService } from './search-gyms-service'

let gymsRepository: MemoryGymsRepository
let sut: SearchGymsService

describe('Search Gyms Service', () => {
  beforeEach(async () => {
    gymsRepository = new MemoryGymsRepository()
    sut = new SearchGymsService(gymsRepository)
  })

  it('should be able to search for gyms', async () => {
    await gymsRepository.create({
      title: 'Academia do Zoro',
      description: 'Academia do Zoro',
      phone: '123456789',
      latitude: -22.278682,
      longitude: -48.5487495,
    })

    await gymsRepository.create({
      title: 'Academia do Luffy',
      description: 'Academia do Luffy',
      phone: '123456789',
      latitude: -22.278682,
      longitude: -48.5487495,
    })
    const { gyms } = await sut.execute({
      query: 'do Luffy',
      page: 1,
    })

    expect(gyms).toHaveLength(1)
    expect(gyms).toEqual([
      expect.objectContaining({ title: 'Academia do Luffy' }),
    ])
  })

  it('should be able to fetch paginated gyms search', async () => {
    for (let i = 1; i <= 22; i++) {
      await gymsRepository.create({
        title: `Academia do Luffy ${i}`,
        description: 'Academia do Luffy',
        phone: '123456789',
        latitude: -22.278682,
        longitude: -48.5487495,
      })
    }

    const { gyms } = await sut.execute({
      query: 'Academia do Luffy',
      page: 2,
    })

    expect(gyms).toHaveLength(2)
    expect(gyms).toEqual([
      expect.objectContaining({ title: 'Academia do Luffy 21' }),
      expect.objectContaining({ title: 'Academia do Luffy 22' }),
    ])
  })
})
