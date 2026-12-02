import { eq } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import type { ISystemMailRepo, SystemMailSettingsRecord } from '@/contracts/system_mail.contract'
import { systemMailSettings } from '@/db/schema'

import { getSystemMail } from './get'

export async function upsertSystemMail(
  data: Parameters<ISystemMailRepo['upsert']>[0],
): Promise<SystemMailSettingsRecord> {
  const executor = getExecutor()
  const existing = await getSystemMail()

  if (existing) {
    const [updated] = await executor
      .update(systemMailSettings)
      .set({
        host: data.host,
        port: data.port,
        secure: data.secure,
        username: data.username,
        encryptedPassword: data.encryptedPassword,
        fromAddress: data.fromAddress,
        fromName: data.fromName,
        updatedBy: data.updatedBy ?? null,
        updatedAt: new Date(),
      })
      .where(eq(systemMailSettings.id, existing.id))
      .returning()
    return updated
  }

  const [created] = await executor
    .insert(systemMailSettings)
    .values({
      ...(data.id ? { id: data.id } : {}),
      host: data.host,
      port: data.port,
      secure: data.secure,
      username: data.username,
      encryptedPassword: data.encryptedPassword,
      fromAddress: data.fromAddress,
      fromName: data.fromName,
      updatedBy: data.updatedBy ?? null,
    })
    .returning()
  return created
}
