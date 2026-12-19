import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'tb1', look = 'simple'): Node => {
  const r = insertBlock(registry, 'shadcn.table', look, id)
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

const px = (n: number) => ({ n, unit: 'px' })
const base = (n: Node | undefined) => n!.style!.base!

test('the simple look is a relative column that scrolls sideways, holding a header table of 4 rows of 4 cells, each cell one text', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'Table')
  assert.deepEqual(root.slot, {})
  assert.deepEqual(root.style?.base, { position: 'relative', width: 'fill', overflow: 'scroll-x' })
  assert.equal(root.children!.length, 1)
  const tbl = root.children![0]
  assert.equal(tbl.kind, 'table')
  assert.equal(tbl.name, 'Grid')
  assert.deepEqual(tbl.style?.base, { width: 'fill', size: 14, lineHeight: 20 / 14, color: c('foreground'), nowrap: true })
  assert.equal(tbl.props?.header, true)
  assert.deepEqual(tbl.children!.map((r) => [r.kind, short(r)]), [0, 1, 2, 3].map((i) => ['table-row', `r${i}`]))
  tbl.children!.forEach((row, r) => {
    assert.deepEqual(row.children!.map((x) => [x.kind, short(x)]), [0, 1, 2, 3].map((k) => ['table-cell', `r${r}c${k}`]))
    row.children!.forEach((cell, k) => {
      assert.equal(cell.children!.length, 1)
      assert.equal(cell.children![0].kind, 'text')
      assert.equal(short(cell.children![0]), `r${r}c${k}t`)
      assert.equal(cell.style?.base?.textAlign, k === 3 ? 'end' : 'start', cell.id)
    })
  })
})

test('the header cells are 40 px high (height: min-height does nothing on a cell), 0 8 px padding, weight 500 in foreground, the first 100 px wide; body cells are p-2 with the first column weight 500', () => {
  const [head, ...body] = inserted().children![0].children!
  head.children!.forEach((cell, k) => {
    assert.deepEqual(cell.style?.base, { padding: [0, 8, 0, 8], height: px(40), weight: 500, color: c('foreground'), textAlign: k === 3 ? 'end' : 'start', ...(k === 0 && { width: px(100) }) }, cell.id)
  })
  for (const row of body)
    row.children!.forEach((cell, k) => assert.deepEqual(cell.style?.base, { padding: 8, textAlign: k === 3 ? 'end' : 'start', ...(k === 0 && { weight: 500 }) }, cell.id))
})

test('every row has the line bottom border and the muted/50 hover but the last body row, which has no border (the table\'s [&_tr:last-child]:border-0)', () => {
  const rows = inserted().children![0].children!
  rows.forEach((row, r) => {
    assert.deepEqual(row.style?.base, r === 3 ? { transition: { what: 'colour', ms: 150, ease: 'smooth' } } : { borderBottom: { width: 1, color: c('border') }, transition: { what: 'colour', ms: 150, ease: 'smooth' } }, row.id)
    assert.deepEqual(row.style?.hover, { bg: c('muted-50') }, row.id)
  })
})

test('the full look adds a footer row (muted/50, weight 500, a top line, Total over three columns) and a centred muted caption 16 px under the table; every body row keeps its line', () => {
  const root = inserted('tb1', 'full')
  const [tbl, caption] = root.children!
  const rows = tbl.children!
  assert.deepEqual(rows.map(short), ['r0', 'r1', 'r2', 'r3', 'r4'])
  for (const row of rows.slice(0, 4)) assert.deepEqual(base(row), { borderBottom: { width: 1, color: c('border') }, transition: { what: 'colour', ms: 150, ease: 'smooth' } }, row.id)
  const foot = rows[4]
  assert.deepEqual(base(foot), { bg: c('muted-50'), borderTop: { width: 1, color: c('border') }, transition: { what: 'colour', ms: 150, ease: 'smooth' } })
  assert.deepEqual(foot.children!.map((x) => [short(x), x.props?.span, x.style?.base?.weight]), [['r4c0', 3, 500], ['r4c1', undefined, 500]])
  assert.equal(foot.children![1].style?.base?.textAlign, 'end')
  assert.deepEqual([caption.kind, caption.id], ['text', 'tb1.caption'])
  assert.deepEqual(caption.style?.base, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground'), textAlign: 'center', margin: [16, 0, 0, 0] })
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /colspan="3"/)
})

test('both looks validate on emptySite and compile a row of th, then rows of td, in a scrolling wrapper', () => {
  for (const [look, trs, tds] of [['simple', 4, 12], ['full', 5, 14]] as const) {
    const site = siteWith(inserted('tb1', look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.equal(page.html.match(/<table/g)?.length, 1)
    assert.equal(page.html.match(/<tr/g)?.length, trs)
    assert.equal(page.html.match(/<th[ >]/g)?.length, 4)
    assert.equal(page.html.match(/<td[ >]/g)?.length, tds)
    assert.ok(page.html.indexOf('<th') < page.html.indexOf('<td'))
    assert.match(page.html, /overflow-x:auto/)
  }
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
  assert.equal(off.html.match(/<td[ >]/g)?.length, 16)
  root = set(root, 'header', true)
  assert.equal(readSettings(registry, root).header, true)
  const on = compilePage(siteWith(root), 'home', { registry })
  assert.ok(on.ok)
  assert.equal(on.html.match(/<th[ >]/g)?.length, 4)
})

// A switch cannot drive this: a choose on a switch reads a string option key back, and !!'fit' is true.
test('scroll is a select: the default reads scroll, fit takes the scroll and the nowrap off so words wrap, scroll puts both back', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).scroll, 'scroll')
  root = set(root, 'scroll', 'fit')
  assert.equal(readSettings(registry, root).scroll, 'fit')
  assert.notEqual(root.style?.base?.overflow, 'scroll-x')
  assert.equal(find(root, 'tb1.tbl')!.style?.base?.nowrap, undefined)
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  const fit = compilePage(siteWith(root), 'home', { registry })
  assert.ok(fit.ok)
  assert.ok(!/overflow-x:auto/.test(fit.html))
  root = set(root, 'scroll', 'scroll')
  assert.equal(readSettings(registry, root).scroll, 'scroll')
  assert.equal(root.style?.base?.overflow, 'scroll-x')
  assert.equal(find(root, 'tb1.tbl')!.style?.base?.nowrap, true)
  assert.equal(applySetting(registry, root, 'scroll', 'nope').ok, false)
})

test('selected paints one body row muted (data-[state=selected]:bg-muted), reads back, and none clears it', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).selected, 'none')
  root = set(root, 'selected', '2')
  assert.equal(readSettings(registry, root).selected, '2')
  assert.deepEqual([1, 2, 3].map((n) => find(root, `tb1.r${n}`)!.style?.base?.bg), [undefined, c('muted'), undefined])
  assert.equal(find(root, 'tb1.r0')!.style?.base?.bg, undefined)
  assert.deepEqual(find(root, 'tb1.r2')!.style?.base?.borderBottom, { width: 1, color: c('border') }, 'the row keeps its line')
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  root = set(root, 'selected', '3')
  assert.deepEqual([1, 2, 3].map((n) => find(root, `tb1.r${n}`)!.style?.base?.bg), [undefined, undefined, c('muted')])
  root = set(root, 'selected', 'none')
  assert.deepEqual([1, 2, 3].map((n) => find(root, `tb1.r${n}`)!.style?.base?.bg), [undefined, undefined, undefined])
  assert.equal(isAsInserted(registry, root), true)
  assert.equal(applySetting(registry, root, 'selected', '4').ok, false)
})

test('a fresh insert is as inserted, and so are the settings', () => {
  let root = inserted()
  assert.equal(isAsInserted(registry, root), true)
  for (const [k, v] of [['header', false], ['scroll', 'fit'], ['selected', '2']] as const) {
    root = set(root, k, v)
    assert.equal(isAsInserted(registry, root), true, k)
  }
})

// No setting writes a cell, so an edit to a cell's words (what setText does) is a change the owner made: core says the block is no longer as inserted.
test('editing a cell\'s words is no longer as inserted', () => {
  const root = inserted()
  const cell = find(root, 'tb1.r1c0t')!
  assert.deepEqual(cell.props?.runs, [{ text: 'INV001' }])
  cell.props = { ...cell.props, runs: [{ text: 'Edited' }] }
  assert.equal(isAsInserted(registry, root), false)
})

test('the looks name no colour but palette ones, and no hex', () => {
  for (const look of ['simple', 'full']) {
    for (const n of nodes(inserted('tb1', look))) {
      for (const layer of [n.style?.base, n.style?.hover]) for (const col of [layer?.color, layer?.bg]) if (col !== undefined) assert.match(JSON.stringify(col), /^\{"style":"shadcn-[a-z0-9-]+"(,"alpha":[0-9.]+)?\}$/, `${n.id}`)
    }
    assert.ok(!JSON.stringify(inserted('tb1', look)).includes('#'))
  }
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
  const [rows, cols] = [4, 4]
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
  const row = made.surface.apply([{ op: 'add', tree: home, parent: 'tb1.tbl', index: 4, node: { id: 'nr3', kind: 'table-row', children: [0, 1, 2, 3].map(cell) } }] as never[])
  assert.ok(row.ok, JSON.stringify(!row.ok && row.problems))
})

test('the surface limit the guide states holds: 17 rows of 4 cells insert (2 + 17 x 9 = 155), an 18th is refused', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok)
  assert.ok(made.surface.apply([op]).ok)
  const row = (r: number) => ({ op: 'add', tree: home, parent: 'tb1.tbl', index: r, node: { id: `nr${r}`, kind: 'table-row', children: [0, 1, 2, 3].map((c) => ({ id: `nr${r}c${c}`, kind: 'table-cell', children: [{ id: `nr${r}c${c}t`, kind: 'text', props: { runs: [{ text: 'x' }] } }] })) } })
  for (let r = 4; r < 17; r++) {
    const ok = made.surface.apply([row(r)] as never[])
    assert.ok(ok.ok, `row ${r + 1}: ${JSON.stringify(!ok.ok && ok.problems)}`)
  }
  const over = made.surface.apply([row(17)] as never[])
  assert.ok(!over.ok, 'the 18th row is over the ceiling')
  assert.equal(over.problems[0].code, 'RESOURCE_LIMIT_EXCEEDED')
  assert.equal(over.problems[0].path, 'elements')
  assert.match(over.problems[0].message, /elements is 168, the profile's ceiling is 160/)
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
    assert.ok(/rows x cols/.test(g) && /2 \+ rows x \(1 \+ 2 x cols\) is at most 156/.test(g), 'limit')
  assert.ok(/in a surface \(160 elements, shared with other nodes\)/.test(g), 'the 156 is the surface ceiling')
  assert.ok(/N counts from 0; r0 is the header row/.test(g), 'zero-based ids')
  assert.ok(/header/.test(g) && /scroll/.test(g) && /selected/.test(g), 'settings')
})

test('cell ids count from 0: r0c0t is the header cell, r3c3t the last one, and there is no r4 or c4', () => {
  const root = inserted()
  const words = (id: string) => (find(root, `tb1.${id}`)?.props?.runs as { text: string }[] | undefined)?.[0].text
  assert.equal(words('r0c0t'), 'Invoice')
  assert.equal(words('r3c3t'), '$350.00')
  assert.equal(find(root, 'tb1.r4c0t'), undefined)
  assert.equal(find(root, 'tb1.r0c4t'), undefined)
  assert.equal(find(root, 'tb1.r1')!.children![0].kind, 'table-cell')
})

test('header off changes only the tags: the first row keeps its 40 px height, weight 500 and line', () => {
  const root = set(inserted(), 'header', false)
  const head = find(root, 'tb1.r0')!
  assert.deepEqual(head.style?.base, { borderBottom: { width: 1, color: c('border') }, transition: { what: 'colour', ms: 150, ease: 'smooth' } })
  assert.equal(head.children![0].style?.base?.weight, 500)
  assert.deepEqual(head.children![0].style?.base?.height, px(40))
})

// shadcn's rows say `transition-colors` (150 ms), so the hover fill fades: core beta10 takes `transition` on a table-row (task 1.1). The header, the body rows and the footer row all carry it.
test('every row carries transition-colors, 150 ms', () => {
  for (const row of inserted('tb1', 'full').children![0].children!) assert.deepEqual(row.style?.base?.transition, { what: 'colour', ms: 150, ease: 'smooth' }, row.id)
})

test('table footer row hovers like a body row (hover:bg-muted/50)', () => {
  const rows = inserted('tb1', 'full').children![0].children!
  const [body, footer] = [rows[1], rows[4]]
  assert.deepEqual(footer.style?.hover, body.style?.hover)
  assert.deepEqual(footer.style?.hover, { bg: c('muted-50') })
})
