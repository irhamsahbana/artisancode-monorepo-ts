import { hashPassword } from '@/common/encryption'
import { getExecutor } from '@/common/executor'
import { systemMailSettings, users } from '@/db/schema'
import { upsertAdminRoleWithExecutor, upsertPermissionsWithExecutor } from '@/db/upsert-admin-role'
import type { User } from '@/entities/user.entity'

export async function createInitialAdmin(data: {
  name: string
  email: string
  password: string
  systemMail?: {
    id: string
    host: string
    port: number
    secure: boolean
    username: string
    encryptedPassword: string
    fromAddress: string
    fromName: string | null
  }
}): Promise<User> {
  const executor = getExecutor()
  const permissionIds = await upsertPermissionsWithExecutor(executor)
  const { role } = await upsertAdminRoleWithExecutor(permissionIds, executor)
  const hashedPassword = await hashPassword(data.password)

  const [row] = await executor
    .insert(users)
    .values({
      name: data.name,
      email: data.email,
      password: hashedPassword,
      phone: '',
      countryCode: '62',
      roleId: role.id,
      status: 'active',
      isProtected: true,
    })
    .returning()

  if (data.systemMail) {
    await executor.insert(systemMailSettings).values({
      id: data.systemMail.id,
      host: data.systemMail.host,
      port: data.systemMail.port,
      secure: data.systemMail.secure,
      username: data.systemMail.username,
      encryptedPassword: data.systemMail.encryptedPassword,
      fromAddress: data.systemMail.fromAddress,
      fromName: data.systemMail.fromName,
      updatedBy: row.id,
    })
  }

  const { password: _, ...cleanUser } = row
  return cleanUser as unknown as User
}
