import type { NotificationEvent, Notifier } from './notification.types'

export function createFakeNotifier(onNotify?: (event: NotificationEvent) => Promise<void> | void): {
  notifier: Notifier
  events: NotificationEvent[]
} {
  const events: NotificationEvent[] = []
  const notifier: Notifier = {
    async notify(event) {
      events.push(event)
      if (onNotify) {
        try {
          await onNotify(event)
        } catch {
          // Fake mirrors production fire-and-forget: never throws to callers
        }
      }
    },
  }
  return { notifier, events }
}
