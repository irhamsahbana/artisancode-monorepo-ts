// Dev-only TUI: search for a user by email or username, pick from the list, then
// set a new password or email directly in the DB.
// Usage: bun scripts/change_user_credentials.ts
// In Docker: docker exec -it <api-container> bun scripts/change_user_credentials.ts

import { closeDb } from './change_user_credentials/db'
import { main } from './change_user_credentials/main'

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => closeDb())
