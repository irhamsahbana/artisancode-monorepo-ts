import { withSpan } from '@artisancode/observability'

import { IContactRepo } from '@/contracts/contact.contract'
import { contacts } from '@/db/schema'
import * as Entity from '@/entities/contact.entity'

import { createContact, createContacts } from './contact.repo/create'
import { deleteContact } from './contact.repo/delete'
import { findContactById } from './contact.repo/find-by-id'
import { findContactList } from './contact.repo/find-list'
import { searchContactPersons, searchContacts } from './contact.repo/search'
import { updateContact } from './contact.repo/update'

export interface ContactRepoDeps {
  toEntity: (data: typeof contacts.$inferSelect) => Entity.Contact
}

function toEntity(data: typeof contacts.$inferSelect): Entity.Contact {
  return {
    id: data.id,
    customerId: data.customerId,
    name: data.name,
    position: data.position,
    whatsapp: data.whatsapp,
    countryCode: data.countryCode,
    email: data.email,
    landline: data.landline,
    landlineCountryCode: data.landlineCountryCode,
    gender: data.gender,
    birthPlace: data.birthPlace,
    dateOfBirth: data.dateOfBirth,
    religion: data.religion,
    education: data.education,
    address: data.address,
    spouseName: data.spouseName,
    spouseOccupation: data.spouseOccupation,
    childrenNames: data.childrenNames,
    childrenOccupation: data.childrenOccupation,
    profiling: data.profiling,
    notes: data.notes,
    isPrimary: data.isPrimary,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    deletedAt: data.deletedAt,
  }
}

export function createContactRepo(): IContactRepo {
  const deps: ContactRepoDeps = { toEntity }

  return {
    create: (req) => withSpan('ContactRepo.create', () => createContact(deps, req)),
    createMany: (reqs) => withSpan('ContactRepo.createMany', () => createContacts(deps, reqs)),
    findById: (id) => withSpan('ContactRepo.findById', () => findContactById(deps, id)),
    findList: (req) => withSpan('ContactRepo.findList', () => findContactList(deps, req)),
    search: (q) => withSpan('ContactRepo.search', () => searchContacts(q)),
    searchPersons: (req) =>
      withSpan('ContactRepo.searchPersons', () => searchContactPersons(req)),
    update: (req) => withSpan('ContactRepo.update', () => updateContact(deps, req)),
    delete: (id) => withSpan('ContactRepo.delete', () => deleteContact(id)),
  }
}
