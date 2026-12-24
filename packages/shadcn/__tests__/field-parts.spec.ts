import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (block: string, look: string, id = 'p1'): Node => {
  const r = insertBlock(registry, block, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const compiles = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page
}

test('shadcn.field-text: seven looks, each text node with the type of its class string (text-sm brings a 20 px line, leading-snug 1.375)', () => {
  const look = (l: string) => inserted('shadcn.field-text', l).style!.base
  assert.deepEqual(look('legend'), { size: 16, weight: 500, lineHeight: 1.5, margin: [0, 0, 12, 0] })
  assert.deepEqual(look('legend-label'), { size: 14, weight: 500, lineHeight: 20 / 14, margin: [0, 0, 12, 0] })
  assert.deepEqual(look('title'), { size: 14, weight: 500, lineHeight: 1.375 })
  assert.deepEqual(look('description'), { size: 14, lineHeight: 1.5, color: c('muted-foreground') })
  assert.deepEqual(look('error'), { size: 14, lineHeight: 20 / 14, color: c('destructive') })
  for (const l of ['legend', 'legend-label', 'title', 'description', 'description-above-control', 'description-after-legend', 'error']) assert.equal(inserted('shadcn.field-text', l).kind, 'text')
})

test('shadcn.field-text: text sets the words on every look and leaves the style alone; the description looks carry its margin by placement', () => {
  const looks = ['legend', 'legend-label', 'title', 'description', 'description-above-control', 'description-after-legend', 'error']
  for (const l of looks) {
    const n = inserted('shadcn.field-text', l)
    const t = set(n, 'text', 'We never share it.')
    assert.deepEqual(t.props?.runs, [{ text: 'We never share it.' }], l)
    assert.deepEqual(t.style, n.style, l)
    assert.equal(readSettings(registry, t).text, 'We never share it.', l)
  }
  assert.equal(inserted('shadcn.field-text', 'description').style!.base!.margin, undefined)
  assert.deepEqual(inserted('shadcn.field-text', 'description-above-control').style!.base!.margin, [-4, 0, 0, 0])
  assert.deepEqual(inserted('shadcn.field-text', 'description-after-legend').style!.base!.margin, [-6, 0, 0, 0])
  // no setting can strip the legend's 12 px
  assert.ok(!registry.blocks().find((b) => b.id === 'shadcn.field-text')!.settings!.some((s) => s.key === 'placement'))
})

test('shadcn.field-separator: a 20 px box that pulls 8 px off each neighbour, a 1 px border line, with content a grid of 1fr, the words and 1fr', () => {
  const line = inserted('shadcn.field-separator', 'line')
  assert.deepEqual([line.style!.base!.height, line.style!.base!.margin], [{ n: 20, unit: 'px' }, [-8, 0, -8, 0]])
  assert.deepEqual(line.children![0].style!.base, { width: 'fill', height: { n: 1, unit: 'px' }, margin: [10, 0, 0, 0], bg: c('border') })
  const withContent = set(inserted('shadcn.field-separator', 'with-content'), 'text', 'Or sign in with')
  assert.equal(withContent.kind, 'grid')
  assert.deepEqual(withContent.children![1].props?.runs, [{ text: 'Or sign in with' }])
  assert.deepEqual(withContent.children![1].style!.base!.padding, [0, 8, 0, 8])
  // a line has no words: the text setting leaves it as it is
  assert.deepEqual(set(line, 'text', 'Or'), line)
})

test('shadcn.field-layout: the gaps and widths of FieldSet (24), FieldGroup (28), FieldContent (6) and Field (12)', () => {
  const gap = (l: string) => inserted('shadcn.field-layout', l).style!.base!.gap
  assert.deepEqual(['set', 'group', 'content', 'vertical', 'horizontal', 'responsive'].map(gap), [24, 28, 6, 12, 12, 28]) // responsive is the FieldGroup that is asked, its Field inside
  assert.equal(inserted('shadcn.field-layout', 'responsive').children![0].style!.base!.gap, 12)
  // the legend of a set carries 12 - 24 below it: the fieldset's legend is no flex item, so the gap does not follow it
  const set_ = inserted('shadcn.field-layout', 'set')
  assert.deepEqual(set_.children![0].style!.base!.margin, [0, 0, -12, 0])
  assert.deepEqual(set_.children![1].style!.base!.margin, [-6, 0, 0, 0])
})

test('shadcn.field-layout: horizontal stays a row on a phone, responsive is a column with full-width children until its FieldGroup is 448 px wide, as shadcn\'s', () => {
  const h = inserted('shadcn.field-layout', 'horizontal')
  const r = inserted('shadcn.field-layout', 'responsive')
  assert.deepEqual([h.style!.base!.align, h.style!.phone], ['start', { direction: 'row' }])
  const field = r.children![0]
  assert.equal((r.style!.base as { queryWidth?: boolean }).queryWidth, true)
  assert.deepEqual([field.style!.base!.direction, field.style!.atWidth], ['column', [{ min: 448, decl: { direction: 'row', align: 'start' } }]])
  assert.equal(h.children![1].style!.phone?.width, undefined)
  const save = field.children![1]
  assert.deepEqual([save.style!.base!.width, save.style!.atWidth], ['fill', [{ min: 448, decl: { width: 'fit' } }]])
  // the button is the exact shadcn.button style
  assert.deepEqual(h.children![1].style!.base, inserted('shadcn.button', 'default').style!.base)
})

test('every shadcn.field-layout look validates and compiles on a site (the errors list is a list of rows)', () => {
  for (const l of ['set', 'group', 'content', 'errors', 'vertical', 'horizontal', 'responsive']) compiles(inserted('shadcn.field-layout', l))
  const page = compiles(inserted('shadcn.field-layout', 'errors'))
  assert.match(page.html, /<ul[^>]*>.*<li[^>]*>.*Name is required\..*<li[^>]*>.*Name is too short\./s)
})

test('tier: surface-safe with the kinds each draws, and refused without them', () => {
  const op = (block: string, look: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block, look, id: 'p1' }) as never
  const profile = (kinds: string[], blocks: string[]) => ({ kinds, blocks, layout: 'desktop' as const, elements: 80, depth: 8 })
  const cases: [string, string, string[]][] = [
    ['shadcn.field-text', 'title', ['column', 'text']],
    ['shadcn.field-separator', 'with-content', ['column', 'box', 'grid', 'text']],
    ['shadcn.field-layout', 'responsive', ['column', 'row', 'text', 'button']],
    ['shadcn.field-layout', 'errors', ['column', 'row', 'list', 'box', 'text']],
  ]
  for (const [block, look, kinds] of cases) {
    const ok = createSurface({ registry, profile: profile(kinds, [block]), look: LOOK })
    assert.ok(ok.ok, `${block} ${look}`)
    const r = ok.surface.apply([op(block, look)])
    assert.ok(r.ok, `${block} ${look}: ${r.ok ? '' : JSON.stringify(r.problems)}`)
    const no = createSurface({ registry, profile: profile(kinds.slice(0, 1), [block]), look: LOOK })
    assert.ok(no.ok)
    const bad = no.surface.apply([op(block, look)])
    assert.ok(!bad.ok && bad.problems.every((p) => p.rule === 'surface.kind'), `${block} ${look}`)
  }
})

test('the guides are at most 500 characters', () => {
  for (const id of ['shadcn.field-text', 'shadcn.field-separator', 'shadcn.field-layout']) assert.ok(registry.blocks().find((b) => b.id === id)!.guide!.length <= 500, id)
})
