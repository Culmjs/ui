// Q4 of the charts pilot: a hover tooltip per data point, as core can draw it: each point is a transparent hover column with a state of its own (a state holds 2 to 16 values, so one state per column and `on-off`), and its panel is the column's child, shown by a `when` layer of that state. The pointer over column 3 shows only its panel, and leaving hides it. The cost is per point (task-w3-charts-pilot.md): 90 points put the page's css at 20,683 B, over core's 16,000 B ceiling.
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite } from '@culmjs/core'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'

const registry = createRegistry(); registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const px = (n: number) => ({ n, unit: 'px' as const })
const text = (id: string, w: string, base: any = {}) => ({ id, kind: 'text', name: 't', slot: {}, props: { level: 'p', runs: [{ text: w }] }, style: { base: { margin: 0, size: 12, lineHeight: 16 / 12, ...base } } })
function chart(n: number, series: number, W = 398, H = 194) {
  const band = W / n
  const kids: any[] = []
  for (let i = 0; i < n; i++) {
    const panel = { id: `t${i}`, kind: 'column', name: 'Tip', slot: {}, style: { base: { position: 'absolute', inset: { left: px(10), top: px(20) }, hidden: true, width: 'fit', minWidth: px(128), padding: [6, 10, 6, 10], gap: 6, radius: 10, border: { width: 1, color: c('border') }, bg: c('background'), z: 10 }, when: [{ state: `s${i}`, is: 'on', decl: { hidden: false } }] },
      children: [text(`t${i}a`, `Day ${i + 1}`, { weight: 500 }), ...Array.from({ length: series }, (_, k) => text(`t${i}r${k}`, `Series ${k + 1}  ${100 + i + k}`))] }
    kids.push({ id: `h${i}`, kind: 'column', name: 'Hover', slot: {}, state: [{ name: `s${i}`, values: 'on-off', initial: 'off' }], style: { base: { position: 'absolute', inset: { left: px(i * band), top: px(0) }, width: px(Math.max(1, Math.floor(band))), height: px(H) } }, on: [{ on: 'hover', do: { set: `s${i}`, to: 'on' } }], children: [panel] })
  }
  return { id: 'ch', kind: 'box', name: 'Chart', slot: {}, style: { base: { position: 'relative', width: px(W), height: px(H) } }, children: kids }
}
const page = (node: any) => { const site = emptySite('Ada', look); site.pages[0].root.style = { base: { padding: 24 } } as any; site.pages[0].root.children = [node]; const o: any = compilePage(site, 'home', { registry }); return o }
const empty = page({ id: 'e', kind: 'box', name: 'e', slot: {}, style: { base: { width: px(398), height: px(194) } } }).html.length
const emptyCss = (page({ id: 'e', kind: 'box', name: 'e', slot: {}, style: { base: { width: px(398), height: px(194) } } }).html.match(/<style[\s\S]*?<\/style>/g) || []).join('').length
const SIZE: Record<number, { html: number; css: number; page: number }> = {}
for (const [n, s] of [[6, 2], [30, 2], [90, 2]] as const) {
  test(`hover tooltips: ${n} points x ${s} series`, { timeout: 120_000 }, async () => {
  const o = page(chart(n, s))
  assert.ok(o.ok, o.ok ? '' : JSON.stringify(o.problems).slice(0, 400))
  const css = (o.html.match(/<style[\s\S]*?<\/style>/g) || []).join('')
  const scripts = [...o.html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((x: any) => x[1].length)
  console.log(`HOVER n=${n} series=${s}: html +${o.html.length - empty} B, css +${css.length - emptyCss} B (page css ${css.length} of 16000), scripts ${scripts}`)
  SIZE[n] = { html: o.html.length - empty, css: css.length - emptyCss, page: css.length }
  if (n === 6) {
    const dir = mkdtempSync(join(tmpdir(), 'hover-')); writeFileSync(join(dir, 'p.html'), o.html)
    const br = await openPage(pathToFileURL(join(dir, 'p.html')).href, 500, 400)
    await new Promise((r) => setTimeout(r, 800))
    const vis = () => br.eval<string>(`JSON.stringify([...document.querySelectorAll('[class]')].filter(e => e.children.length === 3 && getComputedStyle(e).position === 'absolute' && getComputedStyle(e).display !== 'none' && e.textContent.startsWith('Day')).map(e => e.textContent.slice(0, 5)))`)
    assert.equal(await vis(), '[]')
    const box = await br.eval<any>(`(() => { const b = document.querySelector('main').getBoundingClientRect(); return { x: b.left, y: b.top } })()`)
    await br.hover(box.x + 24 + 3.5 * (398 / 6), box.y + 24 + 80)
    await new Promise((r) => setTimeout(r, 400))
    assert.equal(await vis(), '["Day 4"]', 'the pointer over column 3 shows its panel only')
    await br.hover(5, 5); await new Promise((r) => setTimeout(r, 400))
    assert.equal(await vis(), '[]', 'leaving hides it')
    await br.close()
  }
  })
}
test('hover tooltips: the cost grows with the points, and 90 of them are over the css ceiling', () => {
  assert.ok(SIZE[6].page < 16_000 && SIZE[30].page < 16_000)
  assert.ok(SIZE[90].page > 16_000, `90 points: ${SIZE[90].page} B of css`)
})
