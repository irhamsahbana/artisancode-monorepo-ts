import { withSpan } from '@artisancode/observability'

import { contactFieldContext, decryptOptional } from '@/common/encryption'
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

export function toContactEntity(data: typeof contacts.$inferSelect): Entity.Contact {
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
    birthPlace: decryptOptional(data.birthPlace, contactFieldContext(data.id, 'birth_place')),
    dateOfBirth: decryptOptional(data.dateOfBirth, contactFieldContext(data.id, 'date_of_birth')),
    religion: decryptOptional(data.religion, contactFieldContext(data.id, 'religion')),
    education: data.education,
    address: decryptOptional(data.address, contactFieldContext(data.id, 'address')),
    spouseName: decryptOptional(data.spouseName, contactFieldContext(data.id, 'spouse_name')),
    spouseOccupation: decryptOptional(
      data.spouseOccupation,
      contactFieldContext(data.id, 'spouse_occupation'),
    ),
    childrenNames: decryptOptional(
      data.childrenNames,
      contactFieldContext(data.id, 'children_names'),
    ),
    childrenOccupation: decryptOptional(
      data.childrenOccupation,
      contactFieldContext(data.id, 'children_occupation'),
    ),
    profiling: decryptOptional(data.profiling, contactFieldContext(data.id, 'profiling')),
    notes: decryptOptional(data.notes, contactFieldContext(data.id, 'notes')),
    isPrimary: data.isPrimary,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    deletedAt: data.deletedAt,
  }
}

export function createContactRepo(): IContactRepo {
  const deps: ContactRepoDeps = { toEntity: toContactEntity }

  return {
    create: (req) => withSpan('ContactRepo.create', () => createContact(deps, req)),
    createMany: (reqs) => withSpan('ContactRepo.createMany', () => createContacts(deps, reqs)),
    findById: (id) => withSpan('ContactRepo.findById', () => findContactById(deps, id)),
    findList: (req) => withSpan('ContactRepo.findList', () => findContactList(deps, req)),
    search: (q) => withSpan('ContactRepo.search', () => searchContacts(q)),
    searchPersons: (req) => withSpan('ContactRepo.searchPersons', () => searchContactPersons(req)),
    update: (req) => withSpan('ContactRepo.update', () => updateContact(deps, req)),
    delete: (id) => withSpan('ContactRepo.delete', () => deleteContact(id)),
  }
}
