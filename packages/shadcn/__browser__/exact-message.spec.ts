import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { ALL, figures, line, NONE, pinned } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const refs: Record<string, string> = {}
before(async () => {
  for (const n of ['message', 'message-more']) refs[n] = await buildReference(readFileSync(new URL(`${n}.html`, REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

type Part = { look?: string; set?: Record<string, string> }
function block(id: string, p: Part): Node {
  const r = insertBlock(registry, 'shadcn.message', p.look ?? 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(p.set ?? {})) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : `${k}=${v} ${JSON.stringify(s.problems)}`)
    root = s.root
  }
  return root
}
/** The reference page's column: padding 24, gap 16. */
function culmPage(parts: Part[]): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = parts.map((p, i) => block(`b${i + 1}`, p))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// message.html, in order: 1 start with an avatar, 2 end with an avatar, 3 two bubbles, 4 header, 5 end with a footer.
// message-more.html: 1 avatar and footer (lifted 32 px), 2 end with avatar and footer, 3 a MessageGroup of two, 4 header, ghost bubble and footer, 5 a footer of three ghost icon buttons.
// Two pages: the gate throws for a clip outside the 900 px viewport, and at 390 px the ten messages are taller than that.
const PAGES: Record<string, [string, Part][]> = {
  message: [
    ['start with an avatar', { set: { initials: 'R' } }],
    ['end with an avatar', { set: { initials: 'R', align: 'end', variant: 'default', text: 'Can you share the exact error?' } }],
    ['start with two bubbles', { look: 'bubbles', set: { initials: 'R', text: "Here's the error from the logs" } }],
    ['start with a header', { look: 'header-footer', set: { footer: '', text: 'I already checked the logs.' } }],
    ['end with a footer', { look: 'header-footer', set: { header: '', align: 'end', variant: 'default', text: 'Send the report to the team. Ping @shadcn if you need help.' } }],
  ],
  'message-more': [
    ['start with an avatar and a footer', { set: { initials: 'R', footer: 'show', text: 'Alright, let me take a look.' } }],
    ['end with an avatar and a footer', { set: { initials: 'R', footer: 'show', align: 'end', variant: 'default', text: "It's a one-line change." } }],
    ['a group of two messages', { look: 'group', set: { initials: 'R', text: 'I checked the registry addresses.' } }],
    ['start with a header, a ghost bubble and a footer', { look: 'header-footer', set: { variant: 'ghost', text: 'Ghost bubbles take the full width of the container.' } }],
    ['start with a footer of three ghost icon buttons', { look: 'actions', set: { text: 'The install failure is coming from the workspace package.' } }],
  ],
}
test.todo('gap message-icon-shape: the footer icons are lucide shapes: a shape\'s stroke has butt caps and miter joins where lucide\'s are round (compile/elementsShape.ts:199-200 writes only stroke and stroke-width), and it has no hover layer or currentColor paint, so on hover shadcn\'s icon turns accent-foreground and ours keeps muted-foreground: 38 and 39 px over at rest, light and dark, at 1280, 834 and 390 px')
for (const [file, parts] of Object.entries(PAGES)) {
  for (const [i, [name]] of parts.entries()) {
    test(`shadcn.message ${name} (${file}.html) ${file === 'message-more' && i === 4 ? 'is over the gate only by the icons\' caps and joins (gap message-icon-shape)' : 'matches shadcn in every cell'}`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: refs[file], culm: culmPage(parts.map(([, p]) => p)), selector: `main > div > :nth-child(${i + 1})`, states: ['rest'] })
      assert.equal(cells.length, 6)
      t.diagnostic(line(cells))
      // the footer of icon buttons is over the gate in every cell: a shape's stroke has butt caps and miter joins where lucide's are round (gap message-icon-shape)
      if (file === 'message-more' && i === 4) {
        pinned(cells, ALL)
        figures(cells, [38, 39, 38, 39, 38, 39])
      } else pinned(cells, NONE)
    })
  }
}
