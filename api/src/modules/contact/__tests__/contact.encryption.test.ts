import { describe, expect, it, mock } from 'bun:test'

import {
  type ContactEncryptedColumn,
  contactFieldContext,
  decryptSecret,
  encryptSecret,
} from '@/common/encryption'

// Capture rows written via getExecutor() so we can assert stored ciphertext vs returned plaintext.
const storedContacts: Record<string, unknown>[] = []
const storedJoinRows: { contact: Record<string, unknown>; customer: Record<string, unknown> }[] = []

function makeChain() {
  let pendingValues: Record<string, unknown>[] = []
  let pendingUpdate: Record<string, unknown> | null = null
  const chain = {
    insert: () => chain,
    values: (v: Record<string, unknown> | Record<string, unknown>[]) => {
      pendingValues = Array.isArray(v) ? v : [v]
      for (const row of pendingValues) {
        storedContacts.push({
          ...row,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        })
      }
      return chain
    },
    update: () => chain,
    set: (u: Record<string, unknown>) => {
      pendingUpdate = u
      return chain
    },
    select: () => chain,
    from: () => chain,
    innerJoin: () => chain,
    where: () => chain,
    orderBy: () => chain,
    limit: () => Promise.resolve(storedContacts.slice(0, 1)),
    returning: () => {
      if (pendingUpdate) {
        const last = storedContacts[storedContacts.length - 1]
        const updated = { ...last, ...pendingUpdate, updatedAt: new Date() }
        storedContacts[storedContacts.length - 1] = updated
        return Promise.resolve([updated])
      }
      return Promise.resolve(
        pendingValues.map((row) => ({
          ...row,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        })),
      )
    },
    then: (resolve: (v: unknown) => void) => resolve(storedJoinRows),
  }
  return chain
}

mock.module('@/common/executor', () => ({
  getExecutor: () => makeChain(),
  transactor: { withinTransaction: async (fn: () => Promise<unknown>) => fn() },
}))

const { createContactRepo } = await import('@/adapter/secondary/repository/contact/contact.repo')

const ENCRYPTED_FIELDS: { prop: string; col: ContactEncryptedColumn; value: string }[] = [
  { prop: 'dateOfBirth', col: 'date_of_birth', value: '1990-05-12' },
  { prop: 'birthPlace', col: 'birth_place', value: 'Surabaya' },
  { prop: 'address', col: 'address', value: 'Jl. Melati No. 10' },
  { prop: 'religion', col: 'religion', value: 'Islam' },
  { prop: 'spouseName', col: 'spouse_name', value: 'Siti Aminah' },
  { prop: 'spouseOccupation', col: 'spouse_occupation', value: 'Guru' },
  { prop: 'childrenNames', col: 'children_names', value: 'Budi, Ani' },
  { prop: 'childrenOccupation', col: 'children_occupation', value: 'Pelajar' },
  { prop: 'profiling', col: 'profiling', value: 'Suka kopi hitam' },
  { prop: 'notes', col: 'notes', value: 'VIP decision maker' },
]

describe('ContactRepo encryption at rest', () => {
  it('stores ciphertext for all 10 personal columns, returns plaintext, and binds AAD to row+column', async () => {
    storedContacts.length = 0
    const repo = createContactRepo()

    const created = await repo.create({
      customer_id: 'cust-1',
      name: 'Andi Wijaya',
      position: 'Procurement',
      whatsapp: '628123456789',
      email: 'andi@example.com',
      landline: '021555123',
      gender: 'male',
      education: 'S1 Teknik Sipil',
      dateOfBirth: '1990-05-12',
      birthPlace: 'Surabaya',
      address: 'Jl. Melati No. 10',
      religion: 'Islam',
      spouseName: 'Siti Aminah',
      spouseOccupation: 'Guru',
      childrenNames: 'Budi, Ani',
      childrenOccupation: 'Pelajar',
      profiling: 'Suka kopi hitam',
      notes: 'VIP decision maker',
    })

    const raw = storedContacts[0]
    expect(raw.id).toBe(created.id)
    // Plaintext columns stay plaintext
    expect(raw.name).toBe('Andi Wijaya')
    expect(raw.whatsapp).toBe('628123456789')
    expect(raw.education).toBe('S1 Teknik Sipil')

    for (const { prop, col, value } of ENCRYPTED_FIELDS) {
      const cipherText = raw[prop] as string
      expect(cipherText).not.toBe(value)
      expect(decryptSecret(cipherText, contactFieldContext(created.id, col))).toBe(value)
      // Wrong row id must fail AAD check
      expect(() => decryptSecret(cipherText, contactFieldContext('other-row-id', col))).toThrow()
      // Read/entity returns plaintext
      expect((created as unknown as Record<string, unknown>)[prop]).toBe(value)
    }

    const found = await repo.findById(created.id)
    expect(found?.dateOfBirth).toBe('1990-05-12')
    expect(found?.religion).toBe('Islam')
  })

  it('keeps null and empty string as null without encrypting', async () => {
    storedContacts.length = 0
    const repo = createContactRepo()

    const created = await repo.create({
      customer_id: 'cust-1',
      name: 'Minimal Contact',
      religion: '',
      notes: undefined,
    })

    const raw = storedContacts[0]
    expect(raw.religion).toBeNull()
    expect(raw.notes).toBeNull()
    expect(created.religion).toBeNull()
    expect(created.notes).toBeNull()
  })

  it('encrypts updated columns and keeps empty string as null on update', async () => {
    storedContacts.length = 0
    const repo = createContactRepo()
    const created = await repo.create({
      customer_id: 'cust-1',
      name: 'Andi',
      religion: 'Islam',
      notes: 'initial',
    })

    const updated = await repo.update({
      id: created.id,
      customer_id: 'cust-1',
      religion: 'Kristen',
      notes: '',
    })

    const raw = storedContacts[0]
    expect(raw.religion).not.toBe('Kristen')
    expect(decryptSecret(raw.religion as string, contactFieldContext(created.id, 'religion'))).toBe(
      'Kristen',
    )
    expect(raw.notes).toBeNull()
    expect(updated?.religion).toBe('Kristen')
    expect(updated?.notes).toBeNull()
  })

  it('filters by religion in app code after decrypting in searchPersons', async () => {
    storedJoinRows.length = 0
    const id1 = '00000000-0000-0000-0000-000000000001'
    const id2 = '00000000-0000-0000-0000-000000000002'
    const baseCustomer = {
      id: 'cust-1',
      name: 'PT Maju',
      categoryId: null,
      segmentationId: null,
      areaId: null,
      status: 'active',
      potential: 'high',
      hasContractHistory: false,
      lastRevenue: null,
      lastContractYear: null,
      companyType: null,
      address: null,
      npwp: null,
      skt: null,
      companyEmail: null,
      phone: null,
      fax: null,
      phoneCountryCode: '62',
      faxCountryCode: '62',
      website: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    }
    const baseContact = {
      customerId: 'cust-1',
      position: null,
      whatsapp: '628111',
      countryCode: '62',
      email: null,
      landline: null,
      landlineCountryCode: '62',
      gender: 'male',
      birthPlace: null,
      dateOfBirth: null,
      education: null,
      address: null,
      spouseName: null,
      spouseOccupation: null,
      childrenNames: null,
      childrenOccupation: null,
      profiling: null,
      notes: null,
      isPrimary: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    }

    storedJoinRows.push(
      {
        contact: {
          ...baseContact,
          id: id1,
          name: 'Budi',
          religion: encryptSecret('Islam', contactFieldContext(id1, 'religion')),
        },
        customer: baseCustomer,
      },
      {
        contact: {
          ...baseContact,
          id: id2,
          name: 'Sari',
          religion: encryptSecret('Hindu', contactFieldContext(id2, 'religion')),
        },
        customer: baseCustomer,
      },
    )

    const repo = createContactRepo()
    const res = await repo.searchPersons({ religion: 'Hindu' })

    expect(res.items).toHaveLength(1)
    expect(res.items[0].name).toBe('Sari')
    expect(res.items[0].entries[0].contact.religion).toBe('Hindu')
  })
})
