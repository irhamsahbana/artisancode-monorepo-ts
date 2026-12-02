import path from 'path'

import { describe, expect, it } from 'bun:test'

// Spawns a real child process per case — env.ts validates at *module load* time
// and calls process.exit(1) on failure, so it can't be exercised by importing it
// directly in-process without killing the test runner.
function runWithEnv(env: Record<string, string | undefined>) {
  const envPath = path.join(import.meta.dir, '../env.ts')
  const result = Bun.spawnSync({
    cmd: ['bun', 'run', envPath],
    env: { ...process.env, ...env } as Record<string, string>,
    stdout: 'pipe',
    stderr: 'pipe',
  })
  return { exitCode: result.exitCode, stderr: result.stderr.toString() }
}

const k = (n: number) => Buffer.alloc(32, n).toString('base64')

const validBase = {
  APP_MODE: 'server',
  APP_ENV: 'development',
  APP_NAME: 'artisancode-backend-ts',
  APP_VERSION: '1.0.0',
  APP_LOG_LEVEL: 'info',
  APP_LOGGER: 'winston',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  ENCRYPTION_KEYS: `v1:${k(1)}`,
  JWT_SECRET: 'jwt-secret',
  JWT_REFRESH_SECRET: 'jwt-refresh-secret',
  S3_BUCKET: 'bucket',
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'secret',
  WHATSAPP_PROVIDER: 'gowa',
  GOWA_BASE_URL: 'https://gowa.example.com',
  GOWA_BASIC_AUTH: 'admin:pass',
  GOWA_WEBHOOK_SECRET: 'webhook-secret',
}

describe('env — required var validation', () => {
  it('boots cleanly when every required var is set', () => {
    const { exitCode } = runWithEnv(validBase)
    expect(exitCode).toBe(0)
  })

  it('exits 1 when APP_MODE is missing or invalid', () => {
    const missing = runWithEnv({ ...validBase, APP_MODE: '' })
    expect(missing.exitCode).toBe(1)
    expect(missing.stderr).toContain('APP_MODE')

    const invalid = runWithEnv({ ...validBase, APP_MODE: 'bogus' })
    expect(invalid.exitCode).toBe(1)
    expect(invalid.stderr).toContain('APP_MODE')
  })

  it('exits 1 and names the var when JWT_SECRET is missing in server mode', () => {
    const { exitCode, stderr } = runWithEnv({ ...validBase, JWT_SECRET: '' })
    expect(exitCode).toBe(1)
    expect(stderr).toContain('JWT_SECRET is required when APP_MODE=server')
  })

  it.each([
    ['is missing', ''],
    ['has a key that is not 32 bytes', `v1:${Buffer.alloc(16).toString('base64')}`],
    ['has a key that is not base64', 'v1:not base64!!'],
    ['has no version', k(1)],
    ['repeats a version', `v1:${k(1)},v1:${k(2)}`],
  ])('exits 1 and names ENCRYPTION_KEYS when it %s', (_name, value) => {
    const { exitCode, stderr } = runWithEnv({ ...validBase, ENCRYPTION_KEYS: value })
    expect(exitCode).toBe(1)
    expect(stderr).toContain('ENCRYPTION_KEYS')
  })

  it('boots with several keys (active first, older ones kept for decrypting)', () => {
    const { exitCode } = runWithEnv({ ...validBase, ENCRYPTION_KEYS: `v2:${k(2)},v1:${k(1)}` })
    expect(exitCode).toBe(0)
  })

  it('does not require GOWA_* when WHATSAPP_PROVIDER=noop', () => {
    const { exitCode } = runWithEnv({
      ...validBase,
      WHATSAPP_PROVIDER: 'noop',
      GOWA_BASE_URL: '',
      GOWA_BASIC_AUTH: '',
      GOWA_WEBHOOK_SECRET: '',
    })
    expect(exitCode).toBe(0)
  })

  it('exits 1 when GOWA_WEBHOOK_SECRET is missing in server mode and WHATSAPP_PROVIDER=gowa', () => {
    const { exitCode, stderr } = runWithEnv({ ...validBase, GOWA_WEBHOOK_SECRET: '' })
    expect(exitCode).toBe(1)
    expect(stderr).toContain('GOWA_WEBHOOK_SECRET')
  })

  it('scheduler and cron modes boot without server-only vars or ENCRYPTION_KEYS', () => {
    for (const mode of ['scheduler', 'cron'] as const) {
      const { exitCode } = runWithEnv({
        ...validBase,
        APP_MODE: mode,
        ENCRYPTION_KEYS: '',
        JWT_SECRET: '',
        JWT_REFRESH_SECRET: '',
        S3_BUCKET: '',
        S3_ACCESS_KEY_ID: '',
        S3_SECRET_ACCESS_KEY: '',
        GOWA_BASE_URL: '',
        GOWA_BASIC_AUTH: '',
        GOWA_WEBHOOK_SECRET: '',
      })
      expect(exitCode).toBe(0)
    }
  })

  it('requires ENCRYPTION_KEYS in server and worker modes, and rejects invalid values in any mode', () => {
    for (const mode of ['server', 'worker'] as const) {
      const { exitCode, stderr } = runWithEnv({
        ...validBase,
        APP_MODE: mode,
        ENCRYPTION_KEYS: '',
      })
      expect(exitCode).toBe(1)
      expect(stderr).toContain(`ENCRYPTION_KEYS is required when APP_MODE=${mode}`)
    }

    for (const mode of ['server', 'worker', 'scheduler', 'cron'] as const) {
      const { exitCode, stderr } = runWithEnv({
        ...validBase,
        APP_MODE: mode,
        ENCRYPTION_KEYS: 'v1:not-valid-base64!!',
      })
      expect(exitCode).toBe(1)
      expect(stderr).toContain('ENCRYPTION_KEYS')
    }
  })

  it('worker mode boots without JWT/S3/GOWA_WEBHOOK_SECRET, but still requires GOWA_BASE_URL when gowa', () => {
    const ok = runWithEnv({
      ...validBase,
      APP_MODE: 'worker',
      JWT_SECRET: '',
      JWT_REFRESH_SECRET: '',
      S3_BUCKET: '',
      S3_ACCESS_KEY_ID: '',
      S3_SECRET_ACCESS_KEY: '',
      GOWA_WEBHOOK_SECRET: '',
    })
    expect(ok.exitCode).toBe(0)

    const missing = runWithEnv({
      ...validBase,
      APP_MODE: 'worker',
      JWT_SECRET: '',
      JWT_REFRESH_SECRET: '',
      S3_BUCKET: '',
      S3_ACCESS_KEY_ID: '',
      S3_SECRET_ACCESS_KEY: '',
      GOWA_BASE_URL: '',
      GOWA_WEBHOOK_SECRET: '',
    })
    expect(missing.exitCode).toBe(1)
    expect(missing.stderr).toContain('GOWA_BASE_URL is required when APP_MODE=worker')
  })
})
