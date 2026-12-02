import { getExecutor } from '@/common/executor'
import type { WhatsappSettings } from '@/contracts/whatsapp_settings.contract'
import { whatsappSettings } from '@/db/schema'

export async function findWhatsappSettings(): Promise<WhatsappSettings | null> {
  const [row] = await getExecutor().select().from(whatsappSettings).limit(1)
  return row ?? null
}
