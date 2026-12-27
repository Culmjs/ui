// chart-line-interactive against ui.shadcn.com's card at 1280, 834 and 390 px, light and dark, with each series chosen (reference/charts/interactive-capture.json, keys `line-...`: the live page at those viewport widths, the card as wide as the viewport). The kit page has no padding either. `active` is the setting that chooses the series at first.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { interactivePage } from './chart-interactive.ts'
import { gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

type Pins = Partial<Record<'light' | 'dark', Record<number, number>>>
const fails = (cells: Cell[], pins?: Pins) => cells.filter((c) => c.over > (pins?.[c.scheme]?.[c.width] ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over (pin ${pins?.[c.scheme]?.[c.width] ?? MAX_OVER})`)

// Pins (pixels over the noise floor, per scheme, +5%): the curve's edges (a stretched stroke is within about 20% of 2 px, chart-stroke-stretch) and the labels' anti-aliasing.
const PINS: Record<'first' | 'second', Pins> = { first: { light: { 1280: 669, 834: 408, 390: 737 }, dark: { 1280: 1570, 834: 1134, 390: 1142 } }, second: { light: { 1280: 1312, 834: 788, 390: 941 }, dark: { 1280: 1500, 834: 901, 390: 959 } } }

for (const [active, file] of [['first', 'chart-line-interactive.html'], ['second', 'chart-line-interactive-mobile.html']] as const) {
  let reference: string
  before(() => { reference = readFileSync(new URL(file, REF), 'utf8') })
  test(`shadcn.chart-line-interactive with ${active === 'first' ? 'Desktop' : 'Mobile'} chosen matches shadcn's card in every cell`, { timeout: 240_000 }, async () => {
    const cells = await gate({ reference, culm: interactivePage(active, undefined, 'line'), selector: 'main > div > :nth-child(1)', states: ['rest'], pause: 5000, edge: true })
    assert.equal(cells.length, 6)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${active} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(fails(cells, PINS[active]), [])
  })
}
