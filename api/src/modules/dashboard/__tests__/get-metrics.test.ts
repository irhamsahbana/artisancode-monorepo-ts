import { describe, expect, it } from 'bun:test'
import { PgDialect } from 'drizzle-orm/pg-core'

import { getDashboardMetrics } from '@/adapter/secondary/repository/dashboard/dashboard.repo/get-metrics'
import type { Executor } from '@/common/executor'

import type { SQL } from 'drizzle-orm'

const dialect = new PgDialect()

describe('DashboardRepo.getMetrics ordering', () => {
  it('orders bySegmentation, byArea, and byPotential by count desc then name/potential asc', async () => {
    const capturedOrders: { keys: string[]; orderSql: string }[] = []

    const fakeExec = {
      select(fields: Record<string, unknown>) {
        const keys = Object.keys(fields)
        let orderSql = ''
        const builder = {
          from() {
            return builder
          },
          leftJoin() {
            return builder
          },
          where() {
            return builder
          },
          groupBy() {
            return builder
          },
          orderBy(...exprs: SQL[]) {
            orderSql = exprs.map((e) => dialect.sqlToQuery(e).sql).join(', ')
            return builder
          },
          then(resolve: (val: unknown) => void) {
            if (orderSql) capturedOrders.push({ keys, orderSql })
            return Promise.resolve([]).then(resolve)
          },
        }
        return builder
      },
    } as unknown as Executor

    await getDashboardMetrics(fakeExec)

    const bySegmentation = capturedOrders.find((q) => q.keys.includes('segmentationId'))
    const byArea = capturedOrders.find((q) => q.keys.includes('areaId'))
    const byPotential = capturedOrders.find((q) => q.keys.includes('potential'))

    expect(bySegmentation?.orderSql).toContain('count(*)::int desc')
    expect(bySegmentation?.orderSql).toContain('"categories"."name" asc')

    expect(byArea?.orderSql).toContain('count(*)::int desc')
    expect(byArea?.orderSql).toContain('"categories"."name" asc')

    expect(byPotential?.orderSql).toContain('count(*)::int desc')
    expect(byPotential?.orderSql).toContain('"customers"."potential" asc')
  })
})
