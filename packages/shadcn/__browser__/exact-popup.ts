import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

// The exact specs of the toast and sonner blocks against packages/base/gate/reference/shadcn[-<style>]/<block>.html. A toast is a layer in the top layer, one at a time, so each cell of the page is its own gate run:
// the Culm page holds one block with its setting writes and `open` (the toast shows at load), the reference cell is the `data-cell` card. The popover's transition is switched off on the Culm page, so the shot is of the toast at rest, not the slide
// (the slide is measured by popup-motion.spec.ts). The selector names both: `[popover] > *` is the card on the Culm page, `[data-cell="n"]` on the reference page.
const REF = (style: StyleName) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)

export type PopupCell = { name: string; settings: Record<string, string | boolean>; pause?: number }
const fails = (cells: Cell[], pin: (c: Cell) => number | undefined = () => undefined) =>
  cells.flatMap((c) => {
    const p = pin(c)
    const limit = p === undefined ? MAX_OVER : Math.max(MAX_OVER, p + 10)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || p !== undefined)) console.log(`PIN ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${p ?? ''}`)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${p === undefined ? '' : ` (pinned ${p}, limit ${limit})`}`] : []
  })

export function popupSuite(style: StyleName, block: 'toast' | 'sonner', cells: PopupCell[], opts: { pins?: Record<number, Partial<Record<number, number>>>; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let reference: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL(`${block}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8'))
  })

  function culmPage(settings: Record<string, string | boolean>): string {
    const site = emptySite('Ada', look)
    const r = insertBlock(registry, `shadcn.${block}`, 'default', 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of Object.entries({ open: true, ...settings })) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    site.pages[0].root.children = [root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
    return compiled.html.replace('</head>', '<style>[popover]{transition:none!important}</style></head>')
  }

  for (const [i, c] of cells.entries())
    test(`${style} shadcn.${block} ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      // the reference page holds every cell: its scrollbar would narrow the toast at 390 px (the toast is fixed to the viewport), so a page shows only the cell under test
      const only = `<style>main > div > :not(:has([data-cell="${i + 1}"])){display:none!important}</style></head>`
      const out = await gate({ reference: reference.replace('</head>', only), culm: culmPage(c.settings), selector: `[popover] > *, [data-cell="${i + 1}"]`, states: ['rest'], ...(c.pause === undefined ? {} : { pause: c.pause }) })
      assert.equal(out.length, 6)
      assert.deepEqual(fails(out, (cell) => opts.pins?.[i]?.[cell.width]), [])
    })
  return { culmPage, registry, look }
}

export const TOAST_CELLS: PopupCell[] = [
  { name: 'basic', settings: { showAction: '' } },
  { name: 'with an action', settings: { showAction: 'show' } },
  { name: 'success', settings: { showAction: '', type: 'success' } },
  { name: 'info', settings: { showAction: '', type: 'info' } },
  { name: 'warning', settings: { showAction: '', type: 'warning' } },
  { name: 'error', settings: { showAction: '', type: 'error' } },
  { name: 'loading', settings: { showAction: '', type: 'loading' }, pause: 0 },
]
export const SONNER_CELLS: PopupCell[] = [
  { name: 'demo (description and Undo)', settings: {} },
  { name: 'default', settings: { showDescription: '', showAction: '' } },
  { name: 'success', settings: { showDescription: '', showAction: '', type: 'success' } },
  { name: 'info', settings: { showDescription: '', showAction: '', type: 'info', title: 'Be at the area 10 minutes before the event time' } },
  { name: 'warning', settings: { showDescription: '', showAction: '', type: 'warning', title: 'Event start time cannot be earlier than 8am' } },
  { name: 'error', settings: { showDescription: '', showAction: '', type: 'error', title: 'Event has not been created' } },
]
