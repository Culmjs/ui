import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look: 'static' | 'reading', id = 'pg1'): Node => {
  const r = insertBlock(registry, 'shadcn.progress', look, id)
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
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === id)!
const words = (n: Node) => (n.props?.runs as { text: string }[])[0].text

test('static is a named column: a row of a muted 13 px label and an ink 13 px "70%", then an 8 px accentSoft pill track clipping a brand fill at 70%', () => {
  const root = inserted('static')
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Progress')
  assert.deepEqual(root.slot, {})
  assert.deepEqual(root.children!.map((c) => [c.kind, c.id]), [['row', 'pg1.head'], ['box', 'pg1.track']])
  const [label, pct] = find(root, 'pg1.head').children!
  assert.deepEqual([label.kind, label.id, words(label), label.style?.base?.color, label.style?.base?.size], ['text', 'pg1.label', 'Progress', 'muted', 13])
  assert.deepEqual([pct.kind, pct.id, words(pct), pct.style?.base?.color, pct.style?.base?.size], ['text', 'pg1.pct', '70%', 'ink', 13])
  assert.equal(find(root, 'pg1.head').style?.base?.justify, 'between')
  const track = find(root, 'pg1.track').style!.base!
  assert.deepEqual([track.width, track.height, track.bg, track.radius, track.overflow], ['fill', { n: 8, unit: 'px' }, 'accentSoft', 999, 'clip'])
  const fill = find(root, 'pg1.fill')
  assert.equal(fill.kind, 'box')
  assert.deepEqual([fill.style!.base!.width, fill.style!.base!.height, fill.style!.base!.bg], [{ n: 70, unit: '%' }, { n: 8, unit: 'px' }, 'brand'])
  assert.equal(fill.on, undefined)
})

test('reading is a named column holding a track and a fill at 0% that follows page scroll; it has no label', () => {
  const root = inserted('reading')
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Reading progress')
  assert.deepEqual(root.slot, {})
  assert.deepEqual(nodes(root).map((n) => n.id), ['pg1', 'pg1.track', 'pg1.fill'])
  assert.deepEqual(root.style?.base, { width: 'fill', sticky: 'top', z: 50 })
  const track = find(root, 'pg1.track').style!.base!
  assert.deepEqual([track.width, track.height, track.bg, track.radius, track.overflow], ['fill', { n: 8, unit: 'px' }, 'accentSoft', 999, 'clip'])
  const fill = find(root, 'pg1.fill')
  assert.deepEqual(fill.style!.base!.width, { n: 0, unit: '%' })
  assert.equal(fill.style!.base!.bg, 'brand')
  assert.deepEqual(fill.on, [{ on: 'scroll', do: { progress: 'page' } }])
})

test('both looks validate on emptySite and compile', () => {
  for (const look of ['static', 'reading'] as const) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  }
})

test('value is whole percents on the fill: 70 by default, 35 writes {n:35,unit:%}, 150 clamps to 100, -5 to 0, 33.6 rounds to 34', () => {
  let root = inserted('static')
  assert.equal(readSettings(registry, root).value, 70)
  root = set(root, 'value', 35)
  assert.deepEqual(find(root, 'pg1.fill').style!.base!.width, { n: 35, unit: '%' })
  for (const [given, back] of [[35, 35], [150, 100], [-5, 0], [33.6, 34], [0, 0]]) {
    root = set(root, 'value', given)
    assert.equal(readSettings(registry, root).value, back, String(given))
    assert.deepEqual(validateSite(siteWith(root), registry), [], String(given))
  }
  assert.equal(applySetting(registry, root, 'value', 'a lot').ok, false)
})

// One action takes the setting's value for every action it lists, and a number is not runs, so value cannot also write the "N%" text.
test('value does not write the text: valueText is its own text setting on the "70%" node, and label is the label', () => {
  let root = set(inserted('static'), 'value', 40)
  assert.equal(words(find(root, 'pg1.pct')), '70%')
  root = set(root, 'valueText', '40%')
  assert.equal(readSettings(registry, root).valueText, '40%')
  assert.equal(words(find(root, 'pg1.pct')), '40%')
  root = set(root, 'label', 'Upload')
  assert.equal(readSettings(registry, root).label, 'Upload')
  assert.equal(words(find(root, 'pg1.label')), 'Upload')
  assert.equal(readSettings(registry, root).value, 40)
})

// Settings are block-wide. A setting whose node the inserted look lacks is skipped, and readSettings leaves it out.
test('on reading, label and valueText are skipped and left out of readSettings; value writes only the authored width the script overwrites on scroll', () => {
  const root = inserted('reading')
  for (const k of ['label', 'valueText']) {
    const r = applySetting(registry, root, k, 'x')
    assert.ok(r.ok, k)
    assert.deepEqual(r.root, root, k)
  }
  assert.deepEqual(Object.keys(readSettings(registry, root)), ['value'])
  assert.equal(readSettings(registry, root).value, 0)
  const moved = set(root, 'value', 50)
  assert.deepEqual(find(moved, 'pg1.fill').style!.base!.width, { n: 50, unit: '%' })
  assert.deepEqual(find(moved, 'pg1.fill').on, [{ on: 'scroll', do: { progress: 'page' } }])
  assert.deepEqual(validateSite(siteWith(moved), registry), [])
})

test('a fresh insert is as inserted, and so is every setting', () => {
  let root = inserted('static')
  assert.equal(isAsInserted(registry, root), true)
  for (const [k, v] of [['value', 20], ['valueText', '20%'], ['label', 'Upload']] as const) {
    root = set(root, k, v)
    assert.equal(isAsInserted(registry, root), true, k)
  }
})

test('the colours are core ones, and no hex', () => {
  for (const look of ['static', 'reading'] as const) {
    for (const n of nodes(inserted(look))) for (const c of [n.style?.base?.color, n.style?.base?.bg]) if (c !== undefined) assert.ok(COLOURS.includes(c as string), `${n.id}: ${c}`)
    assert.ok(!JSON.stringify(inserted(look)).includes('#'))
  }
})

// compilePage emits the tools script's tag itself (not only `culm build`); the file lands in dist on a build.
test('the compiled page loads /_culm/tools.js for reading and not for static', () => {
  const src = /<script[^>]*src="\/_culm\/tools\.js"/
  const reading = compilePage(siteWith(inserted('reading')), 'home', { registry })
  assert.ok(reading.ok)
  assert.match(reading.css, /position:sticky;top:0;z-index:50/)
  assert.match(reading.html, src)
  assert.match(reading.html, /data-s-on="scroll:progress:page"/)
  const bar = compilePage(siteWith(inserted('static')), 'home', { registry })
  assert.ok(bar.ok)
  assert.ok(!src.test(bar.html))
  assert.ok(!bar.html.includes('data-s-on'))
})

const profile = { kinds: ['column', 'row', 'text', 'box'], blocks: ['shadcn.progress'], layout: 'desktop' as const, elements: 40, depth: 8 }
const home = { page: 'home' }
const op = (look: string, id = 'pg1') => ({ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.progress', look, id }) as never

test('a surface with column, row, text, box and shadcn.progress inserts static, and sets its value', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op('static'), { op: 'setBlockSetting', tree: home, id: 'pg1', key: 'value', value: 30 }] as never[])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
})

test('a surface refuses reading with surface.trigger, on the fill', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok)
  const r = made.surface.apply([op('reading')])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].code, 'POLICY_VIOLATION')
  assert.equal(r.problems[0].rule, 'surface.trigger')
  assert.equal(r.problems[0].nodeId, 'pg1.fill')
})

test('a surface without the box kind refuses static with surface.kind, and without shadcn.progress in blocks with surface.block', () => {
  const noBox = createSurface({ registry, profile: { ...profile, kinds: ['column', 'row', 'text'] }, look: LOOK })
  assert.ok(noBox.ok)
  const a = noBox.surface.apply([op('static')])
  assert.ok(!a.ok)
  assert.equal(a.problems[0].rule, 'surface.kind')
  const narrow = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const b = narrow.surface.apply([op('static')])
  assert.ok(!b.ok)
  assert.equal(b.problems[0].rule, 'surface.block')
})

test('the shadcn.progress guide names the tier of each look, the kinds, the settings, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.progress')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/static[^.]*safe in a surface/i.test(g), 'static tier')
  assert.ok(/reading[^.]*site only[^.]*surface\.trigger/i.test(g), 'reading tier')
  assert.ok(/column, row, text and box kinds/.test(g), 'kinds')
  assert.ok(/value/.test(g) && /valueText/.test(g), 'settings')
  assert.ok(/value, label and valueText are ignored on reading/.test(g), 'ignored on reading')
  assert.ok(/first in the page column or in the header/.test(g) && /draws over a sticky header/.test(g), 'placement')
})
