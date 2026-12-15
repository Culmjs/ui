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
/** The browser's focus outline and the caret removed (outline-none), so the ring is what is compared. */
export const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}'
export const withCss = (html: string, css = TEST_CSS) => html.replace('</head>', `<style>${css}</style></head>`)
export const line = (cells: Cell[]) => cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', ')
