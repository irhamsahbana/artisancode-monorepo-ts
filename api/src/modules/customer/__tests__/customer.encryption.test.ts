import { describe, expect, it, mock } from 'bun:test'

import { contactFieldContext, customerFieldContext, decryptSecret } from '@/common/encryption'
import type { ICategoryUsecase } from '@/contracts/category.contract'
import { createContactUsecase } from '@/modules/contact/contact.usecase'
import { executeImport } from '@/modules/customer/customer.usecase/execute-import'
import { generateTemplate } from '@/modules/customer/customer.usecase/generate-template'

const storedCustomers: Record<string, unknown>[] = []
const storedContacts: Record<string, unknown>[] = []

function makeExecutor() {
  let pendingTable: 'customers' | 'contacts' = 'customers'
  let pendingValues: Record<string, unknown>[] = []
  let pendingUpdate: Record<string, unknown> | null = null

  const chain = {
    insert: (table: Record<symbol, unknown>) => {
      pendingTable = String(Object.values(table).join(',')).includes('customerId')
        ? 'contacts'
        : 'customers'
      // Drizzle tables expose symbol Name; simpler check via column keys
      pendingTable = 'customerId' in table ? 'contacts' : 'customers'
      pendingUpdate = null
      return chain
    },
    values: (v: Record<string, unknown> | Record<string, unknown>[]) => {
      pendingValues = Array.isArray(v) ? v : [v]
      const target = pendingTable === 'contacts' ? storedContacts : storedCustomers
      for (const row of pendingValues) {
        target.push({
          ...row,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
        })
      }
      return chain
    },
    update: (table: Record<string, unknown>) => {
      pendingTable = 'customerId' in table ? 'contacts' : 'customers'
      return chain
    },
    set: (u: Record<string, unknown>) => {
      pendingUpdate = u
      return chain
    },
    select: () => chain,
    from: (table: Record<string, unknown>) => {
      pendingTable = 'customerId' in table ? 'contacts' : 'customers'
      return chain
    },
    where: () => chain,
    limit: () =>
      Promise.resolve((pendingTable === 'contacts' ? storedContacts : storedCustomers).slice(0, 1)),
    returning: () => {
      const target = pendingTable === 'contacts' ? storedContacts : storedCustomers
      if (pendingUpdate) {
        const last = target[target.length - 1]
        const updated = { ...last, ...pendingUpdate, updatedAt: new Date() }
        target[target.length - 1] = updated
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
  }
  return chain
}

mock.module('@/common/executor', () => ({
  getExecutor: () => makeExecutor(),
  transactor: { withinTransaction: async (fn: () => Promise<unknown>) => fn() },
}))

const { createCustomerRepo } = await import('@/adapter/secondary/repository/customer/customer.repo')
const { createContactRepo } = await import('@/adapter/secondary/repository/contact/contact.repo')

describe('CustomerRepo & CustomerImport encryption at rest', () => {
  it('encrypts npwp, skt, notes on create/update, keeps address plaintext, and returns plaintext on read', async () => {
    storedCustomers.length = 0
    const repo = createCustomerRepo()

    const created = await repo.create({
      name: 'PT Wika Beton',
      address: 'Jl. DI Panjaitan',
      npwp: '01.234.567.8-901.000',
      skt: 'SKT-99881',
      notes: 'Confidential customer notes',
    })

    const raw = storedCustomers[0]
    expect(raw.address).toBe('Jl. DI Panjaitan')
    expect(raw.npwp).not.toBe('01.234.567.8-901.000')
    expect(raw.skt).not.toBe('SKT-99881')
    expect(raw.notes).not.toBe('Confidential customer notes')

    expect(decryptSecret(raw.npwp as string, customerFieldContext(created.id, 'npwp'))).toBe(
      '01.234.567.8-901.000',
    )
    expect(decryptSecret(raw.skt as string, customerFieldContext(created.id, 'skt'))).toBe(
      'SKT-99881',
    )
    expect(decryptSecret(raw.notes as string, customerFieldContext(created.id, 'notes'))).toBe(
      'Confidential customer notes',
    )
    expect(() =>
      decryptSecret(raw.npwp as string, customerFieldContext('other-id', 'npwp')),
    ).toThrow()

    expect(created.npwp).toBe('01.234.567.8-901.000')
    expect(created.skt).toBe('SKT-99881')
    expect(created.notes).toBe('Confidential customer notes')

    const found = await repo.findById(created.id)
    expect(found?.npwp).toBe('01.234.567.8-901.000')
  })

  it('stores ciphertext for customers and key persons during executeImport', async () => {
    storedCustomers.length = 0
    storedContacts.length = 0

    const repo = createCustomerRepo()
    const contactRepo = createContactRepo()
    const contactUsecase = createContactUsecase(contactRepo)
    const categoryUsecase = {
      findList: async ({ group }: { group?: string }) => ({
        items: [
          {
            id: `${group}-1`,
            status: 'active',
            name:
              group === 'category'
                ? 'Precast'
                : group === 'segmentation'
                  ? 'Korporat'
                  : 'Jakarta Selatan',
          },
        ],
      }),
    } as unknown as ICategoryUsecase
    // Stub findCustomersByNames so import treats rows as new without needing SQL inArray mock
    repo.findCustomersByNames = async () => []

    const deps = { repo, contactUsecase, categoryUsecase }
    const file = await generateTemplate(deps)
    await executeImport(deps, { file, mode: 'skip' })

    expect(storedCustomers).toHaveLength(1)
    expect(storedContacts).toHaveLength(1)

    const custRaw = storedCustomers[0]
    const custId = custRaw.id as string
    expect(custRaw.npwp).not.toBe('01.234.567.8-901.000')
    expect(decryptSecret(custRaw.npwp as string, customerFieldContext(custId, 'npwp'))).toBe(
      '01.234.567.8-901.000',
    )
    expect(decryptSecret(custRaw.skt as string, customerFieldContext(custId, 'skt'))).toBe(
      'SKT-99881',
    )

    const kpRaw = storedContacts[0]
    const kpId = kpRaw.id as string
    expect(kpRaw.dateOfBirth).not.toBe('1980-08-17')
    expect(
      decryptSecret(kpRaw.dateOfBirth as string, contactFieldContext(kpId, 'date_of_birth')),
    ).toBe('1980-08-17')
    expect(decryptSecret(kpRaw.religion as string, contactFieldContext(kpId, 'religion'))).toBe(
      'Islam',
    )
    expect(decryptSecret(kpRaw.profiling as string, contactFieldContext(kpId, 'profiling'))).toBe(
      'Pengambil keputusan tender precast, hobi olahraga bulutangkis',
    )
  })
})
