import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { figures, line, pinned, withCss, NONE, fails } from './pins.ts'
import type { Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const VARIANTS = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive']
const theme = readFileSync(new URL('theme.css', REF), 'utf8')
const refs: Record<string, string> = {}
before(async () => {
  for (const n of ['bubble', 'bubble-link', 'bubble-reactions', 'bubble-group']) refs[n] = await buildReference(readFileSync(new URL(`${n}.html`, REF), 'utf8'), theme)
})

type Part = { look?: string; set?: Record<string, string>; pad?: boolean }
function block(id: string, p: Part): Node {
  const r = insertBlock(registry, 'shadcn.bubble', p.look ?? 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(p.set ?? {})) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : `${k}=${v} ${JSON.stringify(s.problems)}`)
    root = s.root
  }
  // the reference holds the group in a py-6 div, so the reactions are inside the clip
  return p.pad ? ({ id: `${id}w`, kind: 'box', name: 'Wrap', slot: {}, style: { base: { padding: [24, 0, 24, 0] } }, children: [root] } as Node) : root
}
/** The parts of a reference page in the same column: padding 24, gap 16. */
function culmPage(parts: Part[]): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = parts.map((p, i) => block(`b${i + 1}`, p))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
const nth = (n: number) => `main > div > :nth-child(${n})`
const linkOf = (n: number) => `main > div > :nth-child(${n}) a`

// bubble.html: 1 to 7 the variants at align start, 8 default, 9 outline, 10 ghost at align end
const PLAIN: Part[] = [...VARIANTS.map((variant) => ({ set: { variant } })), { set: { align: 'end' } }, { set: { variant: 'outline', align: 'end' } }, { set: { variant: 'ghost', align: 'end' } }]
const NAMES = [...VARIANTS.map((v) => `${v}, align start`), 'default, align end', 'outline, align end', 'ghost, align end']
for (const [i, name] of NAMES.entries()) {
  test(`shadcn.bubble ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: refs.bubble, culm: culmPage(PLAIN), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// bubble-link.html: 1 to 7 the variants as a link at align start, 8 default at align end. The browser's focus outline is taken off both pages: a node has no outline decl (SOURCE.md, Gaps: outline-none).
// The destructive hover in dark is the one cell core cannot write (SOURCE.md, Gaps: dark-after-state): shadcn's hover is destructive/20 over /10 in light and /30 over /20 in dark, a veil of one alpha cannot be both, and a dark layer cannot change a hover.
const LINKS: Part[] = [...VARIANTS.map((variant) => ({ look: 'link', set: { variant } })), { look: 'link', set: { align: 'end' } }]
const DEST_DARK_HOVER = (c: Cell) => c.scheme === 'dark' && c.state === 'hover'
const gapOf = (variant: string) => (variant === 'destructive' ? DEST_DARK_HOVER : NONE)
for (const [i, name] of [...VARIANTS.map((v) => `${v}, align start`), 'default, align end'].entries()) {
  test(`shadcn.bubble link ${name} matches shadcn at rest, hover and focus-visible`, { timeout: 240_000 }, async (t) => {
    const cells = await gate({ reference: withCss(refs['bubble-link']), culm: withCss(culmPage(LINKS)), selector: linkOf(i + 1), states: ['rest', 'hover', 'focus-visible'] })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, gapOf(VARIANTS[i] ?? ''))
    if (VARIANTS[i] === 'destructive') figures(cells, DEST_HOVER, DEST_DARK_HOVER)
  })
}
// Pixels over in the destructive link's dark hover cell at 1280, 834 and 390 px (the same at every width: one element).
const DEST_HOVER = [8574, 8574, 8574]
test.todo(`gap dark-after-state: the destructive bubble link's hover in dark is destructive/30 over destructive/20 in shadcn; Culm's hover is one veil (destructive at 11.1%), exact in light (destructive/20 over /10) and a dark layer cannot change a hover. Pixels over in dark hover, 1280, 834 and 390 px: ${DEST_HOVER.join(', ')} (a mean of 2.6 levels too dim in red)`)

// bubble-reactions.html: 1 top start, 2 top end, 3 bottom start, 4 bottom end (bubble align start), 5 bottom end on a bubble at align end
const SIDES: Part[] = [
  { set: { reactions: 'show', moreReactions: 'show', side: 'top', reactionAlign: 'start' }, pad: true },
  { set: { reactions: 'show', moreReactions: 'show', side: 'top', reactionAlign: 'end' }, pad: true },
  { set: { reactions: 'show', moreReactions: 'show', side: 'bottom', reactionAlign: 'start' }, pad: true },
  { set: { reactions: 'show', moreReactions: 'show', side: 'bottom', reactionAlign: 'end' }, pad: true },
  { set: { reactions: 'show', moreReactions: 'show', align: 'end' }, pad: true },
]
for (const [i, name] of ['top start', 'top end', 'bottom start', 'bottom end', 'bottom end on an end bubble'].entries()) {
  test(`shadcn.bubble reactions ${name} match shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: refs['bubble-reactions'], culm: culmPage(SIDES), selector: nth(i + 1), states: ['rest'] })
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// bubble-group.html: 1 a group of three end-aligned bubbles, the last with a reaction at the start; 2 the confirm bubble (reactions holding shadcn's ghost xs button)
const GROUP: Part[] = [{ look: 'group', set: { align: 'end', reactions: 'show', reaction: '\u{1F440}', reactionAlign: 'start' }, pad: true }, { look: 'confirm', set: { variant: 'destructive' }, pad: true }]
for (const [i, name] of ['a group of three bubbles', 'the confirm bubble'].entries()) {
  test(`shadcn.bubble ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: refs['bubble-group'], culm: culmPage(GROUP), selector: nth(i + 1), states: ['rest'] })
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}
