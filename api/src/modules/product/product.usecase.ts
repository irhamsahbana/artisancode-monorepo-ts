import { withSpan } from '@artisancode/observability'

import { IProductRepo, IProductUsecase } from '@/contracts/product.contract'

import { createProduct } from './product.usecase/create'
import { deleteProduct } from './product.usecase/delete'
import { findProductList } from './product.usecase/find-list'
import { updateProduct } from './product.usecase/update'

export interface ProductUsecaseDeps {
  repo: IProductRepo
}

export function createProductUsecase(repo: IProductRepo): IProductUsecase {
  const deps: ProductUsecaseDeps = { repo }

  return {
    create: (req) => withSpan('ProductUsecase.create', () => createProduct(deps, req)),
    findList: (req) => withSpan('ProductUsecase.findList', () => findProductList(deps, req)),
    update: (req) => withSpan('ProductUsecase.update', () => updateProduct(deps, req)),
    delete: (id) => withSpan('ProductUsecase.delete', () => deleteProduct(deps, id)),
  }
}

export default createProductUsecase
