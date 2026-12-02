import { withSpan } from '@artisancode/observability'

import { IUomRepo, IUomUsecase } from '@/contracts/uom.contract'

import { createConversion } from './uom.usecase/create-conversion'
import { createUom } from './uom.usecase/create-uom'
import { deleteConversion } from './uom.usecase/delete-conversion'
import { deleteUom } from './uom.usecase/delete-uom'
import { findConversionList } from './uom.usecase/find-conversion-list'
import { findUomList } from './uom.usecase/find-uom-list'
import { updateConversion } from './uom.usecase/update-conversion'
import { updateUom } from './uom.usecase/update-uom'

export interface UomUsecaseDeps {
  repo: IUomRepo
}

export function createUomUsecase(repo: IUomRepo): IUomUsecase {
  const deps: UomUsecaseDeps = { repo }

  return {
    createUom: (req) => withSpan('UomUsecase.createUom', () => createUom(deps, req)),
    findUomList: (req) => withSpan('UomUsecase.findUomList', () => findUomList(deps, req)),
    updateUom: (req) => withSpan('UomUsecase.updateUom', () => updateUom(deps, req)),
    deleteUom: (id) => withSpan('UomUsecase.deleteUom', () => deleteUom(deps, id)),
    createConversion: (req) =>
      withSpan('UomUsecase.createConversion', () => createConversion(deps, req)),
    findConversionList: (req) =>
      withSpan('UomUsecase.findConversionList', () => findConversionList(deps, req)),
    updateConversion: (req) =>
      withSpan('UomUsecase.updateConversion', () => updateConversion(deps, req)),
    deleteConversion: (id) =>
      withSpan('UomUsecase.deleteConversion', () => deleteConversion(deps, id)),
  }
}

export default createUomUsecase
