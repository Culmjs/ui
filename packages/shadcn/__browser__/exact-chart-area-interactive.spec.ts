// chart-area-interactive against ui.shadcn.com's card at 1280, 834 and 390 px, light and dark, with each range chosen (reference/charts/interactive-capture.json, keys `area-<width>-<range>`: the Select is hidden under 640 px of card, so the 30 and 7 days are read at 1280 and 834 only) (reference/charts/interactive-capture.json, keys `line-...`: the live page at those viewport widths, the card as wide as the viewport). The kit page has no padding either. `active` is the setting that chooses the series at first.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { interactivePage } from './chart-interactive.ts'
import { gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

type Pins = Partial<Record<'light' | 'dark', Record<number, number>>>
const fails = (cells: Cell[], pins?: Pins) => cells.filter((c) => c.over > (pins?.[c.scheme]?.[c.width] ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over (pin ${pins?.[c.scheme]?.[c.width] ?? MAX_OVER})`)

// Pins (pixels over the noise floor, per scheme, +5%): the curves' edges (a stretched stroke is within 45% of 1 px between the three designs, chart-stroke-stretch) and the areas' gradient where recharts' bounding box and the kit's differ by a pixel.
const PINS: Record<string, Pins> = { r90: { light: { 1280: 2275, 834: 2240, 390: 2108 }, dark: { 1280: 2675, 834: 2523, 390: 2372 } }, r30: { light: { 1280: 1436, 834: 1137 }, dark: { 1280: 1628, 834: 1344 } }, r7: { light: { 1280: 1138, 834: 730 }, dark: { 1280: 1341, 834: 843 } } }

const RANGES = [['r90', 'chart-area-interactive.html', 'r1', [1280, 834, 390]], ['r30', 'chart-area-interactive-r30.html', 'r2', [1280, 834]], ['r7', 'chart-area-interactive-r7.html', 'r3', [1280, 834]]] as const
for (const [month, file, active, widths] of RANGES) {
  let reference: string
  before(() => { reference = readFileSync(new URL(file, REF), 'utf8') })
  test(`shadcn.chart-area-interactive with ${month} (days) chosen matches shadcn's card in every cell`, { timeout: 240_000 }, async () => {
    const cells = await gate({ reference, culm: interactivePage(active, undefined, 'area'), selector: 'main > div > :nth-child(1)', states: ['rest'], pause: 5000, edge: true, widths: [...widths] })
    assert.equal(cells.length, widths.length * 2)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${month} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(fails(cells, PINS[month]), [])
  })
}

test.todo('gap chart-interactive-area-reveal: recharts draws an area in again when the range changes; the kit\'s reveal plays once, on load (one reveal covers the three panels: a reveal for each is 2.8 KB of css more)')
