import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { styleOf } from '../src/blocks/button.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look = 'default', id = 'co1'): Node => {
  const r = insertBlock(registry, 'shadcn.collapsible', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const byName = (root: Node, name: string) => nodes(root).find((n) => n.name === name)!

// collapsible-demo.tsx: `<Collapsible className="flex w-[350px] flex-col gap-2">`, a `flex items-center justify-between gap-4 px-4` header of an h4 and the trigger, an always-visible item, then the content
test('the default look is a column that holds the state "expanded" (off at the start): the header row, the first item, and the hidden content', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Collapsible')
  assert.deepEqual(root.state, [{ name: 'expanded', values: 'on-off', initial: 'off' }])
  assert.deepEqual(root.children!.map((n) => n.name), ['Header', 'Item 0', 'Content'])
})

test('the trigger is the exact ghost icon-sm button (size-8), holding the chevrons-up-down shape, and a click toggles "expanded"', () => {
  const button = byName(inserted(), 'Toggle')
  assert.equal(button.kind, 'button')
  assert.deepEqual(button.style, styleOf('ghost', 'icon-sm'))
  assert.deepEqual([button.style!.base!.width, button.style!.base!.height], [{ n: 32, unit: 'px' }, { n: 32, unit: 'px' }])
  assert.deepEqual(button.on, [{ on: 'click', do: { toggle: 'expanded' } }])
  const [shape] = button.children!
  assert.equal(shape.kind, 'shape')
  assert.deepEqual([shape.style!.base!.width, shape.style!.base!.height], [{ n: 16, unit: 'px' }, { n: 16, unit: 'px' }])
  // lucide 0.474.0 chevrons-up-down: `m7 15 5 5 5-5` and `m7 9 5-5 5 5`, each drawn as a filled round-capped outline, centred in the 32 px button
  const g = shape.props!.geometry as { type: string; d: string; view: number[] }
  assert.equal(g.type, 'path')
  assert.deepEqual(g.view, [24, 24])
  assert.equal((g.d.match(/M/g) ?? []).length, 4, 'two chevrons of two strokes each')
  assert.deepEqual(shape.placement, { mode: 'behind', x: 8, y: 8 })
  assert.equal(shape.props!.label, 'Toggle', 'the shape is the name of the button: shadcn\'s sr-only "Toggle"')
})

test('the first item is always visible: no hide, no state layer', () => {
  const first = byName(inserted(), 'Item 0')
  assert.equal(first.style!.base!.hidden, undefined)
  assert.equal(first.style!.when, undefined)
})

test('the content is hidden at rest and shown while expanded is on', () => {
  const content = byName(inserted(), 'Content')
  assert.equal(content.style!.base!.hidden, true)
  assert.deepEqual(content.style!.when, [{ state: 'expanded', is: 'on', decl: { hidden: false } }])
  assert.deepEqual(content.children!.map((n) => n.name), ['Item 1', 'Item 2'])
})

// collapsible-demo.tsx: each item `rounded-md border px-4 py-2 font-mono text-sm`, the heading `text-sm font-semibold`
test('items are font-mono, the header row has px-4, and the numbers are the demo\'s', () => {
  const root = inserted()
  assert.deepEqual(root.style?.base?.maxWidth, { n: 350, unit: 'px' })
  assert.equal(root.style?.base?.gap, 8)
  const header = byName(root, 'Header')
  assert.deepEqual([header.kind, header.style!.base!.padding, header.style!.base!.gap, header.style!.base!.justify, header.style!.base!.align], ['row', [0, 16, 0, 16], 16, 'between', 'center'])
  const title = byName(root, 'Title')
  assert.equal(title.props!.level, 'h4')
  assert.deepEqual([title.style!.base!.size, title.style!.base!.lineHeight, title.style!.base!.weight], [14, 20 / 14, 600])
  for (const name of ['Item 0', 'Item 1', 'Item 2']) {
    const b = byName(root, name).style!.base!
    assert.deepEqual([b.radius, b.padding, b.border, b.size, b.lineHeight, b.weight, b.font], [8, [8, 16, 8, 16], { width: 1, color: { style: 'shadcn-border' } }, 14, 20 / 14, 400, 'sys:mono'], name)
  }
})

// Core cannot fade the content in with a transition: `hidden` is `display: none` (style/decl.ts:915) and a transition does not run from display: none, so the opacity of the content under style.when jumps (probed).
// A motion bound to the state runs a CSS animation when the content is shown, so it fades: shadcn's CollapsibleContent has no class and opens instantly, so this is a departure, the owner's.
test('the default look fades the content in over 150 ms when expanded turns on; the still look has no motion', () => {
  const content = byName(inserted(), 'Content')
  assert.deepEqual(content.motion, { trigger: { state: 'expanded', is: 'on' }, steps: [{ target: 'self', from: { opacity: 0 }, to: { opacity: 1 }, durationMs: 150, ease: 'ease-out' }] })
  assert.equal(byName(inserted('still'), 'Content').motion, undefined)
  assert.deepEqual(JSON.stringify(byName(inserted('still'), 'Content').style), JSON.stringify(content.style))
})

test('it validates and compiles: the closed state on the root, the toggle on the button, and the states script, no details', () => {
  for (const look of ['default', 'still']) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [])
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.html, /data-s-expanded="off"/)
    assert.match(page.html, /<button[^>]* data-s-on="click:toggle:expanded"/)
    assert.ok(!/<details/.test(page.html))
    const scripts = page.html.match(/<script[^>]*>[\s\S]*?<\/script>/g) ?? []
    assert.equal(scripts.length, 1, `${look}: core's states script alone (the fade is css)`)
    assert.match(scripts[0], /aria-expanded/)
  }
})

test('title, first, item1 and item2 write the heading and the three items, each read back, and the block is as inserted after them', () => {
  let root = inserted()
  root = set(root, 'title', 'Three repositories')
  root = set(root, 'first', 'zero')
  root = set(root, 'item1', 'first')
  root = set(root, 'item2', 'second')
  const s = readSettings(registry, root)
  assert.deepEqual([s.title, s.first, s.item1, s.item2], ['Three repositories', 'zero', 'first', 'second'])
  assert.equal((byName(root, 'Title').props?.runs as { text: string }[])[0].text, 'Three repositories')
  assert.equal(isAsInserted(registry, root), true)
  assert.ok(isAsInserted(registry, inserted()))
  assert.ok(isAsInserted(registry, inserted('still')))
})

test('the look names palette colours only (shadcn-border, shadcn-foreground), and no hex', () => {
  for (const look of ['default', 'still'])
    for (const n of nodes(inserted(look))) {
      const b = n.style?.base
      for (const v of [b?.color, (b?.border as { color?: unknown } | undefined)?.color, b?.bg]) {
        if (v !== undefined) assert.ok(/^shadcn-(border|foreground|accent|accent-foreground)$/.test((v as { style: string }).style), `${n.id}: ${JSON.stringify(v)}`)
      }
    }
  assert.ok(!JSON.stringify(inserted()).includes('#'))
})

test('the trigger needs the tap-target allow, as the other small buttons do', () => {
  assert.ok(ui.allow!.some((a) => a.block === 'shadcn.collapsible' && a.part === 'toggle'))
})

const profile = { kinds: ['column', 'row', 'text', 'button', 'shape'], blocks: ['shadcn.collapsible'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.collapsible', look, id: 'co1' }) as never

// a surface runs core's states (a click trigger and a state are not refused), but refuses a motion (validate/surface.ts:280): the fade makes the default look site only, the still look is surface-safe
test('a surface takes the still look; it refuses the default look (surface.motion), a profile without a kind or without the block (surface.kind, surface.block)', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  assert.ok(made.surface.apply([op('still')]).ok)
  const motion = createSurface({ registry, profile, look: LOOK })
  assert.ok(motion.ok)
  const r0 = motion.surface.apply([op('default')])
  assert.ok(!r0.ok)
  assert.equal(r0.problems[0].rule, 'surface.motion')
  for (const kind of ['button', 'shape', 'row']) {
    const lacking = createSurface({ registry, profile: { ...profile, kinds: profile.kinds.filter((k) => k !== kind) }, look: LOOK })
    assert.ok(lacking.ok)
    const r1 = lacking.surface.apply([op('still')])
    assert.ok(!r1.ok, kind)
    assert.equal(r1.problems[0].rule, 'surface.kind')
  }
  const noBlock = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(noBlock.ok)
  const r2 = noBlock.surface.apply([op('still')])
  assert.ok(!r2.ok)
  assert.equal(r2.problems[0].rule, 'surface.block')
})

test('the shadcn.collapsible guide names the tier, the looks, the kinds, the settings and the start state, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.collapsible')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/states runtime/i.test(g) && /script/i.test(g), 'tier')
  assert.ok(/site only/i.test(g) && /surface\.motion/.test(g) && /still/.test(g), 'looks')
  assert.ok(/column, row, text, button and shape kinds/.test(g), 'kinds')
  assert.ok(/title, first, item1 and item2/.test(g), 'settings')
  assert.ok(/starts closed/.test(g), 'start state')
})
