import { withSpan } from '@artisancode/observability'

import { ICategoryRepo } from '@/contracts/category.contract'
import { categories } from '@/db/schema'
import * as Entity from '@/entities/category.entity'

import { createCategory } from './category.repo/create'
import { deleteCategory } from './category.repo/delete'
import { findCategoryById } from './category.repo/find-by-id'
import { findCategoryList } from './category.repo/find-list'
import { updateCategory } from './category.repo/update'

export interface CategoryRepoDeps {
  toEntity: (data: typeof categories.$inferSelect) => Entity.Category
}

function toEntity(data: typeof categories.$inferSelect): Entity.Category {
  return {
    id: data.id,
    parent_id: data.parentId,
    group: data.group,
    name: data.name,
    status: data.status,
    created_at: data.createdAt,
    updated_at: data.updatedAt,
    deleted_at: data.deletedAt,
  }
}

export function createCategoryRepo(): ICategoryRepo {
  const deps: CategoryRepoDeps = { toEntity }

  return {
    create: (req) => withSpan('CategoryRepo.create', () => createCategory(deps, req)),
    update: (req) => withSpan('CategoryRepo.update', () => updateCategory(deps, req)),
    delete: (id) => withSpan('CategoryRepo.delete', () => deleteCategory(id)),
    findById: (id) => withSpan('CategoryRepo.findById', () => findCategoryById(deps, id)),
    findList: (req) => withSpan('CategoryRepo.findList', () => findCategoryList(deps, req)),
  }
}

export default createCategoryRepo
