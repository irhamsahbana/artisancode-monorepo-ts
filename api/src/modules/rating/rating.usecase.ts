import { withSpan } from '@artisancode/observability'

import { IRatingRepo, IRatingUsecase } from '@/contracts/rating.contract'

import { createRating } from './rating.usecase/create'
import { findRatingList } from './rating.usecase/find-list'

export interface RatingUsecaseDeps {
  repo: IRatingRepo
}

export function createRatingUsecase(repo: IRatingRepo): IRatingUsecase {
  const deps: RatingUsecaseDeps = { repo }

  return {
    create: (req) => withSpan('RatingUsecase.create', () => createRating(deps, req)),
    findList: (req) => withSpan('RatingUsecase.findList', () => findRatingList(deps, req)),
  }
}

export default createRatingUsecase
