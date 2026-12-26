import { hash } from 'bcryptjs'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryUsersRepository } from '@/repositories/in-memory-repository/memory-users-repository'
import { InvalidCredentialsError } from './errors/invalid-credentials-error'
import { ResourceNotFoundError } from './errors/resource-not-found-error'
import { GetUserProfileService } from './get-user-profile-service'

let usersRepository: MemoryUsersRepository
let sut: GetUserProfileService
describe('Get User Profile Service', () => {
  beforeEach(() => {
    usersRepository = new MemoryUsersRepository()
    sut = new GetUserProfileService(usersRepository)
  })

  it('should be able to get user profile', async () => {
    const createdUser = await usersRepository.create({
      name: 'Sanji',
      email: 'sanji@email.com',
      password_hash: await hash('123456', 6),
    })

    const { user } = await sut.execute({
      userId: createdUser.id,
    })

    expect(user.id).toEqual(expect.any(String))
    expect(user.name).toEqual('Sanji')
  })

  it('should not be able to get user profile with invalid ID', async () => {
    await expect(() =>
      sut.execute({
        userId: 'non-existing-user-id',
      }),
    ).rejects.toBeInstanceOf(ResourceNotFoundError)
  })
})
