// Review I3: the three causes the pins had named wrongly, now tested as what recharts does: the paint order of stacked areas, the active bar's outline, and where the words of a radial label start.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { find, findAll, vertices } from './chart-table-checks.ts'

const registry = createRegistry()
registry.use(ui)
const tree = (id: string): Node => { const r = insertBlock(registry, id, 'default', 'c1'); assert.ok(r.ok); return r.root }
const marks = (n: Node) => (n.props as { marks: Record<string, unknown>[] }).marks

test('stacked areas: each area\'s fill is drawn, then its line, then the next area\'s fill over that line (recharts\' order), in every design', () => {
  for (const id of ['shadcn.chart-area-stacked', 'shadcn.chart-area-gradient', 'shadcn.chart-area-legend', 'shadcn.chart-area-stacked-expand', 'shadcn.chart-area-axes', 'shadcn.chart-area-icons']) {
    const root = tree(id)
    const designs = [0, 1, 2, 3].map((i) => find(root, `plotk${i}`)!)
    for (const sh of designs) {
      const m = marks(sh)
      const kinds = m.map((x) => (x.fill !== 'none' ? 'fill' : 'line'))
      assert.deepEqual(kinds, kinds.map((_, i) => (i % 2 ? 'line' : 'fill')), `${id}: the marks are not fill, line, fill, line`)
    }
    assert.equal(find(root, 'plotf'), undefined, `${id}: a shape of all the fills is drawn under all the lines`)
  }
})

test('bar-active: the outline is at full strength and the fill at 0.8; the dashes start on a gap (offset 4)', () => {
  const root = tree('shadcn.chart-bar-active')
  const sh = find(root, 'plotwb')!
  const active = marks(sh).find((m) => m.stroke) as { fill: { alpha?: number }; stroke: { dash?: number[]; width: number }; opacity?: number }
  assert.ok(active, 'no active bar')
  assert.equal(active.opacity, undefined, 'a mark opacity would dim the outline too')
  assert.equal(active.fill.alpha, 0.8)
  assert.deepEqual(active.stroke.dash, [4, 4])
  const d = (marks(sh).find((m) => m.stroke) as { path: string }).path
  const [a, b] = vertices(d)
  assert.equal(a[0], b[0], 'the path starts on the left edge')
  assert.equal(+(a[1] - b[1]).toFixed(3), 4, 'the first point is 4 px along the edge before the corner: the pattern is 4 px out of phase')
})

test('radial-label: each word starts 5 degrees along its arc, at every radius', () => {
  const root = tree('shadcn.chart-radial-label')
  const arcs = marks(find(root, 'arcs')!) as { label: string; at: [number, number]; rotate: [number, number, number] }[]
  // the first letter of each word: a mark whose predecessor is the last letter of the word before (the marks are in word order; "chrome" has 6 letters)
  const words = ['Chrome', 'Safari', 'Firefox', 'Edge', 'Other']
  let i = 0
  const radii = [41, 53, 65, 77, 89] // the 5 bands of 30 to 110, 16 each, at the middle
  words.forEach((w, k) => {
    const first = arcs[i]
    assert.equal(first.label, w[0])
    const [, cx, cy] = first.rotate
    const r = Math.hypot(cx - 125, cy - 125)
    assert.ok(Math.abs(r - (radii[k] - 0 || r)) < 20)
    // the angle of the middle of the first letter is 5 degrees plus half its own width past the bar's start (a letter is about 7 px of an arc of radius r)
    const ang = (Math.atan2(125 - cy, cx - 125) * 180) / Math.PI
    const start = ((-90 % 360) + 360) % 360 // the demo's startAngle -90
    const along = (((ang - start) % 360) + 360) % 360
    assert.ok(along > 5 && along < 5 + (4.5 / r) * (180 / Math.PI), `${w}: the first letter is ${along.toFixed(2)} degrees along, not 5 degrees plus at most half a letter (4.5 px)`)
    i += w.length
  })
  void findAll
})

// review I1 (the browser proof is __browser__/chart-tooltip-turn.spec.ts): the panels of the columns from the middle of the plot in turn to the left of their point (read live on ui.shadcn.com), the others stay on the right; all panels of a kind share one style (core writes a class for each distinct style: the css of a chart is a budget)
test('tooltips: the columns from the middle on turn left, the first half do not, and there are two kinds of panel at most', () => {
  for (const id of ['shadcn.chart-area-default', 'shadcn.chart-bar-multiple', 'shadcn.chart-line-multiple']) {
    const root = tree(id)
    const panels = findAll(root, (n) => n.name === 'Tooltip' && /h\d+$/.test(n.id.split('.').pop()!.replace(/p\d+$/, '')) === false && /p\d+$/.test(n.id))
    assert.equal(panels.length, 6, id)
    const turned = panels.map((p) => JSON.stringify(p.style!.atWidth ?? []).includes('"x":{"n":-'))
    assert.deepEqual(turned, [false, false, false, true, true, true], `${id}: which panels turn`)
    assert.ok(new Set(panels.map((p) => JSON.stringify(p.style))).size <= 2, `${id}: more than two kinds of panel`)
  }
})

test.todo('gap chart-tooltip-turn: recharts turns a panel left only where it would pass the plot\'s right edge; the kit has two kinds (the first half of the plot never turns, the rest always), because core writes a class for each distinct style; tooltip-advanced\'s 180 px panel at 250 px of content fits neither side')
