// Round 3: a round chart in a narrow card (I7), and a chart in a right-to-left page (I8, gap chart-rtl).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { KINDS, pageAt } from './chart-widths.ts'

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

// gap chart-rtl: core mirrors a flex row on a right-to-left page and has no way to say a box keeps left to right, so the row of x labels and the row of hover columns run right to left over a drawing that does not. This asserts the WRONG order: it fails the day core changes (or the kit places the two rows by `left`, a css class a column)
const READ = (labels: string[]) => `(() => { const card = document.querySelector('main > div > :nth-child(1)'), c = card.getBoundingClientRect(); const x = [...card.querySelectorAll('p')].filter((e) => !e.closest('details, table') && ${JSON.stringify(labels)}.includes(e.textContent) && e.getBoundingClientRect().width > 0).map((e) => [e.textContent, e.getBoundingClientRect().left]).sort((a, b) => a[1] - b[1]).map((a) => a[0]); const p = [...card.querySelectorAll('div')].find((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0); const b = p && p.getBoundingClientRect(); return { x, tip: p ? p.textContent : '', past: b ? Math.max(c.left - b.left, b.right - c.right) : 0, l: c.left, w: c.width, y: c.top + c.height * 0.45 } })()`

test('gap chart-rtl: on a right-to-left page the month under each value and under the pointer is the mirrored one, and its tooltip leaves the card', { timeout: 180_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-rtl-'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    for (const name of ['area', 'bar']) {
      const k = KINDS[name]
      for (const rtl of [false, true]) {
        writeFileSync(join(dir, `${name}-${rtl}.html`), pageAt(k.block, 'default', 398, undefined, undefined, rtl))
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${name}-${rtl}.html`)).href })
        await new Promise((r) => setTimeout(r, 600))
        await page.eval('document.getAnimations().forEach((a) => a.finish())')
        const at = await page.eval<{ l: number; w: number; y: number }>(READ(k.labels))
        // the first column from the left of the drawing: data's first point is drawn there, whatever the page's direction
        await page.hover(at.l + 25 + k.margin + 8, at.y)
        await new Promise((r) => setTimeout(r, 400))
        const got = await page.eval<{ x: string[]; tip: string; past: number }>(READ(k.labels))
        const want = rtl ? [...k.labels].reverse() : k.labels
        assert.deepEqual(got.x, want, `${name} rtl=${rtl}: labels left to right`)
        // and its value: the first row's 186, or on a right-to-left page the last row's 214, over the point drawn for 186
        assert.ok(got.tip.startsWith(want[0]) && got.tip.includes(rtl ? '214' : '186'), `${name} rtl=${rtl}: the left column opens ${got.tip}`)
        if (rtl) assert.ok(got.past > 20, `${name}: the panel is ${got.past} px past the card: the gap has moved`)
        else assert.ok(got.past <= 0.5, `${name}: the panel is ${got.past} px past the card`)
      }
    }
  } finally {
    await page.close()
  }
})

// gap chart-polar-small: a pie, radar or radial under 250 px of content is the 250 square scaled, its text with it; recharts lays it out again and keeps 12 px. Fails when the text is kept.
test('gap chart-polar-small: the radar\'s 12 px labels are drawn smaller in a 200 px card', { timeout: 60_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-polar-'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    const size = async (width: number) => {
      writeFileSync(join(dir, `${width}.html`), pageAt('shadcn.chart-radar-default', 'default', width))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${width}.html`)).href })
      await new Promise((r) => setTimeout(r, 600))
      return page.eval<number>(`(() => { const t = document.querySelector('main svg text'); return parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a })()`)
    }
    const wide = await size(398), small = await size(200)
    assert.ok(Math.abs(wide - 12) < 0.5, `at 398 px the label is ${wide} px`)
    assert.ok(small < 10, `at 200 px the label is ${small} px: the gap has moved`)
  } finally {
    await page.close()
  }
})
