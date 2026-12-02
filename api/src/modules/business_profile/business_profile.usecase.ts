import { withSpan } from '@artisancode/observability'

import {
  IBusinessProfileRepo,
  IBusinessProfileUsecase,
} from '@/contracts/business_profile.contract'

import { findBusinessProfile } from './business_profile.usecase/find'
import { updateBusinessProfile } from './business_profile.usecase/update'

export interface BusinessProfileUsecaseDeps {
  repo: IBusinessProfileRepo
}

export function createBusinessProfileUsecase(repo: IBusinessProfileRepo): IBusinessProfileUsecase {
  const deps: BusinessProfileUsecaseDeps = { repo }

  return {
    find: () => withSpan('BusinessProfileUsecase.find', () => findBusinessProfile(deps)),
    update: (req) =>
      withSpan('BusinessProfileUsecase.update', () => updateBusinessProfile(deps, req)),
  }
}

export default createBusinessProfileUsecase
