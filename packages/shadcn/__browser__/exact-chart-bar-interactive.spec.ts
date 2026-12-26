// chart-bar-interactive against ui.shadcn.com's card at 1280, 834 and 390 px, light and dark, with each series chosen (reference/charts/interactive-capture.json: the live page at those viewport widths, the card as wide as the viewport). The kit page has no padding either. `active` is the setting that chooses the series at first.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { interactivePage } from './chart-interactive.ts'
import { gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

type Pins = Partial<Record<'light' | 'dark', Record<number, number>>>
const fails = (cells: Cell[], pins?: Pins) => cells.filter((c) => c.over > (pins?.[c.scheme]?.[c.width] ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over (pin ${pins?.[c.scheme]?.[c.width] ?? MAX_OVER})`)

// Pins (pixels over the noise floor at each width, measured per scheme and rounded up 5%): the 91 bars' tops where recharts' whole-pixel bar width and the kit's stretched drawing differ by a fraction of a pixel (chart-stroke-stretch), the x labels' anti-aliasing (HTML text against svg text), and the header's buttons a pixel or two wider in recharts' flex.
const PINS: Record<'first' | 'second', Pins> = { first: { light: { 1280: 1079, 834: 1042, 390: 1176 }, dark: { 1280: 1369, 834: 1699, 390: 1638 } }, second: { light: { 1280: 860, 834: 779, 390: 895 }, dark: { 1280: 1498, 834: 1565, 390: 1507 } } }

for (const [active, file] of [['first', 'chart-bar-interactive.html'], ['second', 'chart-bar-interactive-mobile.html']] as const) {
  let reference: string
  before(() => { reference = readFileSync(new URL(file, REF), 'utf8') })
  test(`shadcn.chart-bar-interactive with ${active === 'first' ? 'Desktop' : 'Mobile'} chosen matches shadcn's card in every cell`, { timeout: 240_000 }, async () => {
    const cells = await gate({ reference, culm: interactivePage(active), selector: 'main > div > :nth-child(1)', states: ['rest'], pause: 5000, edge: true })
    assert.equal(cells.length, 6)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${active} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(fails(cells, PINS[active]), [])
  })
}
