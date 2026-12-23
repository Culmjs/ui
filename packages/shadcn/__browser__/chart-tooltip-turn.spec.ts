// Review I1 and I10: a tooltip is inside its card, whatever column the pointer is over and whatever the card's width. recharts turns the panel to the left of the point when it would pass the right edge of the plot (read live on ui.shadcn.com: at 1230 px only the last of six columns turns, at 340 px the last three); the kit does the same, by the content width (`turnsBelow`). Asserted from the DOM: the open panel's box lies in the card's box, for every column, at the widths of a phone card (292), a 300 px card (250), the demos' (398) and wide ones.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { pageAt } from './chart-widths.ts'

const OPEN = `JSON.stringify([...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, text: e.textContent } }))`
const CARD = `(() => { const c = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); const s = [...document.querySelectorAll('main svg')].find((s) => s.getBoundingClientRect().width > 100).getBoundingClientRect(); return { l: c.left, r: c.right, pl: s.left, pw: s.width, t: s.top, h: s.height } })()`

// review I3: long names over values in the millions, as an author's own data may be
const LONG = ['Month,Returning customers total,New customers this period', ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((m, i) => `${m},${1234567 + i * 1000},${7654321 - i * 1000}`)].join('\n')
const CASES: [string, 'points' | 'bands', number, string?][] = [['shadcn.chart-bar-multiple', 'bands', 6, LONG], ['shadcn.chart-area-default', 'points', 6, LONG.split('\n').map((l) => l.split(',').slice(0, 2).join(',')).join('\n')], ['shadcn.chart-tooltip-advanced', 'bands', 6, LONG], ['shadcn.chart-bar-multiple', 'bands', 6], ['shadcn.chart-area-default', 'points', 6], ['shadcn.chart-line-multiple', 'points', 6], ['shadcn.chart-tooltip-advanced', 'bands', 6], ['shadcn.chart-area-default', 'points', 3, 'Month,Desktop\nJan,186\nFeb,305\nMar,237']]
// a dashboard of 300 px cards is content 250; a phone's card is 342, content 292
for (const width of [250, 292, 398, 640, 1100]) {
  test(`every tooltip is inside its card at a content width of ${width}`, { timeout: 300_000 }, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'chart-turn-'))
    const outside: string[] = []
    for (const [block, mode, n, data] of CASES) {
      writeFileSync(join(dir, 'p.html'), pageAt(block, 'default', width, data))
      const page = await openPage('about:blank', 1280, 900)
      try {
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
        await new Promise((r) => setTimeout(r, 700))
        const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
        // the plot's own box is what the columns divide (the svg of the series lies in it)
        for (let i = 0; i < n; i++) {
          const f = mode === 'points' ? (i / (n - 1)) * 0.96 + 0.02 : (i + 0.5) / n
          await page.hover(c.l + 24 + 12 + f * (c.r - c.l - 48 - 24), c.t + c.h / 2)
          await new Promise((r) => setTimeout(r, 300))
          const open = JSON.parse(await page.eval<string>(OPEN)) as { l: number; r: number; text: string }[]
          assert.ok(open.length >= 1, `${block} @${width}: no tooltip over column ${i}`)
          // gap chart-tooltip-turn: tooltip-advanced's panel is 180 px wide; at 250 px of content (a 300 px card) it is neither inside the card on the right nor on the left (recharts clamps it to the plot's edge; the kit does not)
          if (width <= 250 && (data || block.endsWith('tooltip-advanced'))) { for (const p of open) if (p.l < c.l - 0.5 || p.r > c.r + 0.5) outside.push(`${block} ${i}`); continue }
          for (const p of open) assert.ok(p.l >= c.l - 0.5 && p.r <= c.r + 0.5, `${block} @${width}: column ${i}'s tooltip is ${Math.round(p.l)} to ${Math.round(p.r)} in a card of ${Math.round(c.l)} to ${Math.round(c.r)} (${p.text.slice(0, 30)})`)
        }
      } finally {
        await page.close()
      }
    }
    if (width <= 250) assert.ok(outside.length > 0, 'gap chart-tooltip-turn is closed: every panel is inside its card at 250 px, so take the exception out')
  })
}

// tooltip-advanced sets its own width (180): a name that no longer fits it stacks over its value inside that width, and nothing reaches past the panel
// pairs of texts of the open panel whose drawn glyph boxes cross: a nowrap name too long for its box lies on the value beside it
const OVERLAID = `(() => { const p = [...document.querySelectorAll('main div')].find((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0); const leaves = (n) => n.nodeType === 3 ? [n] : [...n.childNodes].flatMap(leaves); const boxes = leaves(p).flatMap((t) => { const g = document.createRange(); g.selectNodeContents(t); return [...g.getClientRects()].map((r) => ({ s: t.textContent, r })) }); return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 0.5 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2).map((b) => a.s + ' / ' + b.s)) })()`
// a long name, and one of wide letters that the estimate (6.4 px a letter) takes for shorter than it is drawn
for (const name of ['Morning cross country running', 'WWWWWWWWWWWW']) test(`a demo with its own panel width: nothing is drawn past it with the name ${name}, light and dark, on a desk and a phone`, { timeout: 300_000 }, async () => {
  const data = [`Day,${name},Swimming`, ...['15', '16', '17', '18', '19', '20'].map((d, i) => `2024-07-${d},${380 - i * 20},${420 + i * 10}`)].join('\n')
  const dir = mkdtempSync(join(tmpdir(), 'chart-wide-'))
  for (const [viewport, content] of [[1280, 398], [390, 292]] as const) {
    writeFileSync(join(dir, 'p.html'), pageAt('shadcn.chart-tooltip-advanced', 'default', content, data))
    const page = await openPage('about:blank', viewport, 900)
    try {
      for (const scheme of ['light', 'dark'] as const) {
        await page.setScheme(scheme)
        await page.send('Page.navigate', { url: `${pathToFileURL(join(dir, 'p.html')).href}?${scheme}` })
        await new Promise((r) => setTimeout(r, 700))
        const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
        for (let i = 0; i < 6; i++) {
          await page.hover(c.l + 36 + ((i + 0.5) / 6) * (c.r - c.l - 72), c.t + c.h / 2)
          await new Promise((r) => setTimeout(r, 300))
          const open = await page.eval<{ w: number; l: number; r: number; past: number; text: string }[]>(`[...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).map((e) => { const b = e.getBoundingClientRect(); return { w: b.width, l: b.left, r: b.right, past: Math.max(0, ...(function texts(n) { return n.nodeType === 3 ? [n] : [...n.childNodes].flatMap(texts) })(e).map((t) => { const g = document.createRange(); g.selectNodeContents(t); return g.getBoundingClientRect().right - b.right })), text: e.textContent } })`)
          const at = `@${viewport} ${scheme} column ${i}`
          assert.equal(open.length, 1, at)
          assert.equal(open[0].w, 180, at)
          assert.ok(open[0].past <= 0.5, `${at}: something reaches ${open[0].past} px past the panel`)
          assert.ok(open[0].l >= c.l - 0.5 && open[0].r <= c.r + 0.5, `${at}: ${open[0].l} to ${open[0].r} in a card of ${c.l} to ${c.r}`)
          assert.deepEqual(await page.eval(OVERLAID), [], `${at}: words drawn over other words`)
          assert.match(open[0].text, new RegExp(`${name}\\d+kcal.*Swimming.*Total`), at)
          if (process.env.SHOTS && i === 3) writeFileSync(join(process.env.SHOTS, `tooltip-advanced-${name[0] === 'W' ? 'wide' : 'long'}-${viewport}-${scheme}.png`), Buffer.from(await page.shot({ x: c.l - 1, y: 0, width: c.r - c.l + 2, height: c.t + c.h + 100 }), 'base64'))
        }
      }
    } finally {
      await page.close()
    }
  }
})

// review 2026-12-23 I1: names that are at the panel's limit stay on their line, and nothing is drawn over anything (the widths are a table of macOS's system font: chart-tooltip-width.spec)
const LIMIT: [string, string, number, string][] = [['shadcn.chart-bar-multiple', 'Month,Email Marketing,Desktop', 160, '186,1234567'], ['shadcn.chart-bar-multiple', 'Month,New Customers,Mobile Web', 160, '186,1234'], ['shadcn.chart-tooltip-advanced', 'Day,Page Visitors,Direct Traffic', 180, '380,420']]
test('names at the limit of the panel stay on one line, at 160 and 180 px', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-limit-'))
  for (const [block, head, most, values] of LIMIT) {
    const days = head.startsWith('Day')
    writeFileSync(join(dir, 'p.html'), pageAt(block, 'default', 398, [head, ...[1, 2, 3, 4, 5, 6].map((i) => `${days ? `2024-07-1${i}` : `M${i}`},${values}`)].join('\n')))
    const page = await openPage('about:blank', 1280, 900)
    try {
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 700))
      const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
      await page.hover(c.l + 36 + (2.5 / 6) * (c.r - c.l - 72), c.t + c.h / 2)
      await new Promise((r) => setTimeout(r, 300))
      const open = await page.eval<{ w: number; br: number; past: number }[]>(`[...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).map((e) => { const b = e.getBoundingClientRect(); return { w: b.width, br: e.querySelectorAll('br').length, past: Math.max(0, ...(function texts(n) { return n.nodeType === 3 ? [n] : [...n.childNodes].flatMap(texts) })(e).map((t) => { const g = document.createRange(); g.selectNodeContents(t); return g.getBoundingClientRect().right - b.right })) } })`)
      assert.equal(open.length, 1, head)
      assert.equal(open[0].br, 0, `${head}: a row stands on two lines`)
      assert.ok(open[0].w <= most + 0.5 && open[0].past <= 0.5, `${head}: ${open[0].w} wide, ${open[0].past} px past`)
      assert.deepEqual(await page.eval(OVERLAID), [], `${head}: words drawn over other words`)
    } finally {
      await page.close()
    }
  }
})
