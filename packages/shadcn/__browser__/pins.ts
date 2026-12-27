import assert from 'node:assert/strict'
import { MAX_OVER, type Cell } from '@culmjs/ui-base'

// Helpers the 7b gate specs share (the earlier specs each carry a copy).
export const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
export const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells, and every gap cell is over: a gap that closed fails here, so its todo cannot go stale. */
export const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap')
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}
export const NONE = () => false
export const ALL = () => true
/** For a cell where a page draws an outline on purpose (__browser__/focus-walk.ts, KEPT): taken off to compare what is under it. */
export const KEPT_CSS = '*:focus-visible{outline:none!important}'
/** KEPT_CSS for the kit's page of an invalid control in Nova and Rhea (gap invalid-focus-outline); Nova's switch draws its own line there, which stays. */
export const invalidKept = (style: string, settings: [string, unknown][], block = '') => (style !== 'new-york' && !(style === 'nova' && block === 'shadcn.switch') && settings.some(([k, v]) => k === 'invalid' && v === true) ? KEPT_CSS : '')
/** The caret removed, so a blink cannot decide a cell. */
export const TEST_CSS = 'input,textarea{caret-color:transparent!important}'
export const withCss = (html: string, css = TEST_CSS) => html.replace('</head>', `<style>${css}</style></head>`)
export const line = (cells: Cell[]) => cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', ')
/** Each cell's over-count is the recorded figure, within 2% or 2 pixels (the figure is a measurement, not a constant of the page). Cells in gate order: width, then light and dark, then state. */
export const figures = (cells: Cell[], expected: number[], pick: (c: Cell) => boolean = ALL) => {
  const got = cells.filter(pick).map((c) => c.over)
  assert.equal(got.length, expected.length, `${got.length} cells, ${expected.length} figures`)
  got.forEach((n, i) => assert.ok(Math.abs(n - expected[i]) <= Math.max(2, expected[i] * 0.02), `cell ${i}: ${n} px over, recorded ${expected[i]}`))
}

/** In-page source: the ring a computed `box-shadow` draws, as `rgba(r, g, b, a) <spread>px` (the layers with no spread dropped, the colour through a canvas so `oklab()` and `rgba()` of one colour compare equal), or `none`. */
export const RING_OF = `((shadow) => { const m = [...shadow.matchAll(/(oklab\\([^)]*\\)|oklch\\([^)]*\\)|rgba?\\([^)]*\\)) (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px/g)].filter((x) => Number(x[5]) > 0); if (!m.length) return 'none'; const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); return m.map((x) => { g.clearRect(0, 0, 1, 1); g.fillStyle = x[1]; g.fillRect(0, 0, 1, 1); const [r, gr, b, a] = g.getImageData(0, 0, 1, 1).data; return 'rgba(' + [r, gr, b, +(a / 255).toFixed(2)].join(', ') + ') ' + x[5] + 'px' }).join(', ') })`
