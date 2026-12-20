import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell, type State } from '@culmjs/ui-base'
import { PIN_SLACK } from './exact-style.ts'

// The exact specs of lane n1's blocks (toggle, toggle-group, tabs) in every style: the kit's page in the style against the style's reference page, 1280/834/390, light and dark, MAX_OVER 10 (STYLES.md, step 8).
// New York's reference pages are in reference/shadcn/ (written by hand from new-york-v4), Nova's and Rhea's in reference/shadcn-<style>/ (written by gate/build-style-reference.ts).
const dirOf = (style: StyleName) => (style === 'new-york' ? 'shadcn' : `shadcn-${style}`)
const REF = (style: StyleName) => new URL(`../../base/gate/reference/${dirOf(style)}/`, import.meta.url)
export const refPage = (style: StyleName, name: string) => buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8'))

/** A pinned cell: the pixels over measured when the gap was recorded. A cell fails above `max(MAX_OVER, pin + PIN_SLACK)`. */
export type GapOf = (cell: string, c: Cell) => number | undefined
export const fails = (cells: Cell[], pin: (c: Cell) => number | undefined = () => undefined, label = '') =>
  cells.flatMap((c) => {
    const pinned = pin(c)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })
/** A pin table by cell name, then state, then scheme. */
export type PinTable = Record<string, Partial<Record<State, { light: number; dark: number }>>>
export const pinsOf = (table: PinTable): GapOf => (name, c) => table[name]?.[c.state]?.[c.scheme]

/** The Culm page of a component's cells in the column the reference pages use: padding 24, gap 16, aligned to the start. */
export function columnPage(style: StyleName, nodes: (registry: ReturnType<typeof createRegistry>) => Node[]): { html: string; registry: ReturnType<typeof createRegistry> } {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = nodes(registry)
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return { html: compiled.html, registry }
}

/** A block inserted with settings applied in order. */
export function made(registry: ReturnType<typeof createRegistry>, block: string, look: string, id: string, settings: [string, string | boolean][] = []): Node {
  const r = insertBlock(registry, block, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root as Node
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root as Node
  }
  return root
}

const nth = (n: number) => `main > div > :nth-child(${n})`
const STATES: State[] = ['rest', 'hover', 'focus-visible']

// ---------- toggle ----------
type ToggleCell = { name: string; settings: [string, string | boolean][]; states: State[] }
const ICONED = (icon: string, label: string): [string, string | boolean][] => [['icon', icon], ['label', label]]
const TEXT = (label: string): [string, string | boolean][] => [['icon', 'none'], ['label', label]]
/** toggle.html: 1 default with an icon, off; 2 the same, on; 3 outline with an icon, off; 4 the same, on; 5 outline sm; 6 outline default; 7 outline lg; 8 outline icon only; 9 default disabled; 10 outline disabled; 11 outline sm, pressed, a bookmark that fills when pressed (New York's docs fill it blue-500, Nova's and Rhea's accent-foreground). */
export const TOGGLE_CELLS: ToggleCell[] = [
  { name: 'default off', settings: ICONED('italic', 'Italic'), states: STATES },
  { name: 'default on', settings: [...ICONED('italic', 'Italic'), ['pressed', true]], states: STATES },
  { name: 'outline off', settings: [['variant', 'outline'], ...ICONED('bold', 'Bold')], states: STATES },
  { name: 'outline on', settings: [['variant', 'outline'], ...ICONED('bold', 'Bold'), ['pressed', true]], states: STATES },
  { name: 'outline sm', settings: [['variant', 'outline'], ['size', 'sm'], ...TEXT('Small')], states: ['rest'] },
  { name: 'outline default', settings: [['variant', 'outline'], ...TEXT('Default')], states: ['rest'] },
  { name: 'outline lg', settings: [['variant', 'outline'], ['size', 'lg'], ...TEXT('Large')], states: ['rest'] },
  { name: 'outline icon only', settings: [['variant', 'outline'], ['size', 'icon'], ['icon', 'underline'], ['label', '']], states: STATES },
  { name: 'default disabled', settings: [...TEXT('Disabled'), ['disabled', true]], states: ['rest'] },
  { name: 'outline disabled', settings: [['variant', 'outline'], ...TEXT('Disabled'), ['disabled', true]], states: ['rest'] },
  { name: 'outline sm filled bookmark on', settings: [['variant', 'outline'], ['size', 'sm'], ...ICONED('bookmark', 'Bookmark'), ['pressed', true], ['fill', true]], states: STATES },
]

export function toggleSuite(style: StyleName, opts: { gap?: GapOf; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'toggle')
    page = columnPage(style, (registry) => TOGGLE_CELLS.map((c, i) => made(registry, 'shadcn.toggle', 'default', `t${i + 1}`, c.settings))).html
  })
  for (const [i, c] of TOGGLE_CELLS.entries())
    test(`${style} shadcn.toggle ${c.name}: ${c.states.join(', ')} match shadcn`, { timeout: 240_000 }, async () => {
        const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: c.states })
        assert.equal(cells.length, 6 * c.states.length)
        assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} toggle ${c.name}`), [])
      })
}

// ---------- toggle-group ----------
/** toggle-group.html: 1 outline, spacing 0; 2 default; 3 default sm; 4 default lg; 5 outline sm, spacing 2; 6 default, disabled; 7 outline sm with the words Top, Bottom, Left; 8 the same with an icon before each word; 9 outline sm vertical (Nova and Rhea: New York's toggle-group has no orientation). */
export const GROUP_CELLS: { name: string; look: string; settings: [string, string | boolean][]; states: State[]; baseOnly?: boolean }[] = [
  { name: 'outline joined', look: 'multiple', settings: [['variant', 'outline']], states: STATES },
  { name: 'default joined', look: 'multiple', settings: [], states: STATES },
  { name: 'default sm', look: 'multiple', settings: [['size', 'sm']], states: ['rest'] },
  { name: 'default lg', look: 'multiple', settings: [['size', 'lg']], states: ['rest'] },
  { name: 'outline sm spaced', look: 'spaced', settings: [['variant', 'outline'], ['size', 'sm']], states: STATES },
  { name: 'default disabled', look: 'disabled', settings: [], states: ['rest'] },
  { name: 'outline sm words', look: 'multiple', settings: [['variant', 'outline'], ['size', 'sm'], ['icons', 'hide'], ['label1', 'Top'], ['label2', 'Bottom'], ['label3', 'Left']], states: ['rest'] },
  { name: 'outline sm icons and words', look: 'multiple', settings: [['variant', 'outline'], ['size', 'sm'], ['icons', 'both'], ['label1', 'Top'], ['label2', 'Bottom'], ['label3', 'Left']], states: ['rest'] },
  { name: 'outline sm vertical', look: 'vertical', settings: [['variant', 'outline'], ['size', 'sm']], states: STATES, baseOnly: true },
]
export function toggleGroupSuite(style: StyleName, opts: { gap?: GapOf; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'toggle-group')
    page = columnPage(style, (registry) => GROUP_CELLS.map((c, i) => made(registry, 'shadcn.toggle-group', c.look, `g${i + 1}`, c.settings))).html
  })
  for (const [i, c] of GROUP_CELLS.entries())
    if (!(c.baseOnly && style === 'new-york'))
    test(`${style} shadcn.toggle-group ${c.name}: ${c.states.join(', ')} match shadcn`, { timeout: 240_000 }, async () => {
        const cells = await gate({ reference, culm: page, selector: nth(i + 1), focus: `${nth(i + 1)} > :nth-child(1)`, states: c.states })
        assert.equal(cells.length, 6 * c.states.length)
        assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} toggle-group ${c.name}`), [])
      })
}

// ---------- tabs ----------
/** tabs.html: 1 default list; 2 line; 3 vertical; 4 vertical line; 5 default with icons in the first two tabs; 6 default, Home and a disabled tab, with the first panel. */
export const TABS_CELLS: { name: string; look: string; states: State[] }[] = [
  { name: 'default', look: 'default', states: STATES },
  { name: 'line', look: 'line', states: STATES },
  { name: 'vertical', look: 'vertical', states: ['rest'] },
  { name: 'vertical line', look: 'vertical-line', states: ['rest'] },
  { name: 'icons', look: 'icons', states: ['rest'] },
  { name: 'disabled', look: 'disabled', states: ['rest'] },
]
export function tabsSuite(style: StyleName, opts: { gap?: GapOf; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  let reference: string
  let page: string
  before(async () => {
    reference = await refPage(style, 'tabs')
    page = columnPage(style, (registry) => TABS_CELLS.map((c, i) => made(registry, 'shadcn.tabs', c.look, `b${i + 1}`))).html
  })
  for (const [i, c] of TABS_CELLS.entries())
    test(`${style} shadcn.tabs ${c.name}: ${c.states.join(', ')} match shadcn`, { timeout: 240_000 }, async () => {
        const cells = await gate({ reference, culm: page, selector: nth(i + 1), focus: `${nth(i + 1)} [role=tab]`, states: c.states })
        assert.equal(cells.length, 6 * c.states.length)
        assert.deepEqual(fails(cells, (x) => gap(c.name, x), `${style} tabs ${c.name}`), [])
      })
}
