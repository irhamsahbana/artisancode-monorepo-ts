export const INVITE_EXPIRY_DAYS = 7

export function getInviteExpiresAt(
  status: string,
  invitedAt: Date | string | null | undefined,
): Date | null {
  if (status !== 'invited' || !invitedAt) return null
  const date = typeof invitedAt === 'string' ? new Date(invitedAt) : invitedAt
  return new Date(date.getTime() + INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
}

export function isInviteExpired(
  invitedAt: Date | string | null | undefined,
  now = new Date(),
): boolean {
  if (!invitedAt) return true
  const date = typeof invitedAt === 'string' ? new Date(invitedAt) : invitedAt
  const expiresAt = new Date(date.getTime() + INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
  return expiresAt.getTime() <= now.getTime()
}
