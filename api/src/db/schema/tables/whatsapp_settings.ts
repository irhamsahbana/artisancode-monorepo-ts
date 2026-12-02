import { pgTable, text } from 'drizzle-orm/pg-core'

import { defaultId, timestamps } from './helpers'

// ---------------------------------------------------------------------------
// WhatsappSettings (single-row: primary gowa device for outbound system messages)
// ---------------------------------------------------------------------------
export const whatsappSettings = pgTable('whatsapp_settings', {
  id: defaultId,
  // Which gowa device (X-Device-Id) sends outbound system messages (login
  // confirmation, broadcasts, birthday greetings, notifications) when multiple
  // devices are connected. Null until an admin picks one in Settings > Koneksi WhatsApp.
  deviceId: text('device_id'),
  ...timestamps,
})
