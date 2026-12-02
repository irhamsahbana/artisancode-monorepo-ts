import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import { loadScriptEnv } from '../../config/script-env'
import * as schema from '../schema'

// Standalone connection — does not go through the app's singleton
const { DATABASE_URL } = loadScriptEnv()

export const client = postgres(DATABASE_URL, { max: 1 })
export const db = drizzle(client, { schema })
