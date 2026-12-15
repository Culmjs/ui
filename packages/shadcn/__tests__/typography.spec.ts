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

const LOOKS = ['h1', 'h2', 'h3', 'h4', 'p', 'blockquote', 'list', 'code', 'p-with-code', 'lead', 'large', 'small', 'muted', 'table']
const inserted = (look: string, id = 'ty1'): Node => {
  const r = insertBlock(registry, 'shadcn.typography', look, id)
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
const text = (look: string) => find(inserted(look), 'ty1.text')
const px = (n: number) => ({ n, unit: 'px' })

test('the block has the thirteen parts and the paragraph with inline code, each a box (16 px over 24, the paragraph with code over 28) around its element', () => {
  assert.deepEqual(registry.block('shadcn.typography')!.looks.map((l) => l.id), LOOKS)
  for (const look of LOOKS) {
    const root = inserted(look)
    assert.deepEqual([root.kind, root.style!.base], ['box', { size: 16, lineHeight: look === 'p-with-code' ? 1.75 : 1.5 }], look)
  }
})

test('the headings are shadcn\'s sizes, weights and tracking: h1 36/40 extrabold centred and balanced, h2 30/36 with a 1 px rule and 8 px under, h3 24/32, h4 20/28', () => {
  assert.deepEqual([text('h1').props!.level, text('h1').style!.base], ['h1', { size: 36, lineHeight: 40 / 36, weight: 800, letterSpacing: -0.025, textAlign: 'center', balance: true }])
  assert.deepEqual([text('h2').props!.level, text('h2').style!.base], ['h2', { size: 30, lineHeight: 36 / 30, weight: 600, letterSpacing: -0.025, borderBottom: { width: 1, color: c('border') }, padding: [0, 0, 8, 0] }])
  assert.deepEqual(text('h3').style!.base, { size: 24, lineHeight: 32 / 24, weight: 600, letterSpacing: -0.025 })
  assert.deepEqual(text('h4').style!.base, { size: 20, lineHeight: 28 / 20, weight: 600, letterSpacing: -0.025 })
})

test('the text parts: p 16 over 28, lead 20 over 28 muted, large 18 semibold, small 14 medium on a span, muted 14 over 20, blockquote italic with a 2 px left rule and 24 px padding and margin above', () => {
  assert.deepEqual(text('p').style!.base, { size: 16, lineHeight: 28 / 16 })
  assert.deepEqual(text('lead').style!.base, { size: 20, lineHeight: 28 / 20, color: c('muted-foreground') })
  assert.deepEqual(text('large').style!.base, { size: 18, lineHeight: 28 / 18, weight: 600 })
  assert.deepEqual([text('small').props!.level, text('small').style!.base], ['span', { size: 14, lineHeight: 1, weight: 500 }])
  assert.deepEqual(text('muted').style!.base, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') })
  assert.deepEqual([text('blockquote').props!.level, text('blockquote').style!.base], ['p', { size: 16, lineHeight: 1.5, margin: [24, 0, 0, 0], borderLeft: { width: 2, color: c('border') }, padding: [0, 0, 0, 24], italic: true }])
})

// the guide says core has no blockquote or small element
test('core has no blockquote or small text level: the blockquote look compiles to a paragraph and small to a span', () => {
  const html = (look: string) => {
    const page = compilePage(siteWith(inserted(look)), 'home', { registry })
    assert.ok(page.ok)
    return page.html.slice(page.html.indexOf('<main'))
  }
  assert.ok(!/<blockquote|<small/.test(html('blockquote') + html('small')))
  assert.match(html('blockquote'), /<p class="[^"]*">&quot;After all|<p class="[^"]*">"After all/)
  assert.match(html('small'), /<span class="[^"]*">Email address<\/span>/)
})

test('inline code is a mono, semibold, 14 px span with a muted fill, 4 px corners and 4.8 and 3.2 px of padding; in a paragraph it is three inline spans in a 28 px line, the middle one the same element', () => {
  const CODE = { size: 14, lineHeight: 20 / 14, font: 'sys:mono', weight: 600, bg: c('muted'), radius: 4, padding: [3.2, 4.8, 3.2, 4.8] }
  assert.deepEqual([text('code').props!.level, text('code').style!.base], ['span', CODE])
  const root = inserted('p-with-code')
  assert.deepEqual(root.style!.base, { size: 16, lineHeight: 28 / 16 })
  const spans = root.children!
  assert.deepEqual(spans.map((n) => [n.id, n.props!.level]), [['ty1.before', 'span'], ['ty1.code', 'span'], ['ty1.after', 'span']])
  assert.deepEqual(spans.map((n) => (n.props!.runs as { text: string }[])[0].text), ['Install ', '@radix-ui/react-alert-dialog', ' to use it.'])
  assert.deepEqual(spans[1].style!.base, CODE)
  // no `text` node: the setting leaves it alone and the three spans are edited on their own nodes
  assert.deepEqual(set(inserted('p-with-code'), 'text', 'Hello'), inserted('p-with-code'))
})

test('the list is three items 24 px in, 24 px above and below, 8 px apart, each with a 5 px disc box 17 px left of its text; core\'s marker glyph is not used', () => {
  const root = inserted('list')
  const list = find(root, 'ty1.list')
  assert.equal(list.kind, 'list')
  assert.equal(list.props, undefined)
  assert.deepEqual(list.style!.base, { margin: [24, 0, 24, 24], padding: 0, size: 16, lineHeight: 1.5 })
  const items = list.children!
  assert.equal(items.length, 3)
  // the first item's 8 px collapses into the list's margin in shadcn's block flow; core's list is a flex column and does not collapse
  assert.deepEqual(items.map((i) => (i.style!.base as { margin: number[] }).margin[0]), [0, 8, 8])
  const dot = items[0].children![0]
  assert.deepEqual(dot.style!.base, { position: 'absolute', inset: { left: px(-17), top: px(9.5) }, width: px(5), height: px(5), radius: 999, bg: c('foreground') })
})

test('the table is a four-row grid with a 1 px border on every cell, a bold header, a muted second body row and 16 and 8 px of cell padding, in a wrapper with 24 px above and below', () => {
  const root = inserted('table')
  const wrap = find(root, 'ty1.scroll')
  assert.deepEqual(wrap.style!.base, { margin: [24, 0, 24, 0], width: 'fill', overflow: 'scroll-y' })
  const tbl = find(root, 'ty1.tbl')
  assert.equal(tbl.props!.header, true)
  assert.equal(tbl.children!.length, 4)
  assert.deepEqual(tbl.children!.map((r) => (r.style!.base as { bg?: unknown }).bg), [undefined, undefined, c('muted'), undefined])
  for (const [r, row] of tbl.children!.entries()) {
    assert.deepEqual((row.style!.base as { borderTop?: unknown }).borderTop, { width: 1, color: c('border') })
    for (const cell of row.children!) assert.deepEqual(cell.style!.base, { padding: [8, 16, 8, 16], border: { width: 1, color: c('border') }, textAlign: 'start', ...(r === 0 && { weight: 700 }) })
  }
})

test('text writes the words of a single-text look and leaves a list and a table as they are; it reads back', () => {
  const p = set(inserted('p'), 'text', 'Hello')
  assert.deepEqual(find(p, 'ty1.text').props!.runs, [{ text: 'Hello' }])
  assert.equal(readSettings(registry, p).text, 'Hello')
  for (const look of ['list', 'table']) assert.deepEqual(set(inserted(look), 'text', 'Hello'), inserted(look), look)
})

// the guide says: spaced is a paragraph after another, 24 px above it
test('spaced yes puts 24 px above the box (shadcn\'s `[&:not(:first-child)]:mt-6`), no takes it off; it reads back and the default is as inserted', () => {
  let root = inserted('p')
  assert.equal(root.style!.base!.margin, undefined)
  assert.equal(readSettings(registry, root).spaced, 'no')
  root = set(root, 'spaced', 'yes')
  assert.deepEqual(root.style!.base!.margin, [24, 0, 0, 0])
  assert.equal(readSettings(registry, root).spaced, 'yes')
  root = set(root, 'spaced', 'no')
  assert.equal(root.style!.base!.margin, undefined)
  assert.equal(isAsInserted(registry, root), true)
  assert.equal(applySetting(registry, root, 'spaced', 'nope').ok, false)
})

test('every look validates, compiles and holds only palette colours', () => {
  for (const look of LOOKS) {
    const root = inserted(look)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    const page = compilePage(siteWith(root), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.ok(!JSON.stringify(root).includes('#'), look)
  }
})

const profile = { kinds: ['column', 'box', 'text', 'list', 'table', 'table-row', 'table-cell'], blocks: ['shadcn.typography'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string, id: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.typography', look, id }) as never

test('a surface inserts every look; without the list kind the list look is refused with surface.kind, without the block with surface.block', () => {
  for (const [i, look] of LOOKS.entries()) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    const a = r.surface.apply([op(look, `x${i}`)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column', 'box', 'text'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op('list', 'x1')])
  assert.ok(!n.ok && n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('p', 'x1')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guide names the looks, the settings, the missing elements and the surface tier, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.typography')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of ['h1', 'h4', 'blockquote', 'list', 'code', 'lead', 'large', 'small', 'muted', 'table', 'p-with-code', 'text', 'spaced', 'blockquote or small element']) assert.ok(g.includes(w), w)
})
