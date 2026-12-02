import { and, eq, isNull, sql } from 'drizzle-orm'

import { contactFieldContext, encryptOptional } from '@/common/encryption'
import { getExecutor } from '@/common/executor'
import { contacts } from '@/db/schema'
import * as Entity from '@/entities/contact.entity'

import { ContactRepoDeps } from '../contact.repo'

export async function updateContact(
  deps: ContactRepoDeps,
  req: Entity.UpdateContactReq,
): Promise<Entity.Contact | null> {
  const updates: Partial<typeof contacts.$inferInsert> = {
    updatedAt: sql`now()` as unknown as Date,
  }

  if (req.name !== undefined) updates.name = req.name
  if (req.position !== undefined) updates.position = req.position
  if (req.whatsapp !== undefined) updates.whatsapp = req.whatsapp
  if (req.country_code !== undefined) updates.countryCode = req.country_code
  if (req.email !== undefined) updates.email = req.email
  if (req.landline !== undefined) updates.landline = req.landline
  if (req.landline_country_code !== undefined)
    updates.landlineCountryCode = req.landline_country_code
  if (req.gender !== undefined) updates.gender = req.gender
  if (req.birthPlace !== undefined)
    updates.birthPlace = encryptOptional(req.birthPlace, contactFieldContext(req.id, 'birth_place'))
  if (req.dateOfBirth !== undefined)
    updates.dateOfBirth = encryptOptional(
      req.dateOfBirth,
      contactFieldContext(req.id, 'date_of_birth'),
    )
  if (req.religion !== undefined)
    updates.religion = encryptOptional(req.religion, contactFieldContext(req.id, 'religion'))
  if (req.education !== undefined) updates.education = req.education
  if (req.address !== undefined)
    updates.address = encryptOptional(req.address, contactFieldContext(req.id, 'address'))
  if (req.spouseName !== undefined)
    updates.spouseName = encryptOptional(req.spouseName, contactFieldContext(req.id, 'spouse_name'))
  if (req.spouseOccupation !== undefined)
    updates.spouseOccupation = encryptOptional(
      req.spouseOccupation,
      contactFieldContext(req.id, 'spouse_occupation'),
    )
  if (req.childrenNames !== undefined)
    updates.childrenNames = encryptOptional(
      req.childrenNames,
      contactFieldContext(req.id, 'children_names'),
    )
  if (req.childrenOccupation !== undefined)
    updates.childrenOccupation = encryptOptional(
      req.childrenOccupation,
      contactFieldContext(req.id, 'children_occupation'),
    )
  if (req.profiling !== undefined)
    updates.profiling = encryptOptional(req.profiling, contactFieldContext(req.id, 'profiling'))
  if (req.notes !== undefined)
    updates.notes = encryptOptional(req.notes, contactFieldContext(req.id, 'notes'))
  if (req.isPrimary !== undefined) updates.isPrimary = req.isPrimary

  const [row] = await getExecutor()
    .update(contacts)
    .set(updates)
    .where(
      and(
        eq(contacts.id, req.id),
        eq(contacts.customerId, req.customer_id),
        isNull(contacts.deletedAt),
      ),
    )
    .returning()

  return row ? deps.toEntity(row) : null
}
