import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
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

// A clip below the 900 px viewport shoots blank on both pages, so two different elements would read 0: the gate refuses it (and a hover there would miss).
const below = (top: number, bg: string) =>
  `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"><div style="height:2000px"><div id="box" style="position:absolute;left:24px;top:${top}px;width:120px;height:36px;background:${bg}"></div></div>`

test('an element below the fold: the gate throws and names the selector, for rest and hover', async () => {
  for (const states of [['rest'], ['hover']] as const)
    await assert.rejects(gate({ reference: below(1000, '#171717'), culm: below(1000, '#ff0000'), selector: '#box', states: [...states] }), /gate: #box .*outside the 1280 x 900 viewport/)
  // the last row that fits, 900 - 6 px of padding - 36 px, still shoots and still tells the two apart
  const cells = await gate({ reference: below(858, '#171717'), culm: below(858, '#ff0000'), selector: '#box', states: ['rest'] })
  for (const c of cells) assert.ok(c.over > MAX_OVER, JSON.stringify(c))
})

// The click option: an open state is reached by a real click on the Culm page, the reference being the static open markup.
const disclosure = (open: boolean) =>
  `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"><details id="d" ${open ? 'open' : ''} style="position:absolute;left:24px;top:24px;width:200px;font:14px/20px sans-serif"><summary>Trigger</summary><p style="margin:8px 0 0">Content of the item</p></details>`

test('click: a closed page clicked open is the static open markup; unclicked it is over the gate', async () => {
  const opts = { reference: disclosure(true), culm: disclosure(false), selector: '#d', states: ['rest' as const] }
  for (const c of await gate({ ...opts, click: ['summary'] })) assert.equal(c.over, 0, JSON.stringify(c))
  for (const c of await gate(opts)) assert.ok(c.over > MAX_OVER, JSON.stringify(c))
  // the reference page is never clicked: clicking its summary would close it
  for (const c of await gate({ ...opts, reference: disclosure(false), click: ['summary'] })) assert.ok(c.over > MAX_OVER, JSON.stringify(c))
})

// A page that does not load in time must throw: shooting on would clip the page before it (the reference twice), two equal shots, over = 0.
test('a page that never finishes loading: the gate throws, whichever page it is', { timeout: 60_000 }, async (t) => {
  const sockets = new Set<import('node:net').Socket>()
  const server = createServer(() => {}) // accepts a request and never answers it
  server.on('connection', (s) => { sockets.add(s); s.on('close', () => sockets.delete(s)) })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  t.after(() => { for (const s of sockets) s.destroy(); server.close() })
  const hung = `<!doctype html><meta charset="utf-8"><body style="margin:0"><img src="http://127.0.0.1:${(server.address() as { port: number }).port}/never"><div id="box" style="width:120px;height:36px;background:#171717"></div>`
  const ok = box(8, '#171717')
  const opts = { selector: '#box', states: ['rest' as const] }
  await assert.rejects(gate({ ...opts, reference: hung, culm: ok }), /gate: file:.*reference\.html did not finish loading at 1280 px/)
  await assert.rejects(gate({ ...opts, reference: ok, culm: hung }), /gate: file:.*culm\.html did not finish loading at 1280 px/)
})
