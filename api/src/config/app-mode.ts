import { parseArgs } from 'node:util'

export function resolveAppMode(
  argv: string[] = Bun.argv,
  sourceEnv: Record<string, string | undefined> = process.env,
): string {
  // strict: false so unrelated CLI flags (--task, --dry-run, --batch-size) never fail here
  const { values } = parseArgs({
    args: argv.slice(2),
    options: {
      cmd: { type: 'string' },
    },
    strict: false,
    allowPositionals: true,
  })

  const cmd = typeof values.cmd === 'string' ? values.cmd.trim() : undefined
  const envMode = sourceEnv.APP_MODE?.trim()

  if (cmd && envMode && cmd !== envMode) {
    throw new Error(`Conflicting mode: --cmd=${cmd} but APP_MODE=${envMode}`)
  }

  // Only default when APP_MODE is unset (undefined); explicit empty APP_MODE="" stays invalid
  if (sourceEnv.APP_MODE === undefined || cmd) {
    return cmd || 'server'
  }
  return sourceEnv.APP_MODE
}

export function applyAppMode(
  argv: string[] = Bun.argv,
  sourceEnv: Record<string, string | undefined> = process.env,
): string {
  try {
    const mode = resolveAppMode(argv, sourceEnv)
    if (sourceEnv.APP_MODE === undefined || mode !== sourceEnv.APP_MODE) {
      sourceEnv.APP_MODE = mode
    }
    return mode
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}
