import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look: 'single' | 'grid', id = 'st1'): Node => {
  const r = insertBlock(registry, 'ui.stat', look, id)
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
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]

test('the single look is a named column with an empty slot: a muted 14 px label, an ink fluid 600 value, a muted 13 px delta', () => {
  const root = inserted('single')
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Stat')
  assert.deepEqual(root.slot, {})
  assert.deepEqual(root.children!.map((c) => c.id.replace(/^st1\./, '')), ['label', 'value', 'delta'])
  const [l, v, d] = root.children!.map((c) => c.style!.base!)
  assert.deepEqual([l.color, l.size], ['muted', 14])
  assert.deepEqual([v.color, v.weight, v.fluidSize], ['ink', 600, { min: 28, max: 36 }])
  assert.deepEqual([d.color, d.size], ['muted', 13])
})

test('the grid look is a named grid, 3 columns, 2 on a tablet, 1 on a phone, gap 16, holding three stats with distinct ids', () => {
  const root = inserted('grid')
  assert.equal(root.kind, 'grid')
  assert.equal(root.name, 'Stats')
  assert.deepEqual(root.slot, {})
  assert.deepEqual(root.props, { cols: 3, tabletCols: 2, phoneCols: 1 })
  assert.equal(root.style?.base?.gap, 16)
  assert.equal(root.children!.length, 3)
  for (const c of root.children!) assert.equal(c.kind, 'column')
  const ids = nodes(root).map((n) => n.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const s of ['s1l', 's1v', 's1d', 's2l', 's2v', 's2d', 's3l', 's3v', 's3d']) assert.ok(ids.some((i) => i.endsWith(`.${s}`)), s)
})

test('both looks validate on emptySite and compile', () => {
  for (const look of ['single', 'grid'] as const) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  }
  const page = compilePage(siteWith(inserted('grid')), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.css, /repeat\(3,minmax\(0,1fr\)\)/)
  assert.match(page.css, /repeat\(2,minmax\(0,1fr\)\)/)
  assert.match(page.css, /repeat\(1,minmax\(0,1fr\)\)/)
})

test('single: label, value and delta apply and read back', () => {
  let root = inserted('single')
  for (const k of ['label', 'value', 'delta']) {
    root = set(root, k, `${k} words`)
    assert.equal(readSettings(registry, root)[k], `${k} words`, k)
    assert.deepEqual(find(root, `st1.${k}`)!.props?.runs, [{ text: `${k} words` }], k)
  }
})

test('grid: label1..3, value1..3 and delta1..3 each apply to their own stat and read back', () => {
  let root = inserted('grid')
  const keys = [1, 2, 3].flatMap((i) => [`label${i}`, `value${i}`, `delta${i}`])
  for (const k of keys) {
    root = set(root, k, `${k} words`)
    assert.equal(readSettings(registry, root)[k], `${k} words`, k)
  }
  const at = (id: string) => (find(root, `st1.${id}`)!.props!.runs as { text: string }[])[0].text
  assert.equal(at('s2v'), 'value2 words')
  assert.equal(at('s3d'), 'delta3 words')
  assert.equal(at('s1l'), 'label1 words')
})

// Settings are block-wide. A setting whose node the inserted look lacks is skipped: apply is ok and changes nothing, and readSettings leaves the key out.
test('a setting that names the other look is skipped, not refused, and is left out of readSettings', () => {
  const single = inserted('single')
  const afterGrid = applySetting(registry, single, 'label1', 'Ignored')
  assert.ok(afterGrid.ok)
  assert.deepEqual(afterGrid.root, single)
  const grid = inserted('grid')
  const afterSingle = applySetting(registry, grid, 'label', 'Ignored')
  assert.ok(afterSingle.ok)
  assert.deepEqual(afterSingle.root, grid)
  assert.deepEqual(Object.keys(readSettings(registry, single)).sort(), ['delta', 'label', 'value'])
  assert.deepEqual(Object.keys(readSettings(registry, grid)).sort(), [1, 2, 3].flatMap((i) => [`delta${i}`, `label${i}`, `value${i}`]).sort())
})

test('every stat colour is a core colour, and none is DANGER (no hex anywhere)', () => {
  for (const look of ['single', 'grid'] as const)
    for (const n of nodes(inserted(look))) {
      const c = n.style?.base?.color
      if (c !== undefined) assert.ok(COLOURS.includes(c as string), `${n.id}: ${c}`)
    }
  assert.ok(!JSON.stringify([inserted('single'), inserted('grid')]).includes('#'))
})

const profile = { kinds: ['column', 'text', 'grid'], blocks: ['ui.stat'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string, id = 'st1') => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'ui.stat', look, id }) as never

test('a surface with column, text and ui.stat inserts single; grid also needs the grid kind', () => {
  const full = createSurface({ registry, profile, look: LOOK })
  assert.ok(full.ok, JSON.stringify(!full.ok && full.problems))
  for (const look of ['single', 'grid']) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok)
    const a = r.surface.apply([op(look)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  const noGrid = createSurface({ registry, profile: { ...profile, kinds: ['column', 'text'] }, look: LOOK })
  assert.ok(noGrid.ok)
  assert.ok(noGrid.surface.apply([op('single')]).ok)
  const refused = noGrid.surface.apply([op('grid', 'st2')])
  assert.ok(!refused.ok)
    assert.equal(refused.problems[0].rule, 'surface.kind')
})

test('a surface without ui.stat in blocks refuses it', () => {
  const narrow = createSurface({ registry, profile: { ...profile, blocks: ['ui.button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const r = narrow.surface.apply([op('single')])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.block')
})

test('the ui.stat guide names the tier, the kinds, the settings of each look, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'ui.stat')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column and text kinds/.test(g) && /grid kind|grid for the grid/.test(g), 'kinds')
  assert.ok(/label1\.\.3/.test(g) && /ignored/.test(g), 'settings')
})
