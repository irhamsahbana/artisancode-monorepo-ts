/**
 * Database seeder — run with: bun src/db/seed/index.ts
 *
 * Seeds: reset → permissions → role → users → master items (+ areas) → uoms → unit conversions → products
 * Safe to re-run: skips existing records by checking unique columns.
 */
import { seedAreas } from './areas'
import { client } from './client'
import { seedMasterItems } from './master-items'
import { upsertPermissions } from './permissions'
import { seedProducts } from './products'
import { resetDatabase } from './reset'
import { upsertRole } from './roles'
import { seedUnitConversions } from './unit-conversions'
import { seedUoms } from './uoms'
import { seedUsers } from './users'

async function main() {
  console.log('Seeding database...')

  // Step 0: Truncate existing application data
  await resetDatabase()

  console.log('\n[1/7] Permissions')
  const permissionIds = await upsertPermissions()

  console.log('\n[2/7] Role')
  const role = await upsertRole(permissionIds)

  console.log('\n[3/7] Users')
  const credentials = await seedUsers(role.id)

  console.log('\n[4/7] Master items')
  await seedMasterItems()
  await seedAreas()

  console.log('\n[5/7] Uoms')
  const uomIds = await seedUoms()

  console.log('\n[6/7] Unit conversions')
  await seedUnitConversions(uomIds)

  console.log('\n[7/7] Products')
  await seedProducts()

  console.log('\nSeeding selesai!')
  console.log('\n================================================================================')
  console.log('                          KREDENSIAL PENGGUNA (SEEDED)                          ')
  console.log('================================================================================')
  for (const cred of credentials) {
    console.log(`  Nama     : ${cred.name}`)
    console.log(`  Username : ${cred.username}`)
    console.log(`  Email    : ${cred.email}`)
    console.log(`  Telepon  : ${cred.phone}`)
    console.log(`  Role     : ${cred.role}`)
    console.log(`  Password : ${cred.password}`)
    console.log('--------------------------------------------------------------------------------')
  }
  console.log('  Catatan  : Simpan password acak di atas untuk masuk ke sistem.')
  console.log('================================================================================\n')

  await client.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
