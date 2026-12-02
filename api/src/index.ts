import { parseArgs } from 'util'

// --cmd=server|worker|scheduler|cron or APP_MODE: run API, queue worker,
// in-process recurring scheduler, or run-once cron tasks (--task=<name>).
const { values } = parseArgs({
  args: Bun.argv,
  options: {
    cmd: {
      type: 'string',
    },
    task: {
      type: 'string',
    },
  },
  strict: true,
  allowPositionals: true,
})

const envMode = process.env.APP_MODE?.trim()
if (values.cmd && envMode && values.cmd !== envMode) {
  console.error(`Conflicting mode: --cmd=${values.cmd} but APP_MODE=${envMode}`)
  process.exit(1)
}
const mode = values.cmd || envMode || 'server'
process.env.APP_MODE = mode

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
    default:
      console.error(`Unknown command: ${mode}`)
      process.exit(1)
  }
}

main().catch((error) => {
  console.error('Fatal error', error)
  process.exit(1)
})
