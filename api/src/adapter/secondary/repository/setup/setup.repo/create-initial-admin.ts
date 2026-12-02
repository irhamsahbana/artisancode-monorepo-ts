import { hashPassword } from '@/common/encryption'
import { getExecutor } from '@/common/executor'
import { users } from '@/db/schema'
import { upsertAdminRoleWithExecutor, upsertPermissionsWithExecutor } from '@/db/upsert-admin-role'
import type { User } from '@/entities/user.entity'

export async function createInitialAdmin(data: {
  name: string
  username: string
  email: string
  password: string
}): Promise<User> {
  const executor = getExecutor()
  const permissionIds = await upsertPermissionsWithExecutor(executor)
  const { role } = await upsertAdminRoleWithExecutor(permissionIds, executor)
  const hashedPassword = await hashPassword(data.password)

  const [row] = await executor
    .insert(users)
    .values({
      name: data.name,
      username: data.username,
      email: data.email,
      password: hashedPassword,
      phone: '',
      countryCode: '62',
      roleId: role.id,
      status: 'active',
      isProtected: true,
    })
    .returning()

  const { password: _, ...cleanUser } = row
  return cleanUser as unknown as User
}
