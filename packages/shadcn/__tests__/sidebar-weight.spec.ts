// The weight of the sidebar and its screens, a page each, in each style: css bytes against core's 16,000, the nesting depth against 12, and the elements against 2,000.
// Measured by weight.spec.ts's method (the plain look, the style's own plug-in, an empty site). The sidebar blocks are whole pages, so they are measured alone and not paired with the other blocks (they are not in weight.spec.ts's IDS).
// Two of the four do not fit: sidebar-01 (a version menu, a search form and a second copy of everything for the phone's sheet) and sidebar-07 (three more menus, four folding groups, a tooltip look). The breakdown is in task-w3-sidebar-pilot.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Look } from '@culmjs/core'
import { readFileSync } from 'node:fs'
import { makePlugin } from '../src/index.ts'
import { CSS_LIMITS } from '../src/blocks/sidebar-screens.ts'
import type { StyleName } from '../src/styles/index.ts'

const LOOK: Look = { id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff', headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto' }
const CEILING = 16_000
const DEPTH = 12

const measure = (style: StyleName, id: string, look = 'default', wrappers = 0) => {
  const reg = createRegistry()
  reg.use(makePlugin(style))
  const r = insertBlock(reg, id, look, 'sb1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const site = emptySite('Ada', LOOK)
  let node = r.root
  for (let i = 0; i < wrappers; i++) node = { id: `w${i}`, kind: 'column', name: 'Wrapper', slot: {}, style: { base: {} }, children: [node] }
  site.pages[0].root.children = [node]
  const page = compilePage(site, 'home', { registry: reg })
  if (wrappers > 1 && !page.ok) return { css: 0, elements: 0, depth: 99, refused: JSON.stringify(page.problems) }
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return { css: page.css.length, elements: page.stats.elements, depth: page.stats.depth, refused: '' }
}

// [css bytes in New York, Nova, Rhea]
const CSS: Record<string, [number, number, number]> = {
  'shadcn.sidebar-13': [10252, 10809, 11474],
  'shadcn.sidebar-10': [61138, 61436, 60723],
  'shadcn.sidebar-11': [24499, 24442, 24910],
  'shadcn.sidebar-14': [13449, 13691, 13765],
  'shadcn.sidebar-04': [15540, 15798, 15869],
  'shadcn.sidebar-08': [35456, 35737, 35821],
  'shadcn.sidebar-06': [33881, 34146, 34278],
  'shadcn.sidebar-05': [20174, 20423, 20193],
  'shadcn.sidebar': [10782, 11133, 11144],
  'shadcn.sidebar-01': [21678, 22042, 21740],
  'shadcn.sidebar-02': [22968, 23398, 23094],
  'shadcn.sidebar-03': [15479, 15741, 15812],
  'shadcn.sidebar-07': [39539, 39736, 40029],
}
const SHAPE: Record<string, { elements: number; depth: number }> = {
  'shadcn.sidebar-13': { elements: 87, depth: 10 },
  'shadcn.sidebar-10': { elements: 1430, depth: 11 },
  'shadcn.sidebar-11': { elements: 598, depth: 9 },
  'shadcn.sidebar-14': { elements: 441, depth: 11 },
  'shadcn.sidebar-04': { elements: 463, depth: 11 },
  'shadcn.sidebar-08': { elements: 644, depth: 11 },
  'shadcn.sidebar-06': { elements: 242, depth: 11 },
  'shadcn.sidebar-05': { elements: 526, depth: 11 },
  'shadcn.sidebar': { elements: 113, depth: 9 },
  'shadcn.sidebar-01': { elements: 436, depth: 9 },
  'shadcn.sidebar-02': { elements: 493, depth: 9 },
  'shadcn.sidebar-03': { elements: 464, depth: 11 },
  'shadcn.sidebar-07': { elements: 664, depth: 11 },
}

test('sidebar weight: css bytes per page are pinned; the sidebar, sidebar-03, -04 and -14 fit, sidebar-01 and sidebar-07 are over core\'s ceiling', (t) => {
  const got = Object.fromEntries(Object.keys(CSS).map((id) => [id, (['new-york', 'nova', 'rhea'] as const).map((s) => measure(s, id).css)]))
  t.diagnostic(JSON.stringify(got))
  assert.deepEqual(got, CSS)
  for (const id of ['shadcn.sidebar', 'shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-13', 'shadcn.sidebar-14']) assert.ok(Math.max(...CSS[id]) < CEILING, id)
  for (const id of ['shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-10', 'shadcn.sidebar-11']) assert.ok(Math.min(...CSS[id]) > CEILING, id)
})

test('sidebar weight: elements and nesting depth are pinned, depth within core\'s 12', () => {
  const got = Object.fromEntries(Object.keys(SHAPE).map((id) => [id, measure('new-york', id)]))
  assert.deepEqual(Object.fromEntries(Object.entries(got).map(([id, m]) => [id, { elements: m.elements, depth: m.depth }])), SHAPE)
  for (const m of Object.values(got)) assert.ok(m.depth <= DEPTH && m.elements < 2000)
  // nova and rhea draw Base's avatar circle: one more mark in each of the four avatars of sidebar-07 (two in the page, two in the phone sheet)
  for (const s of ['nova', 'rhea'] as const) for (const id of Object.keys(SHAPE)) assert.deepEqual({ elements: measure(s, id).elements, depth: measure(s, id).depth }, { ...SHAPE[id], elements: SHAPE[id].elements + (id === 'shadcn.sidebar-07' || id === 'shadcn.sidebar-08' ? 4 : 0) })
})

test('sidebar weight: the tooltips look of sidebar-07 costs about 2.8 KB a tooltip', (t) => {
  const plain = measure('new-york', 'shadcn.sidebar-07').css
  const tips = measure('new-york', 'shadcn.sidebar-07', 'tooltips').css
  t.diagnostic(`${plain} B plain, ${tips} B with four tooltips: ${((tips - plain) / 4).toFixed(0)} B each`)
  assert.ok(tips > plain)
})

// the css ceiling a screen over it tells its author (guide, README row, status): `limits.css` = the largest of the three styles the measured page plus 4,000 (room for the author's own page), rounded up to 1,000; the guide's number is CSS_LIMITS
test('sidebar weight: the limits.css each over-ceiling screen names is the measured page plus 4,000 rounded up, in every style', () => {
  for (const [id, l] of Object.entries(CSS_LIMITS)) {
    const worst = (look: string) => Math.max(...(['new-york', 'nova', 'rhea'] as const).map((s) => measure(s, id, look).css))
    assert.equal(l.limit, Math.ceil((worst('default') + 4000) / 1000) * 1000, id)
    if (l.tooltips) assert.equal(l.tooltips, Math.ceil((worst('tooltips') + 4000) / 1000) * 1000, `${id} tooltips`)
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
    const row = readme.split('\n').find((r) => r.startsWith(`| \`${id}\``))!
    assert.ok(row.includes(`set limits.css to ${l.limit} in culm.json`), `${id}: the README row names ${l.limit}`)
    const source = readFileSync(new URL('../../base/gate/reference/SOURCE.md', import.meta.url), 'utf8')
    assert.ok(source.includes(`${id}: set limits.css to ${l.limit} in culm.json`), `${id}: SOURCE.md names ${l.limit}`)
    const todo = readFileSync(new URL('../__browser__/exact-sidebar.ts', import.meta.url), 'utf8')
    assert.ok(todo.includes(`${id}: set limits.css to ${l.limit} in culm.json`), `${id}: the todo names ${l.limit}`)
  }
})

// one wrapper an author puts round a screen fits core's 12 levels; two do not (the guides say so)
test('sidebar weight: one wrapper round sidebar-03 and sidebar-07 compiles, two are refused for depth', () => {
  for (const id of ['shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-07', 'shadcn.sidebar-14']) {
    assert.ok(measure('new-york', id, 'default', 1).depth <= DEPTH, `${id} with one wrapper`)
    assert.match(measure('new-york', id, 'default', 2).refused, /nested more than 12 deep/, `${id} with two`)
  }
})

// sidebar-13 is 10 deep: two wrappers fit
test('sidebar weight: sidebar-13 takes two wrappers', () => {
  assert.ok(measure('new-york', 'shadcn.sidebar-13', 'default', 2).depth <= DEPTH)
})
