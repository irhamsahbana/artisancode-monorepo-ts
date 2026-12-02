import { z } from 'zod'

import { parseEncryptionKeys } from './encryption-keys'

export const APP_MODES = ['server', 'worker', 'scheduler', 'cron'] as const
export type AppMode = (typeof APP_MODES)[number]

/**
 * Single source of truth for which environment variables are required per process role.
 * A variable is required for a mode only if that mode's code path cannot work without it.
 */
export const REQUIRED_FOR = {
  APP_MODE: ['server', 'worker', 'scheduler', 'cron'],
  APP_ENV: ['server', 'worker', 'scheduler', 'cron'],
  APP_NAME: ['server', 'worker', 'scheduler', 'cron'],
  APP_VERSION: ['server', 'worker', 'scheduler', 'cron'],
  APP_LOG_LEVEL: ['server', 'worker', 'scheduler', 'cron'],
  APP_LOGGER: ['server', 'worker', 'scheduler', 'cron'],
  DATABASE_URL: ['server', 'worker', 'scheduler', 'cron'],
  ENCRYPTION_KEYS: ['server', 'worker', 'scheduler', 'cron'],
  JWT_SECRET: ['server'],
  JWT_REFRESH_SECRET: ['server'],
  S3_BUCKET: ['server'],
  S3_ACCESS_KEY_ID: ['server'],
  S3_SECRET_ACCESS_KEY: ['server'],
} as const satisfies Record<string, readonly AppMode[]>

/** Required only when WHATSAPP_PROVIDER=gowa (WHATSAPP_PROVIDER=noop is the local-dev escape hatch). */
export const GOWA_REQUIRED_FOR = {
  GOWA_BASE_URL: ['server', 'worker'],
  GOWA_BASIC_AUTH: ['server', 'worker'],
  GOWA_WEBHOOK_SECRET: ['server'],
} as const satisfies Record<string, readonly AppMode[]>

export type RequiredEnvVar = keyof typeof REQUIRED_FOR
export type GowaRequiredEnvVar = keyof typeof GOWA_REQUIRED_FOR

export interface ParsedEnv {
  APP_MODE: AppMode
  APP_ENV: 'local' | 'development' | 'staging' | 'production' | 'test'
  APP_NAME: string
  APP_VERSION: string
  APP_LOG_LEVEL: string
  APP_LOGGER: 'winston' | 'pino'
  DATABASE_URL: string
  ENCRYPTION_KEYS: string
  JWT_SECRET: string
  JWT_REFRESH_SECRET: string
  S3_BUCKET: string
  S3_ACCESS_KEY_ID: string
  S3_SECRET_ACCESS_KEY: string
  GOWA_BASE_URL?: string
  GOWA_BASIC_AUTH?: string
  GOWA_WEBHOOK_SECRET?: string
}

export const envSchema = z
  .record(z.string(), z.string().optional())
  .superRefine((rawEnv, ctx) => {
    const rawMode = rawEnv.APP_MODE?.trim()
    if (!rawMode) {
      ctx.addIssue({
        code: 'custom',
        path: ['APP_MODE'],
        message: `APP_MODE is required and must be one of: ${APP_MODES.join(', ')}`,
      })
    } else if (!APP_MODES.includes(rawMode as AppMode)) {
      ctx.addIssue({
        code: 'custom',
        path: ['APP_MODE'],
        message: `APP_MODE must be one of: ${APP_MODES.join(', ')}`,
      })
    }

    const mode =
      rawMode && APP_MODES.includes(rawMode as AppMode) ? (rawMode as AppMode) : undefined

    if (mode) {
      for (const [key, modes] of Object.entries(REQUIRED_FOR) as [
        RequiredEnvVar,
        readonly AppMode[],
      ][]) {
        if (key === 'APP_MODE') continue
        const isRequired = modes.includes(mode)
        const val = rawEnv[key]?.trim()

        if (isRequired && !val) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `${key} is required when APP_MODE=${mode}`,
          })
          continue
        }

        if (val) {
          if (key === 'APP_ENV') {
            const allowed = ['local', 'development', 'staging', 'production', 'test']
            if (!allowed.includes(val)) {
              ctx.addIssue({
                code: 'custom',
                path: [key],
                message: `APP_ENV must be one of: ${allowed.join(', ')}`,
              })
            }
          } else if (key === 'APP_LOGGER') {
            const allowed = ['winston', 'pino']
            if (!allowed.includes(val)) {
              ctx.addIssue({
                code: 'custom',
                path: [key],
                message: 'APP_LOGGER must be "winston" or "pino"',
              })
            }
          } else if (key === 'ENCRYPTION_KEYS') {
            try {
              parseEncryptionKeys(val)
            } catch (error) {
              ctx.addIssue({
                code: 'custom',
                path: [key],
                message: (error as Error).message,
              })
            }
          }
        }
      }

      const provider = (rawEnv.WHATSAPP_PROVIDER?.trim() || 'gowa') as 'gowa' | 'noop'
      if (provider === 'gowa') {
        for (const [key, modes] of Object.entries(GOWA_REQUIRED_FOR) as [
          GowaRequiredEnvVar,
          readonly AppMode[],
        ][]) {
          if (modes.includes(mode) && !rawEnv[key]?.trim()) {
            ctx.addIssue({
              code: 'custom',
              path: [key],
              message: `${key} is required when APP_MODE=${mode} and WHATSAPP_PROVIDER=gowa`,
            })
          }
        }
      }
    }
  })

export function parseRequiredEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
  exitOnError = true,
): ParsedEnv {
  const parsed = envSchema.safeParse(sourceEnv)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => {
      const p = issue.path.join('.')
      if (issue.message.startsWith(p)) {
        return `  - ${issue.message}`
      }
      return `  - ${p}: ${issue.message}`
    })
    console.error(`Invalid environment configuration:\n${lines.join('\n')}`)
    if (exitOnError) {
      process.exit(1)
    }
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`)
  }

  return {
    APP_MODE: sourceEnv.APP_MODE as AppMode,
    APP_ENV: (sourceEnv.APP_ENV ?? 'development') as ParsedEnv['APP_ENV'],
    APP_NAME: sourceEnv.APP_NAME ?? '',
    APP_VERSION: sourceEnv.APP_VERSION ?? '',
    APP_LOG_LEVEL: sourceEnv.APP_LOG_LEVEL ?? 'info',
    APP_LOGGER: (sourceEnv.APP_LOGGER ?? 'winston') as ParsedEnv['APP_LOGGER'],
    DATABASE_URL: sourceEnv.DATABASE_URL ?? '',
    ENCRYPTION_KEYS: sourceEnv.ENCRYPTION_KEYS ?? '',
    JWT_SECRET: sourceEnv.JWT_SECRET ?? '',
    JWT_REFRESH_SECRET: sourceEnv.JWT_REFRESH_SECRET ?? '',
    S3_BUCKET: sourceEnv.S3_BUCKET ?? '',
    S3_ACCESS_KEY_ID: sourceEnv.S3_ACCESS_KEY_ID ?? '',
    S3_SECRET_ACCESS_KEY: sourceEnv.S3_SECRET_ACCESS_KEY ?? '',
    GOWA_BASE_URL: sourceEnv.GOWA_BASE_URL,
    GOWA_BASIC_AUTH: sourceEnv.GOWA_BASIC_AUTH,
    GOWA_WEBHOOK_SECRET: sourceEnv.GOWA_WEBHOOK_SECRET,
  }
}

export const whatsappProvider = (process.env.WHATSAPP_PROVIDER || 'gowa') as 'gowa' | 'noop'
