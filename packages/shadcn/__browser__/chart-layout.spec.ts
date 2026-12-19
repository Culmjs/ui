// Round 3: a round chart in a narrow card (I7), and a chart in a right-to-left page (I8).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { KINDS, PROBE, pageAt, problems } from './chart-widths.ts'

const ROUND = ['shadcn.chart-pie-donut-text', 'shadcn.chart-radar-default', 'shadcn.chart-radial-simple']

test('pie, radar and radial: `aspect-square max-h-[250px]`: at most 250 px, a square, inside the card at any width', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-narrow-'))
  const page = await openPage('about:blank', 1280, 900)
  const wrong: string[] = []
  try {
    for (const block of ROUND) for (const w of [100, 150, 200, 250, 298, 400]) {
      writeFileSync(join(dir, 'p.html'), pageAt(block, 'default', w))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 400))
      const r = await page.eval<{ cw: number; cl: number; svgs: [number, number, number, number][] }>(`(() => { const c = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); return { cl: c.left + 25, cw: c.width - 50, svgs: [...document.querySelectorAll('main svg')].filter((s) => { for (let e = s; e && e.tagName !== 'MAIN'; e = e.parentElement) if ((getComputedStyle(e).rotate !== 'none' || getComputedStyle(e).scale !== 'none')) return false; return s.getBoundingClientRect().width > 40 }).map((s) => { const b = s.getBoundingClientRect(); return [b.left, b.top, b.width, b.height] }) } })()`)
      const want = Math.min(250, w)
      for (const [x, , sw, sh] of r.svgs) {
        if (Math.abs(sw - want) > 0.6 || Math.abs(sh - want) > 0.6) wrong.push(`${block} ${w}px: a layer is ${sw.toFixed(1)} x ${sh.toFixed(1)}, not ${want}`)
        if (x < r.cl - 0.6 || x + sw > r.cl + r.cw + 0.6) wrong.push(`${block} ${w}px: a layer leaves the card's content (${x.toFixed(1)} to ${(x + sw).toFixed(1)} of ${r.cl} to ${r.cl + r.cw})`)
      }
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(wrong, [])
})

test('right to left: a cartesian chart is as right as left to right (it stays left to right, as recharts does), its dots sit on the curve, its tooltip next to its point', { timeout: 180_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-rtl-'))
  const page = await openPage('about:blank', 1280, 900)
  const wrong: string[] = []
  try {
    for (const [name, k] of Object.entries(KINDS)) for (const w of [292, 398, 520]) {
      writeFileSync(join(dir, `${name}.html`), pageAt(k.block, 'default', w))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${name}.html`)).href })
      await new Promise((r) => setTimeout(r, 400))
      await page.eval(`document.documentElement.dir = 'rtl'`)
      await new Promise((r) => setTimeout(r, 200))
      for (const m of problems(k, JSON.parse(await page.eval<string>(PROBE(k))))) wrong.push(`${name} ${w}px rtl: ${m}`)
      if (name === 'line') {
        // each dot's centre on the curve's own point: the first and last
        const d = await page.eval<{ dots: number[]; curve: [number, number] }>(`(() => { const ds = [...document.querySelectorAll('main div')].filter((e) => { const r = e.getBoundingClientRect(); return Math.abs(r.width - 8) < 0.2 && Math.abs(r.height - 8) < 0.2 && parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 3.9 }).map((e) => { const r = e.getBoundingClientRect(); return r.left + 4 }); const p = [...document.querySelectorAll('main svg path')].find((p) => getComputedStyle(p).fill === 'none' && getComputedStyle(p).stroke !== 'none' && p.getBoundingClientRect().width > 100); const m = p.getScreenCTM(); const a = new DOMPoint(p.getPointAtLength(0).x, 0).matrixTransform(m).x, b = new DOMPoint(p.getPointAtLength(p.getTotalLength()).x, 0).matrixTransform(m).x; return { dots: ds, curve: [a, b] } })()`)
        if (d.dots.length < 2 || Math.abs(d.dots[0] - d.curve[0]) > 1 || Math.abs(d.dots[d.dots.length - 1] - d.curve[1]) > 1) wrong.push(`line ${w}px rtl: dots ${d.dots.map((x) => x.toFixed(1)).join(',')} against the curve's ${d.curve.map((x) => x.toFixed(1)).join(' to ')}`)
      }
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(wrong, [])
})
