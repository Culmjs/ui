// chart-bar-interactive at the 13 viewport widths it was read at on ui.shadcn.com (`interactive-widths.json`; the card is as wide as the viewport): the chart's width, the first and last bar's left and width, and the x labels. The bars are drawn at three widths and stretched in between, so a bar is within 1 px of recharts' whole-pixel one; the labels are exactly recharts' at the seven widths the label rows were computed at (300, 390, 480, 640, 834, 1100 and 1280), and elsewhere the sparser set of the width below, never two that touch.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { interactivePage } from './chart-interactive.ts'

type Live = { chart: number[]; bars: number[][]; ticks: [string, number, number, number][]; grid: number[] }
const LIVES = { bar: 'interactive-widths.json', line: 'interactive-line-widths.json' }
const read = (name: 'bar' | 'line') => JSON.parse(readFileSync(new URL(`../../base/gate/reference/charts/${LIVES[name]}`, import.meta.url), 'utf8')).widths as Record<string, Live>
const EXACT = new Set([300, 390, 480, 640, 834, 1100, 1280])

for (const name of ['bar', 'line'] as const) test(`chart-${name}-interactive: ${name === 'bar' ? 'bars' : 'the curve\'s ends'}, and x labels against what recharts draws at 13 widths`, { timeout: 300_000 }, async () => {
  const LIVE = read(name)
  const dir = mkdtempSync(join(tmpdir(), 'chart-interactive-'))
  const page = await openPage('about:blank', 1280, 900)
  const wrong: string[] = []
  try {
    for (const [w, live] of Object.entries(LIVE)) {
      writeFileSync(join(dir, `p${w}.html`), interactivePage('first', undefined, name))
      await page.send('Emulation.setDeviceMetricsOverride', { width: +w, height: 900, deviceScaleFactor: 1, mobile: false })
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, `p${w}.html`)).href })
      await new Promise((r) => setTimeout(r, 450))
      await page.eval('document.getAnimations().forEach((a) => a.finish())')
      const got = JSON.parse(await page.eval<string>(`(() => { const box = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).height === '250px' && d.querySelector('svg')).at(-1); const b = box.getBoundingClientRect()
        const svg = [...box.querySelectorAll('svg')].filter((s) => s.getBoundingClientRect().width > 0 && s.querySelector('path')).filter((s) => s.getBoundingClientRect().height > 100).at(-1); const sr = svg.getBoundingClientRect(); const vb = svg.viewBox.baseVal
        const d = svg.querySelector('path[d]').getAttribute('d'); const rects = ${name === 'line'} ? [[+d.match(/^M([\\d.]+),/)[1], 0], [+d.match(/([\\d.]+),[\\d.]+$/)[1], 0]] : [...d.matchAll(/M([\\d.]+),[\\d.]+L([\\d.]+),/g)].map((m) => [+m[1], +m[2] - +m[1]]); const k = sr.width / vb.width
        const ls = [...box.querySelectorAll('p')].filter((e) => /^[A-Z][a-z]{2} \\d+$/.test(e.textContent) && e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, r.left + r.width / 2 - b.left] })
        return JSON.stringify({ chart: b.width, bars: [rects[0], rects.at(-1)].map(([x, w]) => [sr.left - b.left + x * k, w * k]), n: rects.length, ticks: ls }) })()`))
      if (Math.abs(got.chart - live.chart[0]) > 0.5) wrong.push(`${w}: chart ${got.chart}, recharts ${live.chart[0]}`)
      if (name === 'bar' && got.n !== live.bars.length) wrong.push(`${w}: ${got.n} bars`)
      for (const [k, i] of [[0, 0], [1, 90]]) {
        const [gl, gw] = got.bars[k]; const [ll, lw] = name === 'bar' ? live.bars[i] : [k ? live.chart[0] - 12 : 12, 0]
        if (Math.abs(gl - ll) > 1 || Math.abs(gw - lw) > 1) wrong.push(`${w}: bar ${i} at ${gl.toFixed(2)} wide ${gw.toFixed(2)}, recharts ${ll} wide ${lw}`)
      }
      const xs = (got.ticks as [string, number][]).map((t) => t[1])
      xs.slice(1).forEach((x, i) => { if (x - xs[i] < 60) wrong.push(`${w}: two labels ${(x - xs[i]).toFixed(1)} px apart`) })
      const want = new Map(live.ticks.map((t) => [t[0], t[1]]))
      const names = got.ticks.map((t: [string, number]) => t[0])
      if (EXACT.has(+w) && JSON.stringify(names) !== JSON.stringify(live.ticks.map((t) => t[0]))) wrong.push(`${w}: labels ${names.join('|')}, recharts ${live.ticks.map((t) => t[0]).join('|')}`)
      for (const [t, cx] of got.ticks as [string, number][]) {
        if (want.has(t) && Math.abs(want.get(t)! - cx) > 2) wrong.push(`${w}: label ${t} centred at ${cx.toFixed(1)}, recharts ${want.get(t)}`)
        else if (!want.has(t) && EXACT.has(+w)) wrong.push(`${w}: label ${t} is not recharts'`)
      }
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(wrong, [])
})

test.todo('gap chart-interactive-labels: recharts thins the 91 x labels by their measured width, a different set about every 60 px of card; the kit draws the set of seven widths (300, 390, 480, 640, 834, 1100, 1280) in a row each (3 nodes a label, 2.9 KB of css for the span widths) and shows the one at or below the card\'s width: exact at those seven, a sparser set between')
