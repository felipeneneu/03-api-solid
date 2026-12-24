import { compare } from 'bcryptjs'
import { beforeEach, describe, expect, it } from 'vitest'
import { MemoryUsersRepository } from '@/repositories/in-memory-repository/memory-users-repository'
import { UserAlreadyExistisError } from './errors/user-already-existis-error'
import { RegisterService } from './register-service'

let usersRepository: MemoryUsersRepository
let sut: RegisterService

describe('Register Service', () => {
  beforeEach(() => {
    usersRepository = new MemoryUsersRepository()
    sut = new RegisterService(usersRepository)
  })
  it('should be able to register a new user', async () => {
    const { user } = await sut.execute({
      name: 'Sanji',
      email: 'sanji@email.com',
      password: '123456',
    })

    expect(user.id).toEqual(expect.any(String))
  })

  it('should hash user password upon registration', async () => {
    const { user } = await sut.execute({
      name: 'Sanji',
      email: 'sanji@email.com',
      password: '123456',
    })

    const isPasswordCorrectlyHashed = await compare(
      '123456',
      user.password_hash,
    )

    expect(isPasswordCorrectlyHashed).toBe(true)
  })

  it('should not be able to register with same email twice', async () => {
    const email = 'sanji@email.com'

    await sut.execute({
      name: 'Sanji',
      email,
      password: '123456',
    })

    await expect(() =>
      sut.execute({
        name: 'Sanji',
        email,
        password: '123456',
      }),
    ).rejects.toBeInstanceOf(UserAlreadyExistisError)
  })
})
