import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PageEntry } from './build-style-reference.ts'
import { restyle, type Restyle } from './restyle.ts'

// The pages of attachment, bubble, message and item-group in a style: the New York page's markup with the style's classes (restyle.ts). One page per New York page, the same name.
const NY_DIR = join(dirname(fileURLToPath(import.meta.url)), 'reference/shadcn')
const noteOf = (page: string) => {
  const line = /^ {5}(Children[\s\S]*?)(?: -->|\n {5}\S|\n-->)/m.exec(readFileSync(join(NY_DIR, `${page}.html`), 'utf8'))?.[1]
  return `The markup of shadcn/${page}.html, its parts' classes from the style. ${line ?? ''}`.trim()
}
/** What each page passes to its parts beyond the component's own classes (the last build of each page): `__tests__/restyle.spec.ts` pins it, so a class of the New York source that leaks into a style's page shows. */
export const EXTRAS: Record<string, Record<string, string[]>> = {}
const entry = (page: string, file: string, opts: Restyle, css?: string): PageEntry => ({
  note: noteOf(page),
  source: file,
  ...(css ? { css } : {}),
  page: (of, head, _style, nyOf) => {
    const seen: Record<string, Set<string>> = {}
    const html = restyle(page, opts, of, nyOf, (slot, extra) => extra.forEach((t) => (seen[slot] ??= new Set()).add(t)))
    EXTRAS[page] = Object.fromEntries(Object.entries(seen).map(([slot, set]) => [slot, [...set].sort()]))
    return `${head}\n${html}`
  },
})

const ATT: Restyle = { uses: ['attachment', 'spinner'], plain: ['spinner'] }
const BUB: Restyle = { uses: ['bubble'] }
const MSG: Restyle = { uses: ['message', 'bubble', 'avatar'] }
export const CHAT_PAGES: Record<string, PageEntry> = {
  attachment: entry('attachment', 'attachment', ATT, 'attachment-utilities.css'),
  'attachment-sizes': entry('attachment-sizes', 'attachment', ATT, 'attachment-utilities.css'),
  'attachment-vertical': entry('attachment-vertical', 'attachment', ATT, 'attachment-utilities.css'),
  'attachment-trigger': entry('attachment-trigger', 'attachment', ATT, 'attachment-utilities.css'),
  'attachment-group': entry('attachment-group', 'attachment', ATT, 'attachment-utilities.css'),
  bubble: entry('bubble', 'bubble', BUB),
  'bubble-link': entry('bubble-link', 'bubble', BUB),
  'bubble-reactions': entry('bubble-reactions', 'bubble', BUB),
  'bubble-group': entry('bubble-group', 'bubble', { uses: ['bubble'], buttons: [['ghost', 'xs']] }),
  message: entry('message', 'message', MSG),
  'message-more': entry('message-more', 'message', { ...MSG, buttons: [['ghost', 'icon'], ['ghost', 'icon'], ['ghost', 'icon']] }),
}
