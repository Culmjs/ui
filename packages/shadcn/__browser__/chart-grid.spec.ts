// The grid's lines of every cartesian chart at the nine widths, against what recharts draws (round 4): `reference/charts/grid-capture.json` is the y of each horizontal grid line, in the chart's svg, read on ui.shadcn.com at card widths of 300 to 690 px (a plot of 73 to 336 px). The count and each y must be the same to 1 px. (round 3's nine-widths test counted lines against a rule of the kit's own, 4 under 345 px and 5 above: it passed while recharts draws 3, 4 or 5 by the plot's height, and bar-stacked in a 292 px column had a line too many.)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { pageAt } from './chart-widths.ts'

const CAPTURE = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/grid-capture.json', import.meta.url), 'utf8')) as Record<string, { h: number; ys: number[] }>
const CHARTS = [...new Set(Object.keys(CAPTURE).map((k) => k.split('@')[0]))]

test('every cartesian chart draws the grid lines recharts draws at each of the nine widths', { timeout: 600_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-grid-'))
  const page = await openPage('about:blank', 1280, 900)
  const wrong: string[] = []
  try {
    for (const name of CHARTS) for (const c of [250, 292, 320, 342, 370, 398, 448, 520, 640]) {
      const cap = CAPTURE[`${name}@${c}`]
      const want = { h: cap.h, ys: [...cap.ys].sort((a, b) => b - a) }
      writeFileSync(join(dir, 'p.html'), pageAt(`shadcn.${name}`, 'default', c))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 450))
      await page.eval('document.getAnimations().forEach((a) => a.finish())')
      const got = JSON.parse(await page.eval<string>(`(() => { const box = [...document.querySelectorAll('main div')].find((d) => getComputedStyle(d).aspectRatio !== 'auto' && d.querySelector('svg') && d.getBoundingClientRect().width > 200); const top = box.getBoundingClientRect().top; const ys = []; for (const l of box.querySelectorAll('svg line')) { const r = l.getBoundingClientRect(); if (r.width < 100 || r.height > 3) continue; ys.push(+(r.top + r.height / 2 - top).toFixed(2)) } for (const d of box.querySelectorAll('div')) { const r = d.getBoundingClientRect(); if (r.width > 100 && r.height > 0.9 && r.height < 1.1 && getComputedStyle(d).position === 'absolute') ys.push(+(r.top + r.height / 2 - top - 0.5).toFixed(2)) } return JSON.stringify({ h: Math.round(box.getBoundingClientRect().height), ys: ys.sort((a, b) => b - a) }) })()`)) as { h: number; ys: number[] }
      const gotLines = got.ys.filter((y) => y > -1 && y <= want.h + 1)
      // a line is on the capture's y (the top one of an area is the half the svg clips: either way it is the same y)
      const ok = gotLines.length === want.ys.length && gotLines.every((y, i) => Math.abs(y - want.ys[i]) <= 1)
      if (!ok) wrong.push(`${name} at ${c}: ${gotLines.length} lines at ${gotLines.join(',')}, recharts draws ${want.ys.length} at ${want.ys.join(',')}`)
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(wrong, [])
})
