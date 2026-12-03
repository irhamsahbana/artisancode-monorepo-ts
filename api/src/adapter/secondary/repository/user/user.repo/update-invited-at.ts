import { eq } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { users } from '@/db/schema'

export async function updateUserInvitedAt(id: string, invitedAt: Date): Promise<void> {
  await getExecutor()
    .update(users)
    .set({ invitedAt, updatedAt: new Date() })
    .where(eq(users.id, id))
}
