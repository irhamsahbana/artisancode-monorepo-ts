/** No password in here — safe to print to a TUI before a write happens. */
export function connectionLabel(): string {
  const url = new URL(process.env.DATABASE_URL ?? '')
  const dbName = url.pathname.replace(/^\//, '')
  return `user: ${url.username}\nhost: ${url.hostname}\nDB: ${dbName}`
}
