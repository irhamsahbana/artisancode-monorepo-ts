import { describe, expect, it } from 'bun:test'

import { contactFieldContext, encryptSecret } from '@/common/encryption'
import { filterBirthdayRecipients } from '@/modules/birthday_greeting/birthday_greeting.processor'

describe('filterBirthdayRecipients', () => {
  it('decrypts dateOfBirth and religion and filters matching recipients', () => {
    const id1 = '00000000-0000-0000-0000-000000000011'
    const id2 = '00000000-0000-0000-0000-000000000012'
    const id3 = '00000000-0000-0000-0000-000000000013'

    const recipients = filterBirthdayRecipients(
      [
        {
          contactId: id1,
          contactName: 'Match',
          whatsapp: '628111',
          dateOfBirth: encryptSecret('1990-12-03', contactFieldContext(id1, 'date_of_birth')),
          religion: encryptSecret('Islam', contactFieldContext(id1, 'religion')),
          gender: 'male',
        },
        {
          contactId: id2,
          contactName: 'Wrong Religion',
          whatsapp: '628222',
          dateOfBirth: encryptSecret('1992-12-03', contactFieldContext(id2, 'date_of_birth')),
          religion: encryptSecret('Kristen', contactFieldContext(id2, 'religion')),
          gender: 'female',
        },
        {
          contactId: id3,
          contactName: 'Wrong Date',
          whatsapp: '628333',
          dateOfBirth: encryptSecret('1992-01-01', contactFieldContext(id3, 'date_of_birth')),
          religion: encryptSecret('Islam', contactFieldContext(id3, 'religion')),
          gender: 'male',
        },
      ],
      'Islam',
      '12-03',
    )

    expect(recipients).toEqual([
      {
        contactId: id1,
        contactName: 'Match',
        whatsapp: '628111',
        gender: 'male',
      },
    ])
  })
})
