import path from 'node:path'

import { describe, expect, it } from 'bun:test'

import { resolveAppMode } from '../app-mode'

describe('resolveAppMode', () => {
  it('uses --cmd when APP_MODE is unset', () => {
    expect(resolveAppMode(['bun', 'src/index.ts', '--cmd=worker'], {})).toBe('worker')
    expect(resolveAppMode(['bun', 'src/index.ts', '--cmd', 'scheduler'], {})).toBe('scheduler')
    expect(
      resolveAppMode(['bun', 'src/index.ts', '--cmd=cron', '--task=birthday-greeting'], {}),
    ).toBe('cron')
  })

  it('falls back to APP_MODE when --cmd is omitted', () => {
    expect(resolveAppMode(['bun', 'src/index.ts'], { APP_MODE: 'worker' })).toBe('worker')
  })

  it('defaults to server when both --cmd and APP_MODE are unset', () => {
    expect(resolveAppMode(['bun', 'src/index.ts'], {})).toBe('server')
    expect(resolveAppMode(['bun', 'src/db/seed/index.ts'], {})).toBe('server')
  })

  it('accepts matching --cmd and APP_MODE', () => {
    expect(resolveAppMode(['bun', 'src/index.ts', '--cmd=worker'], { APP_MODE: 'worker' })).toBe(
      'worker',
    )
  })

  it('throws on conflicting --cmd and APP_MODE', () => {
    expect(() =>
      resolveAppMode(['bun', 'src/index.ts', '--cmd=worker'], { APP_MODE: 'server' }),
    ).toThrow('Conflicting mode: --cmd=worker but APP_MODE=server')
  })

  it('works with --preload ./src/otel.ts when APP_MODE is unset and mode-specific vars are omitted', () => {
    const otelPath = path.join(import.meta.dir, '../../otel.ts')
    const envPath = path.join(import.meta.dir, '../env.ts')
    const result = Bun.spawnSync({
      cmd: ['bun', '--preload', otelPath, envPath, '--cmd=scheduler'],
      env: {
        PATH: process.env.PATH ?? '',
        APP_ENV: 'test',
        APP_NAME: 'test',
        APP_VERSION: '1.0.0',
        APP_LOG_LEVEL: 'error',
        APP_LOGGER: 'pino',
        DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
        ENCRYPTION_KEYS: 'v1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
        OTEL_ENABLED: 'false',
      },
      stdout: 'pipe',
      stderr: 'pipe',
    })
    expect(result.exitCode).toBe(0)
  })
})
