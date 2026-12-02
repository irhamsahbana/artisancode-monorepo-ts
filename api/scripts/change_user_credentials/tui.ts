import { connectionLabel } from '../lib/connection-label'

import type { UserSummary } from './db'

// @opentui/core is imported lazily inside each prompt so it only loads the
// native renderer when a TUI actually opens.

export async function promptText(title: string, placeholder: string): Promise<string> {
  const { BoxRenderable, InputRenderable, InputRenderableEvents, TextRenderable, createCliRenderer } =
    await import('@opentui/core')

  const renderer = await createCliRenderer({ exitOnCtrlC: true })
  const box = new BoxRenderable(renderer, {
    title,
    border: true,
    flexDirection: 'column',
    padding: 1,
    width: '80%',
  })
  renderer.root.add(box)
  box.add(new TextRenderable(renderer, { content: connectionLabel(), fg: '#FFCC00' }))

  const input = new InputRenderable(renderer, { placeholder })
  box.add(input)
  input.focus()

  return new Promise((resolve) => {
    input.on(InputRenderableEvents.ENTER, () => {
      const value = input.value.trim()
      renderer.destroy()
      resolve(value)
    })
  })
}

/** Lets the dev arrow through matched users and pick one. Returns null if there's nothing to pick. */
export async function selectUser(matches: UserSummary[]): Promise<UserSummary | null> {
  if (matches.length === 0) return null

  const {
    BoxRenderable,
    SelectRenderable,
    SelectRenderableEvents,
    TextRenderable,
    createCliRenderer,
  } = await import('@opentui/core')

  const renderer = await createCliRenderer({ exitOnCtrlC: true })
  const box = new BoxRenderable(renderer, {
    title: `Select user (${matches.length} found)`,
    border: true,
    flexDirection: 'column',
    padding: 1,
    width: '80%',
  })
  renderer.root.add(box)
  box.add(new TextRenderable(renderer, { content: connectionLabel(), fg: '#FFCC00' }))

  const select = new SelectRenderable(renderer, {
    // 2 rows/item (name + email description) — Select doesn't auto-size from its options.
    height: Math.min(matches.length, 8) * 2,
    showScrollIndicator: true,
    options: matches.map((u) => ({
      name: u.name || u.username || '(tanpa nama)',
      description: `${u.username} <${u.email}>`,
    })),
  })
  box.add(select)
  select.focus()

  return new Promise((resolve) => {
    select.on(SelectRenderableEvents.ITEM_SELECTED, (index: number) => {
      renderer.destroy()
      resolve(matches[index] ?? null)
    })
  })
}

export async function choose<T extends string>(
  title: string,
  options: { value: T; name: string; description: string }[],
): Promise<T> {
  const {
    BoxRenderable,
    SelectRenderable,
    SelectRenderableEvents,
    TextRenderable,
    createCliRenderer,
  } = await import('@opentui/core')

  const renderer = await createCliRenderer({ exitOnCtrlC: true })
  const box = new BoxRenderable(renderer, {
    title,
    border: true,
    flexDirection: 'column',
    padding: 1,
    width: '80%',
  })
  renderer.root.add(box)
  box.add(new TextRenderable(renderer, { content: connectionLabel(), fg: '#FFCC00' }))

  const select = new SelectRenderable(renderer, {
    height: options.length * 2, // name + description rows
    options: options.map(({ name, description }) => ({ name, description })),
  })
  box.add(select)
  select.focus()

  return new Promise((resolve) => {
    select.on(SelectRenderableEvents.ITEM_SELECTED, (index: number) => {
      renderer.destroy()
      resolve((options[index] ?? options[0]).value)
    })
  })
}

export async function confirm(title: string, message: string): Promise<boolean> {
  const {
    BoxRenderable,
    SelectRenderable,
    SelectRenderableEvents,
    TextRenderable,
    createCliRenderer,
  } = await import('@opentui/core')

  const renderer = await createCliRenderer({ exitOnCtrlC: true })
  const box = new BoxRenderable(renderer, {
    title,
    border: true,
    flexDirection: 'column',
    padding: 1,
    width: '80%',
  })
  renderer.root.add(box)
  box.add(new TextRenderable(renderer, { content: connectionLabel(), fg: '#FF5555' }))
  box.add(new TextRenderable(renderer, { content: message }))

  const select = new SelectRenderable(renderer, {
    height: 4, // 2 options x 2 rows (name + description)
    options: [
      { name: 'Batal', description: 'Nothing written to the DB' },
      { name: 'Lanjutkan', description: 'Tulis perubahan ke DB sekarang' },
    ],
  })
  box.add(select)
  select.focus()

  return new Promise((resolve) => {
    select.on(SelectRenderableEvents.ITEM_SELECTED, (_index: number, option: { name: string }) => {
      renderer.destroy()
      resolve(option.name === 'Lanjutkan')
    })
  })
}
