// The weight of the sidebar and its screens, a page each, in each style: css bytes against core's 16,000, the nesting depth against 12, and the elements against 2,000.
// Measured by weight.spec.ts's method (the plain look, the style's own plug-in, an empty site). The sidebar blocks are whole pages, so they are measured alone and not paired with the other blocks (they are not in weight.spec.ts's IDS).
// Most screens do not fit 16,000 B (a second copy of everything for the phone's sheet, menus, many rows). The breakdown of the first four is in task-w3-sidebar-pilot.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Look } from '@culmjs/core'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openProject } from '@culmjs/tools'
import { makePlugin } from '../src/index.ts'
import { CSS_LIMITS } from '../src/blocks/sidebar-screens.ts'
import type { StyleName } from '../src/styles/index.ts'
import { CULM } from './fixture.ts'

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

// the home page of a new site (`culm init`) with the block added: what `limits.css` has to hold before the author writes anything
const newSite = await (async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sidebar-fit-'))
  try {
    execFileSync('node', [CULM, 'init', join(dir, 's')], { stdio: 'pipe' })
    return (await openProject(join(dir, 's'))).loaded.doc!
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})()
const onNewSite = (style: StyleName, id: string, look = 'default') => {
  const reg = createRegistry()
  reg.use(makePlugin(style))
  const r = insertBlock(reg, id, look, 'sb1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const site = structuredClone(newSite)
  const home = site.pages.find((p) => p.id === 'home')!
  home.root.children = [...(home.root.children ?? []), r.root]
  const page = compilePage(site, 'home', { registry: reg })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.css.length
}

// [css bytes in New York, Nova, Rhea]
const CSS: Record<string, [number, number, number]> = {
  'shadcn.sidebar-09': [28455, 28729, 28605],
  'shadcn.sidebar-16': [29660, 31077, 31071],
  'shadcn.sidebar-13': [10413, 10908, 11575],
  'shadcn.sidebar-10': [34601, 37777, 37828],
  'shadcn.sidebar-11': [25099, 24993, 25501],
  'shadcn.sidebar-14': [14165, 14376, 14466],
  'shadcn.sidebar-04': [15225, 15435, 15521],
  'shadcn.sidebar-08': [28642, 30023, 30351],
  'shadcn.sidebar-06': [24746, 24709, 24725],
  'shadcn.sidebar-05': [19841, 19906, 19687],
  'shadcn.sidebar': [11013, 11333, 11353],
  'shadcn.sidebar-01': [20703, 20623, 20359],
  'shadcn.sidebar-02': [21983, 21967, 21701],
  'shadcn.sidebar-03': [15163, 15375, 15461],
  'shadcn.sidebar-07': [32003, 32173, 32902],
}
const SHAPE: Record<string, { elements: number; depth: number }> = {
  'shadcn.sidebar-09': { elements: 300, depth: 11 },
  'shadcn.sidebar-16': { elements: 663, depth: 11 },
  'shadcn.sidebar-13': { elements: 87, depth: 10 },
  'shadcn.sidebar-10': { elements: 1450, depth: 11 },
  'shadcn.sidebar-11': { elements: 598, depth: 9 },
  'shadcn.sidebar-14': { elements: 441, depth: 11 },
  'shadcn.sidebar-04': { elements: 463, depth: 11 },
  'shadcn.sidebar-08': { elements: 656, depth: 11 },
  'shadcn.sidebar-06': { elements: 242, depth: 11 },
  'shadcn.sidebar-05': { elements: 526, depth: 11 },
  'shadcn.sidebar': { elements: 113, depth: 9 },
  'shadcn.sidebar-01': { elements: 436, depth: 9 },
  'shadcn.sidebar-02': { elements: 493, depth: 9 },
  'shadcn.sidebar-03': { elements: 464, depth: 11 },
  'shadcn.sidebar-07': { elements: 676, depth: 11 },
}

test('sidebar weight: css bytes per page are pinned (a bare page; what needs a higher limit on a new site is below)', (t) => {
  const got = Object.fromEntries(Object.keys(CSS).map((id) => [id, (['new-york', 'nova', 'rhea'] as const).map((s) => measure(s, id).css)]))
  t.diagnostic(JSON.stringify(got))
  assert.deepEqual(got, CSS)
})

test('sidebar weight: elements and nesting depth are pinned, depth within core\'s 12', () => {
  const got = Object.fromEntries(Object.keys(SHAPE).map((id) => [id, measure('new-york', id)]))
  assert.deepEqual(Object.fromEntries(Object.entries(got).map(([id, m]) => [id, { elements: m.elements, depth: m.depth }])), SHAPE)
  for (const m of Object.values(got)) assert.ok(m.depth <= DEPTH && m.elements < 2000)
  // nova and rhea draw Base's avatar circle: one more mark in each of the four avatars of sidebar-07 (two in the page, two in the phone sheet); rhea's sidebar-07 also boxes its four closed lg buttons' shapes to clip them
  for (const s of ['nova', 'rhea'] as const) for (const id of Object.keys(SHAPE)) assert.deepEqual({ elements: measure(s, id).elements, depth: measure(s, id).depth }, { ...SHAPE[id], elements: SHAPE[id].elements + (id === 'shadcn.sidebar-07' || id === 'shadcn.sidebar-08' || id === 'shadcn.sidebar-16' || id === 'shadcn.sidebar-09' ? 4 : 0) + (s === 'rhea' && id === 'shadcn.sidebar-07' ? 4 : 0) })
})

test('sidebar weight: the tooltips look of sidebar-07 costs about 2.8 KB a tooltip', (t) => {
  const plain = measure('new-york', 'shadcn.sidebar-07').css
  const tips = measure('new-york', 'shadcn.sidebar-07', 'tooltips').css
  t.diagnostic(`${plain} B plain, ${tips} B with four tooltips: ${((tips - plain) / 4).toFixed(0)} B each`)
  assert.ok(tips > plain)
})

// the css ceiling a screen over it tells its author (guide, README row, status): `limits.css` = the largest of the three styles on a new site plus 4,000 (room for the author's own page), rounded up to 1,000; the guide's number is CSS_LIMITS. A screen that is under core's ceiling on a new site names none.
test('sidebar weight: the limits.css each screen names is its page on a new site plus 4,000 rounded up, and exactly the screens over 16,000 there name one', (t) => {
  const worst = (id: string, look: string) => Math.max(...(['new-york', 'nova', 'rhea'] as const).map((s) => onNewSite(s, id, look)))
  const limit = (n: number) => Math.ceil((n + 4000) / 1000) * 1000
  const got = Object.fromEntries(Object.keys(CSS).filter((id) => worst(id, 'default') > CEILING).map((id) => [id, { limit: limit(worst(id, 'default')), ...(id === 'shadcn.sidebar-07' ? { tooltips: limit(worst(id, 'tooltips')) } : {}) }]))
  t.diagnostic(JSON.stringify(Object.fromEntries(Object.keys(CSS).map((id) => [id, worst(id, 'default')]))))
  t.diagnostic(JSON.stringify(got))
  assert.deepEqual(CSS_LIMITS, got)
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const source = readFileSync(new URL('../../base/gate/reference/SOURCE.md', import.meta.url), 'utf8')
  const todo = readFileSync(new URL('../__browser__/exact-sidebar.ts', import.meta.url), 'utf8')
  for (const [id, l] of Object.entries(CSS_LIMITS)) {
    const row = readme.split('\n').find((r) => r.startsWith(`| \`${id}\``))!
    assert.ok(row.includes(`set limits.css to ${l.limit} in culm.json`), `${id}: the README row names ${l.limit}`)
    if ('tooltips' in l) assert.ok(row.includes(`(${l.tooltips} with tooltips)`), `${id}: the README row names ${l.tooltips} with tooltips`)
    assert.ok(source.includes(`${id}: set limits.css to ${l.limit} in culm.json`), `${id}: SOURCE.md names ${l.limit}`)
    assert.ok(todo.includes(`${id}: set limits.css to ${l.limit} in culm.json`), `${id}: the todo names ${l.limit}`)
  }
})

// one wrapper an author puts round a screen fits core's 12 levels; two do not (the guides say so)
test('sidebar weight: one wrapper round sidebar-03 and sidebar-07 compiles, two are refused for depth', () => {
  for (const id of ['shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-07', 'shadcn.sidebar-14', 'shadcn.sidebar-16', 'shadcn.sidebar-09']) {
    assert.ok(measure('new-york', id, 'default', 1).depth <= DEPTH, `${id} with one wrapper`)
    assert.match(measure('new-york', id, 'default', 2).refused, /nested more than 12 deep/, `${id} with two`)
  }
})

// sidebar-13 is 10 deep: two wrappers fit
test('sidebar weight: sidebar-13 takes two wrappers', () => {
  assert.ok(measure('new-york', 'shadcn.sidebar-13', 'default', 2).depth <= DEPTH)
})
