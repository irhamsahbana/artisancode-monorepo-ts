import { parseArgs } from 'util'

import { resolveAppMode } from '@/config/app-mode'

// Resolve --mode before importing env or any module that validates env vars.
const mode = resolveAppMode()
await import('@/config/env')

// --mode=<server|worker|scheduler|cron>: run API, queue worker,
// in-process recurring scheduler, or run-once cron tasks (--task=<name>).
const { values } = parseArgs({
  args: Bun.argv,
  options: {
    mode: { type: 'string' },
    task: { type: 'string' },
  },
  strict: true,
  allowPositionals: true,
})

async function main(): Promise<void> {
  switch (mode) {
    case 'server': {
      const { default: App } = await import('./bin/app')
      new App()
      break
    }
    case 'worker': {
      const { default: runWorker } = await import('./bin/worker')
      await runWorker()
      break
    }
    case 'scheduler': {
      const { default: runScheduler } = await import('./bin/scheduler')
      await runScheduler()
      break
    }
    case 'cron': {
      if (!values.task) {
        console.error('Must provide --task when running cron')
        process.exit(1)
      }
      const { default: runCron } = await import('./bin/cron')
      await runCron(values.task)
      break
    }
  }
}

main().catch((error) => {
  console.error('Fatal error', error)
  process.exit(1)
})
