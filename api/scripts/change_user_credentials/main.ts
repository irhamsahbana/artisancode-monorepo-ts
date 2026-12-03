import { z } from 'zod'

import { isEmailTaken, searchUsers, setUserEmail, type UserSummary } from './db'
import { confirm, promptText, selectUser } from './tui'

const emailSchema = z.email() // same validator as user.schema.ts

export async function main(): Promise<void> {
  const query = await promptText('Find user', 'search by email or name, leave empty to list all')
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

  await changeEmail(user)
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
    !(await confirm(
      'Ganti Email User',
      `Change email for ${label(user)}\nto <${newEmail}>?\n\nThis cannot be undone after commit.`,
    ))
  ) {
    console.log('Cancelled — nothing was written.')
    return
  }

  await setUserEmail(user.id, newEmail)
  console.log(`Email changed: ${user.email} → ${newEmail}.`)
}

function label(user: UserSummary): string {
  return `${user.name || '(no name)'} <${user.email}>`
}
