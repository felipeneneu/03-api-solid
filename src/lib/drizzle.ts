import { drizzle } from 'drizzle-orm/libsql'
import { env } from '@/env'
import * as schema from '../db/index'

export const db = drizzle(env.DATABASE_URL, {
  schema,
})
