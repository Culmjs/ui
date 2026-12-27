// Which axis labels every cartesian chart draws at each of the nine widths, against what recharts draws (round 6): `reference/charts/label-capture.json` is the text of every x and y tick label read on ui.shadcn.com at card widths of 300 to 690 px (`gate/capture-chart-labels.mjs`), and where each x label is centred. The kit's rule for thinning (`thinStep`) is not read here: only the DOM at each width against what recharts drew. (bar-active drew 3 of its 5 browsers in a 600 px card, where recharts draws 5 at every width from 300 px up.)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { pageAt } from './chart-widths.ts'
import ui from '../src/index.ts'

const CAPTURE = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/label-capture.json', import.meta.url), 'utf8')).charts as Record<string, { x: string[]; y: string[]; cx: number[] }>
const BUILT = new Set((ui.blocks ?? []).map((b) => b.id))
const CHARTS = [...new Set(Object.keys(CAPTURE).map((k) => k.split('@')[0]))].filter((n) => BUILT.has(`shadcn.${n}`) && !n.endsWith('-interactive')) // the interactive cards are as wide as the viewport, not 300 to 690 px of card: chart-interactive-widths.spec.ts reads it at 13 widths
const WIDTHS = [250, 292, 320, 342, 370, 398, 448, 520, 640]

test('every chart draws the axis labels recharts draws, each on its centre, at each of the nine widths', { timeout: 900_000 }, async () => {
  assert.ok(CHARTS.length >= 30, `${CHARTS.length} charts`)
  const dir = mkdtempSync(join(tmpdir(), 'chart-labels-'))
  const page = await openPage('about:blank', 1280, 900)
  const wrong: string[] = []
  try {
    for (const name of CHARTS) for (const c of WIDTHS) {
      const want = CAPTURE[`${name}@${c}`]
      writeFileSync(join(dir, 'p.html'), pageAt(`shadcn.${name}`, 'default', c))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 350))
      await page.eval('document.getAnimations().forEach((a) => a.finish())')
      // the x labels are the row with most visible text in the last 62 px of the chart box (30 px, and a legend's 28 under it) (a legend is a row of two), the y labels the visible text in the first 60 px of the box in a chart that has a y axis (as a set: recharts lists them from the bottom). A chart with no x labels in recharts is checked on its y labels only
      const got = JSON.parse(await page.eval<string>(`(() => { const card = document.querySelector('main > div > :nth-child(1)'), cr = card.getBoundingClientRect(); const box = [...card.querySelectorAll('div')].find((d) => getComputedStyle(d).aspectRatio !== 'auto' && d.querySelector('svg') && d.getBoundingClientRect().width > 200); const b = box.getBoundingClientRect(); let x = []; const y = []; for (const e of box.querySelectorAll('*')) { if (e.children.length || !e.textContent.trim() || e.closest('table')) continue; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue; const t = e.textContent.trim(); if (${JSON.stringify(want.y)}.includes(t) && r.right <= b.left + 60) y.push(t); else if (${want.x.length > 0} && r.top >= b.bottom - 62) x.push([t, r.left, (r.left + r.right) / 2 - cr.left, r.top]) } const rows = new Map(); for (const p of x) { const k = Math.round(p[3]); rows.set(k, [...(rows.get(k) ?? []), p]) } x = [...rows.values()].sort((p, q) => q.length - p.length || p[0][3] - q[0][3])[0] ?? []; x.sort((p, q) => p[1] - q[1]); y.sort(); return JSON.stringify({ x: x.map((p) => p[0]), cx: x.map((p) => p[2]), y }) })()`)) as { x: string[]; cx: number[]; y: string[] }
      if (want.x.length && JSON.stringify(got.x) !== JSON.stringify(want.x)) wrong.push(`${name} at ${c}: x labels ${JSON.stringify(got.x)}, recharts draws ${JSON.stringify(want.x)}`)
      else if (want.y.length && JSON.stringify(got.y) !== JSON.stringify([...want.y].sort())) wrong.push(`${name} at ${c}: y labels ${JSON.stringify(got.y)}, recharts draws ${JSON.stringify(want.y)}`)
      else if (want.x.length) got.cx.forEach((cx, i) => { if (Math.abs(cx - want.cx[i]) > 2) wrong.push(`${name} at ${c}: label ${want.x[i]} centred at ${cx.toFixed(1)}, recharts ${want.cx[i]}`) })
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(wrong, [])
})

test.todo('gap chart-labels-small: under a card of about 280 px the x labels of a cartesian chart overlap where recharts drops them by their measured width (bar-active: five from 280 px, four at 260, three at 240, two at 200); the kit draws them all')
