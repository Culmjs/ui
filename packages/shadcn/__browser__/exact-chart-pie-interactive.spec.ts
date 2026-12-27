// chart-pie-interactive against ui.shadcn.com's card at 1280, 834 and 390 px, light and dark, with each month chosen (reference/charts/interactive-capture.json, keys `pie-<month>`: the card is the same at the three widths) (reference/charts/interactive-capture.json, keys `line-...`: the live page at those viewport widths, the card as wide as the viewport). The kit page has no padding either. `active` is the setting that chooses the series at first.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { interactivePage } from './chart-interactive.ts'
import { gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

type Pins = Partial<Record<'light' | 'dark', Record<number, number>>>
const fails = (cells: Cell[], pins?: Pins) => cells.filter((c) => c.over > (pins?.[c.scheme]?.[c.width] ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over (pin ${pins?.[c.scheme]?.[c.width] ?? MAX_OVER})`)

// Pins (pixels over the noise floor, per scheme, +5%): the first month's panel is the swept one (its exact ring fades in over the wedges), the others are drawn finished and are within 40 px of the site's card; the rest is ring edges.
const PINS: Record<string, Pins> = { january: { light: { 1280: 267, 834: 351, 390: 278 }, dark: { 1280: 294, 834: 392, 390: 322 } }, february: { light: { 1280: 29, 834: 24, 390: 29 }, dark: { 1280: 35, 834: 44, 390: 40 } }, march: { light: { 1280: 8, 834: 5, 390: 10 }, dark: { 1280: 12, 834: 20, 390: 19 } }, april: { light: { 1280: 13, 834: 8, 390: 13 }, dark: { 1280: 17, 834: 26, 390: 23 } }, may: { light: { 1280: 19, 834: 14, 390: 17 }, dark: { 1280: 25, 834: 30, 390: 30 } } }

const MONTHS = ['january', 'february', 'march', 'april', 'may'] as const
for (const [k, month] of MONTHS.entries()) {
  const active = `row${k + 1}`
  const file = `chart-pie-interactive${k ? `-${month}` : ''}.html`
  let reference: string
  before(() => { reference = readFileSync(new URL(file, REF), 'utf8') })
  test(`shadcn.chart-pie-interactive with ${month} chosen matches shadcn's card in every cell`, { timeout: 240_000 }, async () => {
    const cells = await gate({ reference, culm: interactivePage(active, undefined, 'pie'), selector: 'main > div > :nth-child(1)', states: ['rest'], pause: 5000, edge: true })
    assert.equal(cells.length, 6)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${month} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(fails(cells, PINS[month]), [])
  })
}

test.todo('gap chart-interactive-select: the Select is drawn from what the kit has: a row with the chosen words, a transparent button over it that opens a popover of buttons that set the card\'s state. Radix\'s Select is a listbox with a typeahead that announces the chosen item; this is a menu of buttons marked by a check only, in the dropdown menu\'s panel. A native select cannot set a state: core has no change event')
test.todo('gap chart-interactive-pie-replay: recharts draws the wedges once and moving the month animates nothing; the kit sweeps the first month\'s panel on load, draws the others finished, and shows the sweep again when the first month is chosen again (a CSS animation starts when its box is shown)')
