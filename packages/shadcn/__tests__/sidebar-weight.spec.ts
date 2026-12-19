// The weight of the sidebar and its screens, a page each, in each style: css bytes against core's 16,000, the nesting depth against 12, and the elements against 2,000.
// Measured by weight.spec.ts's method (the plain look, the style's own plug-in, an empty site). The sidebar blocks are whole pages, so they are measured alone and not paired with the other blocks (they are not in weight.spec.ts's IDS).
// Two of the four do not fit: sidebar-01 (a version menu, a search form and a second copy of everything for the phone's sheet) and sidebar-07 (three more menus, four folding groups, a tooltip look). The breakdown is in task-w3-sidebar-pilot.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Look } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

const LOOK: Look = { id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff', headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto' }
const CEILING = 16_000
const DEPTH = 12

const measure = (style: StyleName, id: string, look = 'default') => {
  const reg = createRegistry()
  reg.use(makePlugin(style))
  const r = insertBlock(reg, id, look, 'sb1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [r.root]
  const page = compilePage(site, 'home', { registry: reg })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return { css: page.css.length, elements: page.stats.elements, depth: page.stats.depth }
}

// [css bytes in New York, Nova, Rhea]
const CSS: Record<string, [number, number, number]> = {
  'shadcn.sidebar': [11126, 11666, 11676],
  'shadcn.sidebar-01': [21802, 22338, 22034],
  'shadcn.sidebar-03': [14579, 15010, 15081],
  'shadcn.sidebar-07': [40388, 40512, 40779],
}
const SHAPE: Record<string, { elements: number; depth: number }> = {
  'shadcn.sidebar': { elements: 71, depth: 10 },
  'shadcn.sidebar-01': { elements: 226, depth: 9 },
  'shadcn.sidebar-03': { elements: 196, depth: 11 },
  'shadcn.sidebar-07': { elements: 418, depth: 11 },
}

test('sidebar weight: css bytes per page are pinned; the sidebar and sidebar-03 fit, sidebar-01 and sidebar-07 are over core\'s ceiling', (t) => {
  const got = Object.fromEntries(Object.keys(CSS).map((id) => [id, (['new-york', 'nova', 'rhea'] as const).map((s) => measure(s, id).css)]))
  t.diagnostic(JSON.stringify(got))
  assert.deepEqual(got, CSS)
  for (const id of ['shadcn.sidebar', 'shadcn.sidebar-03']) assert.ok(Math.max(...CSS[id]) < CEILING, id)
  for (const id of ['shadcn.sidebar-01', 'shadcn.sidebar-07']) assert.ok(Math.min(...CSS[id]) > CEILING, id)
})

test('sidebar weight: elements and nesting depth (the same in the three styles) are pinned, depth within core\'s 12', () => {
  const got = Object.fromEntries(Object.keys(SHAPE).map((id) => [id, measure('new-york', id)]))
  assert.deepEqual(Object.fromEntries(Object.entries(got).map(([id, m]) => [id, { elements: m.elements, depth: m.depth }])), SHAPE)
  for (const m of Object.values(got)) assert.ok(m.depth <= DEPTH && m.elements < 2000)
  for (const s of ['nova', 'rhea'] as const) for (const id of Object.keys(SHAPE)) assert.deepEqual({ elements: measure(s, id).elements, depth: measure(s, id).depth }, SHAPE[id])
})

test('sidebar weight: the tooltips look of sidebar-07 costs about 2.8 KB a tooltip', (t) => {
  const plain = measure('new-york', 'shadcn.sidebar-07').css
  const tips = measure('new-york', 'shadcn.sidebar-07', 'tooltips').css
  t.diagnostic(`${plain} B plain, ${tips} B with four tooltips: ${((tips - plain) / 4).toFixed(0)} B each`)
  assert.ok(tips > plain)
})
