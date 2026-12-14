import test from 'node:test'
import assert from 'node:assert/strict'
import { gate, MAX_OVER } from '../src/index.ts'

// The spec's first anti-goal: the gate must not be lenient. A 120 x 36 box, radius 8 px, #171717.
const box = (radius: number, bg: string) =>
  `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"><div id="box" style="position:absolute;left:24px;top:24px;width:120px;height:36px;border-radius:${radius}px;background:${bg}"></div>`

const run = (a: string, b: string) => gate({ reference: a, culm: b, selector: '#box', states: ['rest'] })

test('MAX_OVER is 10', () => assert.equal(MAX_OVER, 10))

test('identical pages: over = 0', async () => {
  const cells = await run(box(8, '#171717'), box(8, '#171717'))
  assert.equal(cells.length, 6)
  for (const c of cells) assert.equal(c.over, 0, JSON.stringify(c))
})

test('radius 9px vs 8px: over > 10', async () => {
  for (const c of await run(box(8, '#171717'), box(9, '#171717'))) assert.ok(c.over > MAX_OVER, JSON.stringify(c))
})

test('#171717 vs #1a1a1a (Δ3): over > 10', async () => {
  for (const c of await run(box(8, '#171717'), box(8, '#1a1a1a'))) assert.ok(c.over > MAX_OVER, JSON.stringify(c))
})

test('#171717 vs #191919 (Δ2): over = 0', async () => {
  for (const c of await run(box(8, '#171717'), box(8, '#191919'))) assert.equal(c.over, 0, JSON.stringify(c))
})
