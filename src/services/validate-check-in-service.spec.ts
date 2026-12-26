import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryCheckInsRepository } from '@/repositories/in-memory-repository/memory-check-ins-repository'
import { LateCheckInValidationError } from './errors/late-check-in-validation-error'
import { ResourceNotFoundError } from './errors/resource-not-found-error'
import { ValidateCheckInService } from './validate-check-in-service'

let checkInsRepository: MemoryCheckInsRepository
let sut: ValidateCheckInService

describe('Validate CheckIn Service', () => {
  beforeEach(async () => {
    checkInsRepository = new MemoryCheckInsRepository()
    sut = new ValidateCheckInService(checkInsRepository)

    // gymsRepository.create({
    //   id: 'gym-01',
    //   title: 'Academia do Zoro',
    //   description: 'Academia do Zoro',
    //   phone: '123456789',
    //   latitude: -22.278682,
    //   longitude: -48.5487495,
    // })

    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should be able validate the check-in', async () => {
    // vi.setSystemTime(new Date(2026, 0, 20, 8, 0, 0))

    const createdCheckIn = await checkInsRepository.create({
      gym_id: 'gym-01',
      user_id: 'luffy',
    })

    const { checkIn } = await sut.execute({
      checkInId: createdCheckIn.id,
    })

    expect(checkIn.validated_at).toEqual(expect.any(Date))
    expect(checkInsRepository.items[0]?.validated_at).toEqual(expect.any(Date))
  })

  it('should not be able validate an inexistent check-in', async () => {
    await expect(() =>
      sut.execute({
        checkInId: 'alooo',
      }),
    ).rejects.toBeInstanceOf(ResourceNotFoundError)
  })

  it('should not be able to validate the check-in after 20 minutes of its creation', async () => {
    vi.setSystemTime(new Date(2026, 0, 1, 13, 40))

    const createdCheckIn = await checkInsRepository.create({
      gym_id: 'gym-01',
      user_id: 'luffy',
    })

    const twentyOneMinutesInMs = 1000 * 60 * 21

    vi.advanceTimersByTime(twentyOneMinutesInMs)

    await expect(() =>
      sut.execute({
        checkInId: createdCheckIn.id,
      }),
    ).rejects.toBeInstanceOf(LateCheckInValidationError)
  })
})
