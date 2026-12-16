import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'co1'): Node => {
  const r = insertBlock(registry, 'shadcn.collapsible', 'default', id)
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

test('the default look is a details with a summary and no marker, and a content column of two bordered items', () => {
  const root = inserted()
  assert.equal(root.kind, 'details')
  assert.equal(root.name, 'Collapsible')
  assert.equal(root.props?.marker, 'none')
  assert.equal(typeof root.props?.summary, 'string')
  assert.ok(!('open' in (root.props ?? {})), 'it starts closed')
  const [content] = root.children!
  assert.equal(content.kind, 'column')
  assert.deepEqual(content.children!.map((n) => n.id.replace(/^co1\./, '')), ['item1', 'item2'])
})

// collapsible-demo.tsx: the root `flex w-[350px] flex-col gap-2`, the heading `text-sm font-semibold`, the content `flex flex-col gap-2`, each item `rounded-md border px-4 py-2 text-sm`
test('the numbers are the demo\'s: 350 px wide at most, the heading 14 over 20 at weight 600, 8 px between the heading, the items and each other, the items 8 px corners, a 1 px border and 8 16 padding', () => {
  const root = inserted()
  assert.deepEqual(root.style?.base?.maxWidth, { n: 350, unit: 'px' })
  assert.deepEqual([root.style?.base?.size, root.style?.base?.lineHeight, root.style?.base?.weight], [14, 20 / 14, 600])
  const content = root.children![0]
  assert.deepEqual([content.style?.base?.gap, content.style?.base?.padding], [8, [8, 0, 0, 0]])
  for (const n of content.children!) {
    const b = n.style!.base!
    assert.deepEqual([b.radius, b.padding, b.border, b.size, b.lineHeight, b.weight], [8, [8, 16, 8, 16], { width: 1, color: { style: 'shadcn-border' } }, 14, 20 / 14, 400])
  }
})

test('it validates and compiles to a closed details with a summary and no script but the pointer script', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/<details/g)?.length, 1)
  assert.equal(page.html.match(/<summary/g)?.length, 1)
  assert.ok(!/<details[^>]* open/.test(page.html), 'closed')
  assert.ok(!/<details[^>]* name=/.test(page.html), 'no shared name: it opens on its own')
  const scripts = page.html.match(/<script[^>]*>[\s\S]*?<\/script>/g) ?? []
  assert.equal(scripts.length, 1, 'only core\'s standard pointer script')
  assert.match(scripts[0], /data-s-pattern/)
})

test('title, item1 and item2 write the summary and the two items, each read back, and the block is as inserted after them', () => {
  let root = inserted()
  root = set(root, 'title', 'Three repositories')
  root = set(root, 'item1', 'first')
  root = set(root, 'item2', 'second')
  const s = readSettings(registry, root)
  assert.deepEqual([s.title, s.item1, s.item2], ['Three repositories', 'first', 'second'])
  assert.equal(root.props?.summary, 'Three repositories')
  assert.equal(isAsInserted(registry, root), true)
  assert.ok(isAsInserted(registry, inserted()))
})

test('the look names palette colours only (shadcn-border, shadcn-foreground), and no hex', () => {
  for (const n of nodes(inserted())) {
    for (const v of [n.style?.base?.color, (n.style?.base?.border as { color?: unknown } | undefined)?.color]) {
      if (v !== undefined) assert.ok(/^shadcn-(border|foreground)$/.test((v as { style: string }).style), `${n.id}: ${JSON.stringify(v)}`)
    }
  }
  assert.ok(!JSON.stringify(inserted()).includes('#'))
})

test('the collapsible has no button, so it needs no tap-target allow', () => {
  assert.ok(!nodes(inserted()).some((n) => n.kind === 'button'))
  assert.ok(!ui.allow!.some((a) => a.block === 'shadcn.collapsible'))
})

const profile = { kinds: ['details', 'column', 'text'], blocks: ['shadcn.collapsible'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.collapsible', look: 'default', id: 'co1' } as never

test('a surface with details, column, text and shadcn.collapsible inserts it; without the details kind or the block it refuses', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  assert.ok(made.surface.apply([op]).ok)
  const noKind = createSurface({ registry, profile: { ...profile, kinds: ['column', 'text'] }, look: LOOK })
  assert.ok(noKind.ok)
  const r1 = noKind.surface.apply([op])
  assert.ok(!r1.ok)
  assert.equal(r1.problems[0].rule, 'surface.kind')
  const noBlock = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(noBlock.ok)
  const r2 = noBlock.surface.apply([op])
  assert.ok(!r2.ok)
  assert.equal(r2.problems[0].rule, 'surface.block')
})

test('the shadcn.collapsible guide names the tier, the kinds, the settings and the start state, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.collapsible')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/details, column and text kinds/.test(g), 'kinds')
  assert.ok(/title/.test(g) && /item1 and item2/.test(g), 'settings')
  assert.ok(/starts closed/.test(g) && /no script/i.test(g), 'start state')
})
