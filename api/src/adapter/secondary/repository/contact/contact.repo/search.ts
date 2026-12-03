import { and, eq, ilike, isNull, or } from 'drizzle-orm'

import { getExecutor } from '@/common/executor'
import { contacts, customers } from '@/db/schema'
import * as ContactEntity from '@/entities/contact.entity'

import { toCustomerEntity } from '../../customer/customer.repo'
import { toContactEntity } from '../contact.repo'

async function queryContacts(
  q?: string,
  filters?: {
    gender?: string
    religion?: string
    segmentationId?: string
    customerStatus?: string
  },
): Promise<ContactEntity.ContactSearchResult[]> {
  const conditions = [isNull(contacts.deletedAt), isNull(customers.deletedAt)]

  if (q) {
    const pattern = `%${q}%`
    const matchesQuery = or(
      ilike(contacts.name, pattern),
      ilike(contacts.position, pattern),
      ilike(customers.name, pattern),
    )
    if (matchesQuery) conditions.push(matchesQuery)
  }

  // Personal fields (gender/religion) live on the contact, not the customer.
  // religion is encrypted at rest, so it is filtered in JS after decryption below.
  if (filters?.gender) {
    conditions.push(eq(contacts.gender, filters.gender as 'male' | 'female'))
  }
  if (filters?.segmentationId) {
    conditions.push(eq(customers.segmentationId, filters.segmentationId))
  }
  if (filters?.customerStatus) {
    conditions.push(
      eq(customers.status, filters.customerStatus as 'active' | 'inactive' | 'prospect'),
    )
  }

  const rows = await getExecutor()
    .select({ contact: contacts, customer: customers })
    .from(contacts)
    .innerJoin(customers, eq(contacts.customerId, customers.id))
    .where(and(...conditions))
    .orderBy(contacts.name, contacts.id)

  const mapped = rows.map((row) => ({
    contact: toContactEntity(row.contact),
    customer: toCustomerEntity(row.customer),
  }))

  if (filters?.religion) {
    return mapped.filter((r) => r.contact.religion === filters.religion)
  }

  return mapped
}

// Flat, ungrouped, unpaginated — used by pickers (broadcast targeting,
// project/birthday contact lookups) that need the full matching set.
export async function searchContacts(q?: string): Promise<ContactEntity.ContactSearchResult[]> {
  return queryContacts(q)
}

// Same person can appear as a separate Contact row per company ("pinjam
// perusahaan") — group by name so pagination counts people, not raw rows,
// and one person's full company list always lands on a single page. Used by
// the Key Person directory view only.
function groupByPerson(
  results: ContactEntity.ContactSearchResult[],
): ContactEntity.ContactPersonGroup[] {
  const groups = new Map<string, ContactEntity.ContactPersonGroup>()
  for (const r of results) {
    const key = r.contact.name.trim().toLowerCase()
    const group = groups.get(key)
    if (group) {
      group.entries.push(r)
    } else {
      groups.set(key, { name: r.contact.name, entries: [r] })
    }
  }
  return Array.from(groups.values())
}

export async function searchContactPersons(
  req: ContactEntity.SearchContactsReq,
): Promise<ContactEntity.ContactPersonGroupList> {
  const { q, pagination = {}, gender, religion, segmentationId, customerStatus } = req
  const { page = 1, per_page = 10 } = pagination

  const results = await queryContacts(q, { gender, religion, segmentationId, customerStatus })
  const groups = groupByPerson(results).sort((a, b) => a.name.localeCompare(b.name))
  const total = groups.length
  const offset = (page - 1) * per_page

  return {
    items: groups.slice(offset, offset + per_page),
    pagination: { total, page, per_page, last_page: Math.max(1, Math.ceil(total / per_page)) },
  }
}
