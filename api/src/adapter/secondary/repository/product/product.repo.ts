import { withSpan } from '@artisancode/observability'

import { IProductRepo } from '@/contracts/product.contract'
import { products } from '@/db/schema'
import * as Entity from '@/entities/product.entity'

import { createProduct } from './product.repo/create'
import { deleteProduct } from './product.repo/delete'
import { findProductList } from './product.repo/find-list'
import { updateProduct } from './product.repo/update'

export interface ProductRepoDeps {
  toEntity: (data: typeof products.$inferSelect) => Entity.Product
}

function toEntity(data: typeof products.$inferSelect): Entity.Product {
  return {
    id: data.id,
    name: data.name,
    unit: data.unit,
    isActive: data.status === 'active',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }
}

export function createProductRepo(): IProductRepo {
  const deps: ProductRepoDeps = { toEntity }

  return {
    create: (req) => withSpan('ProductRepo.create', () => createProduct(deps, req)),
    findList: (req) => withSpan('ProductRepo.findList', () => findProductList(deps, req)),
    update: (req) => withSpan('ProductRepo.update', () => updateProduct(deps, req)),
    delete: (id) => withSpan('ProductRepo.delete', () => deleteProduct(id)),
  }
}

export default createProductRepo
