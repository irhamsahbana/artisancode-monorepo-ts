import { eq, sql } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import type { WhatsappSettings } from '@/contracts/whatsapp_settings.contract'
import { whatsappSettings } from '@/db/schema'

export async function setWhatsappDeviceId(deviceId: string | null): Promise<WhatsappSettings> {
  const exec = getExecutor()
  const [existing] = await exec.select({ id: whatsappSettings.id }).from(whatsappSettings).limit(1)

  const [row] = existing
    ? await exec
        .update(whatsappSettings)
        .set({
          deviceId,
          updatedAt: sql`now()` as unknown as Date,
        })
        .where(eq(whatsappSettings.id, existing.id))
        .returning()
    : await exec.insert(whatsappSettings).values({ deviceId }).returning()

  return row
}
