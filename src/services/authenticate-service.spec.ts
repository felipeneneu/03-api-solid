import { hash } from 'bcryptjs'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryUsersRepository } from '@/repositories/in-memory-repository/memory-users-repository'
import { AuthenticateUserService } from './authenticate-service'
import { InvalidCredentialsError } from './errors/invalid-credentials-error'

let usersRepository: MemoryUsersRepository
let sut: AuthenticateUserService
describe('Authenticate Use Service', () => {
  beforeEach(() => {
    usersRepository = new MemoryUsersRepository()
    sut = new AuthenticateUserService(usersRepository)
  })

  it('should be able to authenticate a user', async () => {
    await usersRepository.create({
      name: 'Sanji',
      email: 'sanji@email.com',
      password_hash: await hash('123456', 6),
    })

    const { user } = await sut.execute({
      email: 'sanji@email.com',
      password: '123456',
    })

    expect(user.id).toEqual(expect.any(String))
  })

  it('should not be able to authenticate with wrong email', async () => {
    await expect(() =>
      sut.execute({
        email: 'sanji@email.com',
        password: '123456',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })

  it('should not be able to authenticate with wrong password', async () => {
    await expect(() =>
      sut.execute({
        email: 'sanji@email.com',
        password: '123456',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })
})
