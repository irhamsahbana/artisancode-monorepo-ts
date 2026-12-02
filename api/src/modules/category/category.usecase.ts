import { withSpan } from '@artisancode/observability'

import { ICategoryRepo, ICategoryUsecase } from '@/contracts/category.contract'

import { createCategory } from './category.usecase/create'
import { deleteCategory } from './category.usecase/delete'
import { findCategoryById } from './category.usecase/find-by-id'
import { findCategoryList } from './category.usecase/find-list'
import { updateCategory } from './category.usecase/update'

export interface CategoryUsecaseDeps {
  repo: ICategoryRepo
}

export function createCategoryUsecase(repo: ICategoryRepo): ICategoryUsecase {
  const deps: CategoryUsecaseDeps = { repo }

  return {
    create: (req) => withSpan('CategoryUsecase.create', () => createCategory(deps, req)),
    update: (req) => withSpan('CategoryUsecase.update', () => updateCategory(deps, req)),
    delete: (id) => withSpan('CategoryUsecase.delete', () => deleteCategory(deps, id)),
    findById: (id) => withSpan('CategoryUsecase.findById', () => findCategoryById(deps, id)),
    findList: (req) => withSpan('CategoryUsecase.findList', () => findCategoryList(deps, req)),
  }
}

export default createCategoryUsecase
