import { describe, expect, it } from 'bun:test'
import { PgDialect } from 'drizzle-orm/pg-core'

import type { CustomerRepoDeps } from '@/adapter/secondary/repository/customer/customer.repo'
import { findCustomerList } from '@/adapter/secondary/repository/customer/customer.repo/find-list'
import type { Executor } from '@/common/executor'
import { customers } from '@/db/schema'
import type { Customer } from '@/entities/customer.entity'

import type { SQL } from 'drizzle-orm'

const dialect = new PgDialect()

function makeRow(id: string, name: string, createdAt: Date): typeof customers.$inferSelect {
  return {
    id,
    name,
    categoryId: null,
    segmentationId: null,
    areaId: null,
    status: 'active',
    potential: 'medium',
    hasContractHistory: false,
    lastRevenue: null,
    lastContractYear: null,
    companyType: null,
    address: null,
    npwp: null,
    skt: null,
    companyEmail: null,
    phone: null,
    phoneCountryCode: '62',
    fax: null,
    faxCountryCode: '62',
    website: null,
    notes: null,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  }
}

function makeFakeExecutor(rows: (typeof customers.$inferSelect)[]): Executor {
  return {
    select(fields?: Record<string, unknown>) {
      let orderSql = ''
      let limitVal = rows.length
      let offsetVal = 0

      const builder = {
        from() {
          return builder
        },
        where() {
          return builder
        },
        orderBy(...exprs: SQL[]) {
          orderSql = exprs.map((e) => dialect.sqlToQuery(e).sql).join(', ')
          return builder
        },
        limit(n: number) {
          limitVal = n
          return builder
        },
        offset(n: number) {
          offsetVal = n
          return builder
        },
        then(resolve: (val: unknown) => void) {
          if (fields && 'count' in fields) {
            return Promise.resolve([{ count: rows.length }]).then(resolve)
          }

          // Simulate Postgres: rows with equal created_at have arbitrary order
          // unless a unique tiebreaker (id desc) is present in ORDER BY.
          const hasIdTiebreaker = /"customers"\."id"\s+desc/i.test(orderSql)
          const sorted = [...rows].sort((a, b) => {
            const timeDiff = b.createdAt.getTime() - a.createdAt.getTime()
            if (timeDiff !== 0) return timeDiff
            if (!hasIdTiebreaker) {
              return Math.random() - 0.5
            }
            return b.id.localeCompare(a.id)
          })
          return Promise.resolve(sorted.slice(offsetVal, offsetVal + limitVal)).then(resolve)
        },
      }
      return builder
    },
  } as unknown as Executor
}

describe('CustomerRepo.findList deterministic pagination', () => {
  it('orders by created_at desc, id desc and returns no duplicates or missing rows when created_at is equal', async () => {
    const sameTime = new Date('2026-01-01T00:00:00.000Z')
    const rows = Array.from({ length: 12 }, (_, i) =>
      makeRow(
        `01900000-0000-7000-8000-${String(i + 1).padStart(12, '0')}`,
        `Customer ${i + 1}`,
        sameTime,
      ),
    )

    const deps: CustomerRepoDeps = {
      toEntity: (r) => r as unknown as Customer,
      exec: makeFakeExecutor(rows),
    }

    const page1 = await findCustomerList(deps, { pagination: { page: 1, per_page: 5 } })
    const page2 = await findCustomerList(deps, { pagination: { page: 2, per_page: 5 } })
    const page3 = await findCustomerList(deps, { pagination: { page: 3, per_page: 5 } })

    const allIds = [
      ...page1.items.map((c) => c.id),
      ...page2.items.map((c) => c.id),
      ...page3.items.map((c) => c.id),
    ]

    expect(allIds).toHaveLength(12)
    expect(new Set(allIds).size).toBe(12)
    expect(allIds).toEqual(rows.map((r) => r.id).reverse())
  })
})
