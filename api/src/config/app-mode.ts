export const APP_MODES = ['server', 'worker', 'scheduler', 'cron'] as const
export type AppMode = (typeof APP_MODES)[number]

export type AppModeParseResult = { ok: true; mode: AppMode } | { ok: false; error: string }

/**
 * Parse `--mode=<value>` or `--mode <value>` from CLI args without defaults or env fallbacks.
 */
export function parseAppMode(argv: readonly string[] = Bun.argv): AppModeParseResult {
  let raw: string | undefined

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--mode=')) {
      raw = arg.slice('--mode='.length).trim()
      break
    }
    if (arg === '--mode') {
      const next = argv[i + 1]
      raw = next && !next.startsWith('-') ? next.trim() : ''
      break
    }
  }

  if (raw === undefined || raw === '') {
    return {
      ok: false,
      error: `Missing required --mode flag. Expected --mode=<${APP_MODES.join('|')}>`,
    }
  }

  if (!APP_MODES.includes(raw as AppMode)) {
    return {
      ok: false,
      error: `Invalid --mode "${raw}". Must be one of: ${APP_MODES.join(', ')}`,
    }
  }

  return { ok: true, mode: raw as AppMode }
}

/**
 * Resolve the required `--mode` CLI flag; prints a clear error and exits 1 if missing or invalid.
 */
export function resolveAppMode(argv: readonly string[] = Bun.argv): AppMode {
  const result = parseAppMode(argv)
  if (!result.ok) {
    console.error(`Invalid startup mode:\n  - ${result.error}`)
    process.exit(1)
  }
  return result.mode
}
