import { and, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm'

import { hashPassword } from '../../src/common/encryption'
import { users } from '../../src/db/schema'
import { client, db } from '../../src/db/seed/client'

export interface UserSummary {
  id: string
  name: string
  username: string
  email: string
}

const columns = {
  id: users.id,
  name: users.name,
  username: users.username,
  email: users.email,
}

export async function searchUsers(query: string): Promise<UserSummary[]> {
  if (!query) {
    return db.select(columns).from(users).where(isNull(users.deletedAt))
  }
  const pattern = `%${query}%`
  return db
    .select(columns)
    .from(users)
    .where(
      and(
        isNull(users.deletedAt),
        or(ilike(users.email, pattern), ilike(users.username, pattern)),
      ),
    )
}

export async function setUserPassword(userId: string, newPassword: string): Promise<void> {
  await db
    .update(users)
    .set({ password: await hashPassword(newPassword) })
    .where(eq(users.id, userId))
}

export async function isEmailTaken(email: string, exceptUserId: string): Promise<boolean> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        isNull(users.deletedAt),
        eq(sql`lower(${users.email})`, email.toLowerCase()),
        ne(users.id, exceptUserId),
      ),
    )
    .limit(1)
  return rows.length > 0
}

export async function setUserEmail(userId: string, newEmail: string): Promise<void> {
  await db.update(users).set({ email: newEmail }).where(eq(users.id, userId))
}

export function closeDb(): Promise<void> {
  return client.end()
}
