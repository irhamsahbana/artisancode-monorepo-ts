import { desc } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import type { SystemMailSettingsRecord } from '@/contracts/system_mail.contract'
import { systemMailSettings } from '@/db/schema'

export async function getSystemMail(): Promise<SystemMailSettingsRecord | null> {
  const [row] = await getExecutor()
    .select()
    .from(systemMailSettings)
    .orderBy(desc(systemMailSettings.updatedAt))
    .limit(1)
  return row ?? null
}
