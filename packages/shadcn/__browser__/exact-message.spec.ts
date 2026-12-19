import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { figures, line, NONE, pinned, withCss } from './pins.ts'
import type { Cell } from '@culmjs/ui-base'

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
for (const [file, parts] of Object.entries(PAGES)) {
  for (const [i, [name]] of parts.entries()) {
    test(`shadcn.message ${name} (${file}.html) matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: refs[file], culm: culmPage(parts.map(([, p]) => p)), selector: `main > div > :nth-child(${i + 1})`, states: ['rest'] })
      assert.equal(cells.length, 6)
      t.diagnostic(line(cells))
      pinned(cells, NONE)
    })
  }
}

// The footer's three icons are core's (currentColor), so on hover the icon follows the button's colour as in shadcn: the light hover is exact. The dark hover is the ghost button's gap dark-after-state (New York's ghost button has no darkHover layer, Nova's and Rhea's have): pixels over, 1280, 834 and 390 px.
const DARK_HOVER = { Copy: [1199, 1199, 1197], Like: [1209, 1209, 1207], Dislike: [1209, 1209, 1207] }
// message-more.html child 5; the buttons are siblings of one tag in each footer (shadcn's `button`, Culm's `a`), so the k-th of the type is the k-th button (Culm's block root is a group around the message, so no child path fits both pages).
const FOOT = (k: number) => `main > div > :nth-child(5) :is(a, button):nth-of-type(${k})`
for (const [k, name] of [[1, 'Copy'], [2, 'Like'], [3, 'Dislike']] as const)
  test(`shadcn.message footer ${name}: the hover matches shadcn in light and is over in dark (gap dark-after-state, via shadcn.button)`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(refs['message-more']), culm: withCss(culmPage(PAGES['message-more'].map(([, p]) => p))), selector: FOOT(k), states: ['hover'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    const dark = (c: Cell) => c.scheme === 'dark'
    pinned(cells, dark)
    figures(cells, DARK_HOVER[name], dark)
  })
test.todo(`gap dark-after-state: the message footer's ghost icon buttons on a dark hover (New York): shadcn's ghost hover is dark:hover:bg-accent/50 and New York's ghost button has no darkHover layer, so the dark hover shows no fill. Pixels over in dark hover, 1280, 834 and 390 px: Copy ${DARK_HOVER.Copy.join(', ')}; Like and Dislike ${DARK_HOVER.Like.join(', ')}`)
