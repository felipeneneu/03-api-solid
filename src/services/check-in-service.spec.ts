import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryCheckInsRepository } from '@/repositories/in-memory-repository/memory-check-ins-repository'
import { MemoryGymsRepository } from '@/repositories/in-memory-repository/memory-gyms-repository'
import { CheckInService } from './check-in-service'
import { MaxDistanceError } from './errors/max-distance-error'
import { MaxNumberOfCheckInsError } from './errors/max-number-of-check-ins-error'

let checkInsRepository: MemoryCheckInsRepository
let gymsRepository: MemoryGymsRepository
let sut: CheckInService

describe('CheckIn Service', () => {
  beforeEach(async () => {
    checkInsRepository = new MemoryCheckInsRepository()
    gymsRepository = new MemoryGymsRepository()
    sut = new CheckInService(checkInsRepository, gymsRepository)

    gymsRepository.create({
      id: 'gym-01',
      title: 'Academia do Zoro',
      description: 'Academia do Zoro',
      phone: '123456789',
      latitude: -22.278682,
      longitude: -48.5487495,
    })

    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should be able to check in', async () => {
    vi.setSystemTime(new Date(2026, 0, 20, 8, 0, 0))

    const { checkIn } = await sut.execute({
      gymId: 'gym-01',
      userId: 'user-01',
      userLatitude: -22.278682,
      userLongitude: -48.5487495,
    })

    expect(checkIn.id).toEqual(expect.any(String))
  })

  // red, green, refactor

  it('should not be able to check in twice in the same day', async () => {
    vi.setSystemTime(new Date(2026, 0, 20, 8, 0, 0))

    await sut.execute({
      gymId: 'gym-01',
      userId: 'user-01',
      userLatitude: -22.278682,
      userLongitude: -48.5487495,
    })

    await expect(() =>
      sut.execute({
        gymId: 'gym-01',
        userId: 'user-01',
        userLatitude: -22.278682,
        userLongitude: -48.5487495,
      }),
    ).rejects.toBeInstanceOf(MaxNumberOfCheckInsError)
  })

  it('should be able to check in twice but in different days', async () => {
    vi.setSystemTime(new Date(2026, 0, 20, 8, 0, 0))

    await sut.execute({
      gymId: 'gym-01',
      userId: 'user-01',
      userLatitude: -22.278682,
      userLongitude: -48.5487495,
    })

    vi.setSystemTime(new Date(2026, 0, 21, 8, 0, 0))

    const { checkIn } = await sut.execute({
      gymId: 'gym-01',
      userId: 'user-01',
      userLatitude: -22.278682,
      userLongitude: -48.5487495,
    })

    expect(checkIn.id).toEqual(expect.any(String))
  })

  it('should not be able to check in on distant gym', async () => {
    vi.setSystemTime(new Date(2026, 0, 20, 8, 0, 0))

    gymsRepository.items.push({
      id: 'gym-02',
      title: 'Academia do Zoro',
      description: '',
      latitude: -22.2703026,
      longitude: -48.5263477,
      phone: '',
    })

    await expect(() =>
      sut.execute({
        gymId: 'gym-02',
        userId: 'user-01',
        userLatitude: -22.278682,
        userLongitude: -48.5487495,
      }),
    ).rejects.toBeInstanceOf(MaxDistanceError)
  })
})
