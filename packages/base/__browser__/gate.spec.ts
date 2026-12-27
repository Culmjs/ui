import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { compilePage, createRegistry, emptySite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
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

// A motion core loops runs in its JS motion runtime (the Web Animations API), which starts after the page loads and replays a paused animation when its intersection observer reports. The gate must hold such a page on its first frame, not mid-turn.
const spinning = (motion: boolean) => {
  const site = emptySite('Ada', { id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff', headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto' })
  const bar: Node = { id: 'bar', kind: 'box', name: 'Bar', slot: {}, style: { base: { width: { n: 120, unit: 'px' }, height: { n: 36, unit: 'px' }, bg: '#171717' } }, ...(motion ? { motion: { trigger: 'load', repeat: 'loop', steps: [{ target: 'self', from: { rotateDeg: 0 }, to: { rotateDeg: 360 }, durationMs: 1000, ease: 'linear' }] } } : {}) } as Node
  site.pages[0].root.style = { base: { padding: 24, align: 'start' } }
  site.pages[0].root.children = [bar]
  const page = compilePage(site, 'home', { registry: createRegistry() })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.html
}

test('a page animated by core\'s motion runtime: pause 0 holds its first frame in every cell, equal to the same page drawn still', { timeout: 120_000 }, async () => {
  const html = spinning(true)
  assert.ok(html.length > spinning(false).length + 4000, 'the page carries the motion runtime')
  const cells = await gate({ reference: spinning(false), culm: html, selector: 'main > div > :nth-child(1)', states: ['rest'], pause: 0 })
  assert.equal(cells.length, 6)
  for (const c of cells) assert.equal(c.over, 0, JSON.stringify(c))
})

// A box that scrolls, and one that keeps a gutter, draw as a box that does not: scrollbars take no room in the gate's pages, whatever the machine's setting (with a mouse connected macOS draws them 15 px wide, and every pin of a scrolling page moves).
// The test can fail only where the browser draws classic bars: with overlay bars it passes with the rule or without.
const scroller = (css: string) => `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"><div id="box" style="position:absolute;left:24px;top:24px;width:120px;height:36px;${css}"><div style="height:36px;background:#171717"></div></div>`
test('scrollbars and their gutters take no room in a page of the gate', async () => {
  for (const css of ['overflow-y:scroll', 'overflow-y:auto;scrollbar-gutter:stable', 'overflow-y:scroll;scrollbar-width:thin']) for (const c of await run(scroller(css), scroller('overflow:hidden'))) assert.equal(c.over, 0, `${css} ${JSON.stringify(c)}`)
})
