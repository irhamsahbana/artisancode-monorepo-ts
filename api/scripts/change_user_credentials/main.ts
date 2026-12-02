import { z } from 'zod'

import { isEmailTaken, searchUsers, setUserEmail, setUserPassword, type UserSummary } from './db'
import { choose, confirm, promptText, selectUser } from './tui'

const MIN_PASSWORD_LENGTH = 6 // matches user.schema.ts's new_password/password validation
const emailSchema = z.email() // same validator as user.schema.ts

export async function main(): Promise<void> {
  const query = await promptText('Find user', 'search by email or username, leave empty to list all')
  const matches = await searchUsers(query)

  if (matches.length === 0) {
    console.log(`No user matches "${query}".`)
    return
  }

  const user = await selectUser(matches)
  if (!user) {
    console.log('Cancelled — no user selected.')
    return
  }

  const action = await choose(`${user.name || '(tanpa nama)'} <${user.email}>`, [
    { value: 'password', name: 'Ganti password', description: 'Set a new login password' },
    { value: 'email', name: 'Ganti email', description: 'Change the login email' },
  ])

  if (action === 'password') await changePassword(user)
  else await changeEmail(user)
}

async function changePassword(user: UserSummary): Promise<void> {
  if (!(await confirmChange('Ganti Password User', `Change password for ${label(user)}?`))) return

  let newPassword = ''
  while (newPassword.length < MIN_PASSWORD_LENGTH) {
    newPassword = await promptText('New password', `at least ${MIN_PASSWORD_LENGTH} characters`)
  }

  await setUserPassword(user.id, newPassword)
  console.log(`Password for ${user.email} changed.`)
}

async function changeEmail(user: UserSummary): Promise<void> {
  let newEmail = ''
  let hint = 'e.g. name@example.com'
  for (;;) {
    newEmail = (await promptText('New email', hint)).toLowerCase()
    if (!emailSchema.safeParse(newEmail).success) {
      hint = `"${newEmail}" is not a valid email, try again`
    } else if (newEmail === user.email.toLowerCase()) {
      hint = 'same as the current email, try again'
    } else if (await isEmailTaken(newEmail, user.id)) {
      hint = `${newEmail} is already used by another user, try again`
    } else {
      break
    }
  }

  if (
    !(await confirmChange(
      'Ganti Email User',
      `Change email for ${label(user)}\nto <${newEmail}>?`,
    ))
  ) {
    return
  }

  await setUserEmail(user.id, newEmail)
  console.log(`Email changed: ${user.email} → ${newEmail}.`)
}

async function confirmChange(title: string, question: string): Promise<boolean> {
  const ok = await confirm(title, `${question}\n\nThis cannot be undone after commit.`)
  if (!ok) console.log('Cancelled — nothing was written.')
  return ok
}

function label(user: UserSummary): string {
  return `${user.name || '(no name)'} <${user.email}>`
}
