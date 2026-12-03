import { withSpan } from '@artisancode/observability'

import { customerFieldContext, decryptOptional } from '@/common/encryption'
import type { Executor } from '@/common/executor'
import { ICustomerRepo } from '@/contracts/customer.contract'
import { customers } from '@/db/schema'
import * as Entity from '@/entities/customer.entity'

import { createCustomer, createCustomers } from './customer.repo/create'
import { deleteCustomer } from './customer.repo/delete'
import { findCustomerById } from './customer.repo/find-by-id'
import { findCustomersByNames } from './customer.repo/find-customers-by-names'
import { findCustomerList } from './customer.repo/find-list'
import { updateCustomer } from './customer.repo/update'

export interface CustomerRepoDeps {
  toEntity: (data: typeof customers.$inferSelect) => Entity.Customer
  exec?: Executor
}

export function toCustomerEntity(data: typeof customers.$inferSelect): Entity.Customer {
  return {
    id: data.id,
    name: data.name,
    categoryId: data.categoryId,
    segmentationId: data.segmentationId,
    areaId: data.areaId,
    status: data.status,
    potential: data.potential,
    hasContractHistory: data.hasContractHistory,
    lastRevenue: data.lastRevenue,
    lastContractYear: data.lastContractYear,
    companyType: data.companyType,
    address: data.address,
    npwp: decryptOptional(data.npwp, customerFieldContext(data.id, 'npwp')),
    skt: decryptOptional(data.skt, customerFieldContext(data.id, 'skt')),
    companyEmail: data.companyEmail,
    phone: data.phone,
    fax: data.fax,
    phoneCountryCode: data.phoneCountryCode,
    faxCountryCode: data.faxCountryCode,
    website: data.website,
    notes: decryptOptional(data.notes, customerFieldContext(data.id, 'notes')),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    deletedAt: data.deletedAt,
  }
}

export function createCustomerRepo(): ICustomerRepo {
  const deps: CustomerRepoDeps = { toEntity: toCustomerEntity }

  return {
    create: (req) => withSpan('CustomerRepo.create', () => createCustomer(deps, req)),
    createMany: (reqs) => withSpan('CustomerRepo.createMany', () => createCustomers(deps, reqs)),
    findById: (id) => withSpan('CustomerRepo.findById', () => findCustomerById(deps, id)),
    findList: (req) => withSpan('CustomerRepo.findList', () => findCustomerList(deps, req)),
    update: (req) => withSpan('CustomerRepo.update', () => updateCustomer(deps, req)),
    delete: (id) => withSpan('CustomerRepo.delete', () => deleteCustomer(id)),
    findCustomersByNames: (names) =>
      withSpan('CustomerRepo.findCustomersByNames', () => findCustomersByNames(deps, names)),
  }
}
