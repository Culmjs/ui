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

const inserted = (id = 'tb1'): Node => {
  const r = insertBlock(registry, 'shadcn.table', 'simple', id)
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
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === id)
const short = (n: Node) => n.id.replace(/^tb1\./, '')

test('the simple look is a named column that scrolls sideways, holding a header table of 3 rows of 3 cells, each cell one text', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Table')
  assert.deepEqual(root.slot, {})
  assert.equal(root.style?.base?.overflow, 'scroll-x')
  assert.equal(root.style?.base?.width, 'fill')
  assert.equal(root.children!.length, 1)
  const tbl = root.children![0]
  assert.equal(tbl.kind, 'table')
  assert.equal(tbl.name, 'Grid')
  assert.equal(tbl.style?.base?.nowrap, undefined, 'a tablet and a desktop wrap a long cell between words')
  assert.equal(tbl.style?.phone?.nowrap, true, 'on a phone words stay whole, so a wide table is wide and its wrapper scrolls')
  assert.equal(tbl.props?.header, true)
  assert.deepEqual(tbl.children!.map((r) => [r.kind, short(r)]), [0, 1, 2].map((i) => ['table-row', `r${i}`]))
  tbl.children!.forEach((row, r) => {
    assert.deepEqual(row.children!.map((c) => [c.kind, short(c)]), [0, 1, 2].map((c) => ['table-cell', `r${r}c${c}`]))
    row.children!.forEach((cell, c) => {
      assert.equal(cell.children!.length, 1)
      assert.equal(cell.children![0].kind, 'text')
      assert.equal(short(cell.children![0]), `r${r}c${c}t`)
      assert.deepEqual(cell.style?.base?.padding, [8, 12, 8, 12], cell.id)
      assert.equal(cell.style?.base?.textAlign, 'start', cell.id)
      assert.equal(cell.children![0].style?.base?.color, 'ink')
    })
  })
})

test('the header row is accentSoft with weight 600, every row has a line bottom border', () => {
  const [head, ...body] = inserted().children![0].children!
  assert.equal(head.style?.base?.bg, 'accentSoft')
  for (const c of head.children!) assert.equal(c.style?.base?.weight, 600, c.id)
  for (const row of body) {
    assert.equal(row.style?.base?.bg, undefined)
    for (const c of row.children!) assert.notEqual(c.style?.base?.weight, 600, c.id)
  }
  for (const row of [head, ...body]) assert.deepEqual(row.style?.base?.borderBottom, { width: 1, color: 'line' }, row.id)
})

test('the look validates on emptySite and compiles a row of th, then two rows of td, in a scrolling wrapper', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/<table/g)?.length, 1)
  assert.equal(page.html.match(/<tr/g)?.length, 3)
  assert.equal(page.html.match(/<th[ >]/g)?.length, 3)
  assert.equal(page.html.match(/<td[ >]/g)?.length, 6)
  assert.ok(page.html.indexOf('<th') < page.html.indexOf('<td'))
  assert.match(page.html, /overflow-x:auto/)
})

test('header is a switch on the table: the default reads on, off compiles all td, back on compiles th', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).header, true)
  root = set(root, 'header', false)
  assert.equal(readSettings(registry, root).header, false)
  assert.equal(find(root, 'tb1.tbl')!.props?.header, false)
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  const off = compilePage(siteWith(root), 'home', { registry })
  assert.ok(off.ok)
  assert.equal(off.html.match(/<th[ >]/g)?.length ?? 0, 0)
  assert.equal(off.html.match(/<td[ >]/g)?.length, 9)
  root = set(root, 'header', true)
  assert.equal(readSettings(registry, root).header, true)
  const on = compilePage(siteWith(root), 'home', { registry })
  assert.ok(on.ok)
  assert.equal(on.html.match(/<th[ >]/g)?.length, 3)
})

// A switch cannot drive this: a choose on a switch reads a string option key back, and !!'fit' is true.
test('scroll is a select: the default reads scroll, fit takes the scroll and the phone nowrap off so words wrap, scroll puts both back', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).scroll, 'scroll')
  root = set(root, 'scroll', 'fit')
  assert.equal(readSettings(registry, root).scroll, 'fit')
  assert.notEqual(root.style?.base?.overflow, 'scroll-x')
  assert.equal(find(root, 'tb1.tbl')!.style?.phone?.nowrap, undefined)
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  const fit = compilePage(siteWith(root), 'home', { registry })
  assert.ok(fit.ok)
  assert.ok(!/overflow-x:auto/.test(fit.html))
  root = set(root, 'scroll', 'scroll')
  assert.equal(readSettings(registry, root).scroll, 'scroll')
  assert.equal(root.style?.base?.overflow, 'scroll-x')
  assert.equal(find(root, 'tb1.tbl')!.style?.phone?.nowrap, true)
  assert.equal(applySetting(registry, root, 'scroll', 'nope').ok, false)
})

test('a fresh insert is as inserted, and so are both settings', () => {
  let root = inserted()
  assert.equal(isAsInserted(registry, root), true)
  for (const [k, v] of [['header', false], ['scroll', 'fit']] as const) {
    root = set(root, k, v)
    assert.equal(isAsInserted(registry, root), true, k)
  }
})

// No setting writes a cell, so an edit to a cell's words (what setText does) is a change the owner made: core says the block is no longer as inserted.
test('editing a cell\'s words is no longer as inserted', () => {
  const root = inserted()
  const cell = find(root, 'tb1.r1c0t')!
  assert.deepEqual(cell.props?.runs, [{ text: 'Starter' }])
  cell.props = { ...cell.props, runs: [{ text: 'Edited' }] }
  assert.equal(isAsInserted(registry, root), false)
})

test('the look names no colour but a core one or line, and no hex', () => {
  for (const n of nodes(inserted())) {
    const b = n.style?.base
    for (const c of [b?.color, b?.bg]) if (c !== undefined) assert.ok(COLOURS.includes(c as string), `${n.id}: ${c}`)
  }
  assert.ok(!JSON.stringify(inserted()).includes('#'))
})

const kinds = ['column', 'table', 'table-row', 'table-cell', 'text']
const profile = { kinds, blocks: ['shadcn.table'], layout: 'desktop' as const, elements: 160, depth: 8 }
const home = { page: 'home' }
const op = { op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.table', look: 'simple', id: 'tb1' } as never

test('a surface with column, table, table-row, table-cell, text and shadcn.table inserts it', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
})

test('the surface ceiling: the table costs 1 + rows x (1 + 2 x cols) nodes, at most 156 (160 less the 4 the surface adds), and the whole look one more for the column', () => {
  const [rows, cols] = [3, 3]
  const cost = 1 + rows * (1 + 2 * cols)
  assert.equal(nodes(find(inserted(), 'tb1.tbl')!).length, cost)
  assert.equal(nodes(inserted()).length, cost + 1)
  assert.ok(cost + 1 <= 156, String(cost + 1))
})

test('a surface edits a cell with setText on rNcNt and adds a row with add', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok)
  assert.ok(made.surface.apply([op]).ok)
  const text = made.surface.apply([{ op: 'setText', tree: home, id: 'tb1.r1c0t', text: 'Edited' }] as never[])
  assert.ok(text.ok, JSON.stringify(!text.ok && text.problems))
  const cell = (c: number) => ({ id: `nr3c${c}`, kind: 'table-cell', children: [{ id: `nr3c${c}t`, kind: 'text', props: { runs: [{ text: `New ${c}` }] } }] })
  const row = made.surface.apply([{ op: 'add', tree: home, parent: 'tb1.tbl', index: 3, node: { id: 'nr3', kind: 'table-row', children: [0, 1, 2].map(cell) } }] as never[])
  assert.ok(row.ok, JSON.stringify(!row.ok && row.problems))
})

test('the surface limit the guide states holds: 22 rows of 3 cells insert (2 + 22 x 7 = 156), a 23rd is refused', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok)
  assert.ok(made.surface.apply([op]).ok)
  const row = (r: number) => ({ op: 'add', tree: home, parent: 'tb1.tbl', index: r, node: { id: `nr${r}`, kind: 'table-row', children: [0, 1, 2].map((c) => ({ id: `nr${r}c${c}`, kind: 'table-cell', children: [{ id: `nr${r}c${c}t`, kind: 'text', props: { runs: [{ text: 'x' }] } }] })) } })
  for (let r = 3; r < 22; r++) {
    const ok = made.surface.apply([row(r)] as never[])
    assert.ok(ok.ok, `row ${r + 1}: ${JSON.stringify(!ok.ok && ok.problems)}`)
  }
  const over = made.surface.apply([row(22)] as never[])
  assert.ok(!over.ok, 'the 23rd row is over the ceiling')
  assert.equal(over.problems[0].code, 'RESOURCE_LIMIT_EXCEEDED')
  assert.equal(over.problems[0].path, 'elements')
  assert.match(over.problems[0].message, /elements is 167, the profile's ceiling is 160/)
})

test('a surface with only the table kind refuses with surface.kind', () => {
  const made = createSurface({ registry, profile: { ...profile, kinds: ['column', 'table'] }, look: LOOK })
  assert.ok(made.ok)
  const r = made.surface.apply([op])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.kind')
})

test('a surface without shadcn.table in blocks refuses it with surface.block', () => {
  const made = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(made.ok)
  const r = made.surface.apply([op])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.block')
})

test('the shadcn.table guide names the tier, the kinds, setText on rNcNt, add a row, the rows x cols limit, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.table')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column, table, table-row, table-cell and text kinds/.test(g), 'kinds')
  assert.ok(/setText/.test(g) && /<id>\.rNcNt/.test(g), 'setText on <id>.rNcNt, the id prefixed by the block id')
  assert.ok(/add a row/.test(g) && /<id>\.tbl/.test(g), 'add a row on <id>.tbl')
  assert.ok(/off keeps the first row shaded/.test(g), 'header off keeps the shading')
  assert.ok(/rows x cols/.test(g) && /2 \+ rows x \(1 \+ 2 x cols\) is at most 156/.test(g), 'limit')
  assert.ok(/in a surface \(160 elements, shared with other nodes\)/.test(g), 'the 156 is the surface ceiling')
  assert.ok(/N counts from 0; r0 is the header row/.test(g), 'zero-based ids')
  assert.ok(/header/.test(g) && /scroll/.test(g), 'settings')
})

test('cell ids count from 0: r0c0t is the header cell, r2c2t the last one, and there is no r3 or c3', () => {
  const root = inserted()
  const words = (id: string) => (find(root, `tb1.${id}`)?.props?.runs as { text: string }[] | undefined)?.[0].text
  assert.equal(words('r0c0t'), 'Plan')
  assert.equal(words('r2c2t'), '$20')
  assert.equal(find(root, 'tb1.r3c0t'), undefined)
  assert.equal(find(root, 'tb1.r0c3t'), undefined)
  assert.equal(find(root, 'tb1.r1')!.children![0].kind, 'table-cell')
})

test('header off changes only the tags: the first row keeps its accentSoft and weight 600 (the guide says so)', () => {
  const root = set(inserted(), 'header', false)
  const head = find(root, 'tb1.r0')!
  assert.equal(head.style?.base?.bg, 'accentSoft')
  assert.equal(head.children![0].style?.base?.weight, 600)
})
