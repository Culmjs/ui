// Review I1 and I10: a tooltip is inside its card, whatever column the pointer is over and whatever the card's width. recharts turns the panel to the left of the point when it would pass the right edge of the plot (read live on ui.shadcn.com: at 1230 px only the last of six columns turns, at 340 px the last three); the kit does the same, by the content width (`turnsBelow`). Asserted from the DOM: the open panel's box lies in the card's box, for every column, at the widths of a phone card (292), a 300 px card (250), the demos' (398) and wide ones.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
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

const PANEL = `[...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px')`
const open = async (dir: string, html: string) => {
  writeFileSync(join(dir, 'p.html'), html)
  const page = await openPage('about:blank', 1280, 900)
  await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
  await new Promise((r) => setTimeout(r, 700))
  return page
}

// recheck 1: a one-series row was aligned to its end, so the colour bar was drawn 4 x 0 px. Every panel of every chart is forced open and every mark in it measured
const ONE = 'Month,Desktop\nJan,186\nFeb,305\nMar,237\nApr,73\nMay,209\nJun,214'
test('every tooltip indicator has a height, with one series too', { timeout: 600_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-mark-'))
  const blocks = ui.blocks!.map((b) => b.id).filter((id) => /chart-(area|line|bar|tooltip)/.test(id))
  const cases: [string, string?][] = [...blocks.map((id): [string] => [id]), ...['bar-multiple', 'tooltip-indicator-line', 'tooltip-label-custom', 'area-stacked-expand', 'area-legend'].map((n): [string, string] => [`shadcn.chart-${n}`, ONE])]
  const flat: string[] = []
  let marks = 0
  for (const [block, data] of cases) {
    const page = await open(dir, pageAt(block, 'default', 398, data))
    try {
      // a mark is a box with nothing in it; the 8 x 1 one is the gap between a name and its value
      const found = await page.eval<[number, number][]>(`${PANEL}.flatMap((p) => { p.style.display = 'flex'; if (!p.getBoundingClientRect().width) return []; return [...p.querySelectorAll('div')].filter((d) => !d.children.length && !d.textContent).map((d) => { const r = d.getBoundingClientRect(); return [r.width, r.height] }) })`)
      const real = found.filter(([w, h]) => !(w === 8 && h === 1))
      marks += real.length
      const low = real.filter(([, h]) => h < 10)
      if (low.length) flat.push(`${block}${data ? ' one series' : ''}: ${low.length} of ${real.length} marks, ${low[0].join(' x ')}`)
    } finally {
      await page.close()
    }
  }
  assert.ok(marks > 250, `only ${marks} marks found`)
  assert.deepEqual(flat, [])
})

// recheck 1 and minor 6: shadcn's one-series panel is 128 x 44, its bar 4 x 30, its two lines 18 px apart
test('a one-series tooltip is shadcn\'s: a 4 x 30 bar, lines 18 px apart, 128 x 44', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-one-'))
  for (const block of ['shadcn.chart-area-default', 'shadcn.chart-line-label']) {
    const page = await open(dir, pageAt(block, 'default', 398))
    try {
      const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
      await page.hover(c.l + 24 + 12 + 0.22 * (c.r - c.l - 72), c.t + c.h / 2)
      await new Promise((r) => setTimeout(r, 300))
      const at = await page.eval(`(() => { const p = ${PANEL}.find((e) => e.getBoundingClientRect().width > 0); const b = p.getBoundingClientRect(); const bar = [...p.querySelectorAll('div')].find((d) => !d.children.length && !d.textContent).getBoundingClientRect(); const name = [...p.querySelectorAll('p')].find((e) => e.querySelector('br')); const tops = []; const walk = document.createTreeWalker(name, NodeFilter.SHOW_TEXT); for (let n; (n = walk.nextNode());) { const g = document.createRange(); g.selectNodeContents(n); tops.push(g.getBoundingClientRect().top) } const g = document.createRange(); g.selectNodeContents([...p.querySelectorAll('p')].at(-1)); const value = g.getBoundingClientRect(); g.selectNodeContents([...name.childNodes].at(-1)); const last = g.getBoundingClientRect(); return { panel: [b.width, b.height], bar: [bar.width, bar.height, bar.top - b.top], pitch: tops.at(-1) - tops[0], value: Math.abs(value.top + value.height / 2 - (last.top + last.height / 2)) <= 1 } })()`)
      assert.deepEqual(at, { panel: [128, 44], bar: [4, 30, 7], pitch: 18, value: true }, block)
    } finally {
      await page.close()
    }
  }
})

// minor 4: shadcn's panel with these two names is 151.7 px wide (no gap between a name and its value); an 8 px gap makes it 159.7
// minor 3: a turned panel is placed by its right edge, so its width is its words' in the page's own body font too: no name runs into its value
test('a turned panel is as wide as its words: shadcn\'s 151.7 px, and no name over its value in a mono body font', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-font-'))
  const data = ['Day,New Customers,Email Marketing', ...['15', '16', '17', '18', '19', '20'].map((d, i) => `2024-07-${d},${[450, 380, 520, 140, 600, 480][i]},${[300, 420, 120, 550, 350, 400][i]}`)].join('\n')
  for (const font of [undefined, 'sys:mono']) {
    const page = await open(dir, pageAt('shadcn.chart-tooltip-default', 'default', 398, data, font))
    try {
      const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
      for (let i = 0; i < 6; i++) {
        await page.hover(c.l + 36 + ((i + 0.5) / 6) * (c.r - c.l - 72), c.t + c.h / 2)
        await new Promise((r) => setTimeout(r, 300))
        const box = await page.eval<{ w: number; l: number; r: number }>(`(() => { const b = ${PANEL}.find((e) => e.getBoundingClientRect().width > 0).getBoundingClientRect(); return { w: b.width, l: b.left, r: b.right } })()`)
        const at = `${font ?? 'system'} column ${i}`
        assert.ok(box.l >= c.l - 0.5 && box.r <= c.r + 0.5, `${at}: ${box.l} to ${box.r} in a card of ${c.l} to ${c.r}`)
        assert.deepEqual(await page.eval(OVERLAID), [], `${at}: words drawn over other words`)
        if (!font) assert.ok(Math.abs(box.w - 151.7) < 0.3, `${at}: ${box.w} px wide`)
      }
    } finally {
      await page.close()
    }
  }
})

// gap chart-tooltip-long-names: a line or area card clips (chart-neighbour.spec), so a panel taller than the room under its top is cut at the card's bottom: five series of long names on a phone's card
test('gap chart-tooltip-long-names: five stacked names on a phone card are cut at the foot of a line or area card', { timeout: 300_000 }, async () => {
  const names = ['Returning customers total', 'New customers this period', 'Email Marketing campaigns', 'Direct traffic visitors', 'Organic search results']
  const data = [['Month', ...names].join(','), ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((m) => [m, ...names.map(() => 1234567)].join(','))].join('\n')
  const dir = mkdtempSync(join(tmpdir(), 'chart-tall-'))
  const page = await open(dir, pageAt('shadcn.chart-area-stacked', 'default', 292, data))
  try {
    const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
    await page.hover(c.l + 37, c.t + c.h / 2)
    await new Promise((r) => setTimeout(r, 300))
    const at = await page.eval<{ past: number; drawn: boolean }>(`(() => { const card = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); const p = ${PANEL}.find((e) => e.getBoundingClientRect().width > 0); const b = p.getBoundingClientRect(); window.scrollTo(0, card.bottom - 400); const y = window.scrollY; return { past: b.bottom - card.bottom, drawn: p.contains(document.elementFromPoint(b.left + 20, card.bottom - y + 8)) } })()`)
    assert.ok(at.past > 8, `the panel ends ${at.past} px past the card: the gap has closed`)
    assert.equal(at.drawn, false, 'the panel is drawn past the card: the gap has closed')
  } finally {
    await page.close()
  }
})

// gap chart-tooltip-long-names: a turned panel is as wide as its words, so on a phone's card one at the middle of the plot can reach past the card's left edge, where a line or area card cuts it
test('gap chart-tooltip-long-names: with a mono body font the middle panel of a 5-row line reaches past a phone card', { timeout: 300_000 }, async () => {
  const data = ['Month,New Customers,Email Marketing', ...['Jan', 'Feb', 'Mar', 'Apr', 'May'].map((m) => `${m},186,305`)].join('\n')
  const dir = mkdtempSync(join(tmpdir(), 'chart-mid-'))
  const page = await open(dir, pageAt('shadcn.chart-line-multiple', 'default', 292, data, 'sys:mono'))
  try {
    const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
    await page.hover(c.l + (c.r - c.l) / 2, c.t + c.h / 2)
    await new Promise((r) => setTimeout(r, 300))
    const past = await page.eval<number>(`document.querySelector('main > div > :nth-child(1)').getBoundingClientRect().left - ${PANEL}.find((e) => e.getBoundingClientRect().width > 0).getBoundingClientRect().left`)
    assert.ok(past > 5 && past < 12, `${past} px past the card: the gap has moved or closed`)
  } finally {
    await page.close()
  }
})

// a line's dots are boxes in the hover columns: a later column's dot was painted over an earlier column's open panel
// per column whose panel is showing: the dots inside the panel's box, how many of them paint over it, and whether each dot still paints over the lines when no panel covers it
const DOTS = `(() => { const p = [...document.querySelectorAll('main div')].find((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0); const r = p.getBoundingClientRect(); let inside = 0, over = 0, sunk = 0; const cols = [...p.parentElement.parentElement.children]; for (const col of cols) { const dot = col.firstElementChild.firstElementChild; const d = dot.getBoundingClientRect(); const x = d.left + d.width / 2, y = d.top + d.height / 2; const stack = document.elementsFromPoint(x, y); const at = stack.indexOf(dot); const line = stack.findIndex((e) => e instanceof SVGElement && !dot.contains(e)); if (at < 0 || (line >= 0 && line < at)) sunk++; if (x > r.left && x < r.right && y > r.top && y < r.bottom) { if (cols.indexOf(col) > cols.indexOf(p.parentElement)) inside++; if (at < stack.indexOf(p)) over++ } } return { inside, over, sunk } })()`
// line-dots-colors' own values put no later dot under a panel: five equal ones do, all at the top of the plot
const LEVEL: Record<string, string> = { 'shadcn.chart-line-dots-colors': 'Browser,Visitors\nChrome,200\nSafari,200\nFirefox,200\nEdge,200\nOther,200' }
test('a line\'s dots paint under the open tooltip, a later column\'s dot too', { timeout: 120_000 }, async () => {
  for (const block of ['shadcn.chart-line-label', 'shadcn.chart-line-dots', 'shadcn.chart-line-dots-colors', 'shadcn.chart-line-dots-custom']) {
    let inside = 0
    for (const [width, screen] of [[292, 390], [398, 1280]] as const) {
      const dir = mkdtempSync(join(tmpdir(), 'chart-dots-'))
      writeFileSync(join(dir, 'p.html'), pageAt(block, 'default', width, LEVEL[block]))
      const page = await openPage('about:blank', screen, 900)
      try {
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
        await new Promise((r) => setTimeout(r, 700))
        const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
        for (let i = 0; i < 6; i++) {
          await page.hover(c.l + 36 + (i / 5) * (c.r - c.l - 72) * 0.98, c.t + c.h / 2)
          await new Promise((r) => setTimeout(r, 300))
          const d = await page.eval<{ inside: number; over: number; sunk: number }>(DOTS)
          inside += d.inside
          assert.deepEqual([d.over, d.sunk], [0, 0], `${block} @${width}, column ${i}: dots over the tooltip, dots under the lines`)
        }
      } finally {
        await page.close()
      }
    }
    // at one width or the other a panel lies over a later column's dot: without one nothing was asked
    assert.ok(inside > 0, `${block}: no dot under any tooltip, so nothing was asked`)
  }
})

// a turned panel ends 10 px left of its point (the middle of its column), as an unturned one starts 10 px right of it
test('a turned panel ends 10 px left of its point', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-ten-'))
  for (const block of ['shadcn.chart-line-multiple', 'shadcn.chart-bar-multiple']) {
    const page = await open(dir, pageAt(block, 'default', 398))
    try {
      const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
      for (const i of [3, 4, 5]) {
        await page.hover(c.l + 36 + (block.includes('line') ? (i / 5) * 0.98 : (i + 0.5) / 6) * (c.r - c.l - 72), c.t + c.h / 2)
        await new Promise((r) => setTimeout(r, 300))
        const gap = await page.eval<number>(`(() => { const p = ${PANEL}.find((e) => e.getBoundingClientRect().width > 0); const col = p.parentElement.getBoundingClientRect(); return col.left + col.width / 2 - p.getBoundingClientRect().right })()`)
        assert.ok(Math.abs(gap - 10) < 0.5, `${block} column ${i}: the panel ends ${gap} px left of its point`)
      }
    } finally {
      await page.close()
    }
  }
})

// only line and area cards clip: a bar card's panel that reaches past a narrow card is still drawn (tooltip-advanced's 180 px in a 300 px card)
test('a panel that reaches past a bar card is drawn there, not cut', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-uncut-'))
  const page = await open(dir, pageAt('shadcn.chart-tooltip-advanced', 'default', 250))
  try {
    const c = await page.eval<{ l: number; r: number; t: number; h: number }>(CARD)
    let most = 0
    for (let i = 0; i < 6; i++) {
      await page.hover(c.l + 36 + ((i + 0.5) / 6) * (c.r - c.l - 72), c.t + c.h / 2)
      await new Promise((r) => setTimeout(r, 300))
      // how far past a side of the card the open panel reaches, and whether it is what is painted there
      const at = await page.eval<{ past: number; drawn: boolean }>(`(() => { const card = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); const p = ${PANEL}.find((e) => e.getBoundingClientRect().width > 0); const b = p.getBoundingClientRect(); const left = card.left - b.left, right = b.right - card.right; const x = left > right ? card.left - 2 : card.right + 2; return { past: Math.max(left, right), drawn: p.contains(document.elementFromPoint(x, b.top + b.height / 2)) } })()`)
      if (at.past > 4) assert.ok(at.drawn, `column ${i}: the panel reaches ${at.past} px past the card and is cut`)
      most = Math.max(most, at.past)
    }
    assert.ok(most > 4, `no panel reaches past the card (${most} px): nothing was asked`)
  } finally {
    await page.close()
  }
})

// gap chart-legend-wraps: recharts gives the legend the height it measures and draws the plot shorter; the kit keeps one line's room, so a legend that wraps is drawn over the labels and the bars
test('gap chart-legend-wraps: five long series names on a phone card are drawn over the bars', { timeout: 300_000 }, async () => {
  // how far the legend's top is above the drawing's foot; only the drawing is wider than 100 px (the footer's icon is an svg too, and lies lower)
  const over = async (names: string[]) => {
    const data = [['Month', ...names].join(','), ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((m) => [m, ...[186, 80, 60, 40, 50].slice(0, names.length)].join(','))].join('\n')
    const dir = mkdtempSync(join(tmpdir(), 'chart-legend-'))
    const page = await open(dir, pageAt('shadcn.chart-bar-stacked', 'default', 292, data))
    try {
      return await page.eval<number>(`(() => { document.getAnimations().forEach((a) => a.finish()); const card = document.querySelector('main > div > :nth-child(1)'); const first = [...card.querySelectorAll('p')].find((e) => e.textContent === ${JSON.stringify(names[0])} && !e.closest('table, details') && e.getBoundingClientRect().width > 0).getBoundingClientRect(); const foot = [...card.querySelectorAll('svg[role=img]')].find((s) => s.getBoundingClientRect().width > 100).getBoundingClientRect().bottom; return foot - first.top })()`)
    } finally {
      await page.close()
    }
  }
  // the control: two short names stand on one line under the drawing
  const one = await over(['Desktop', 'Mobile'])
  assert.ok(one <= 0, `a one-line legend starts ${one} px above the drawing's foot: nothing is measured`)
  const five = await over(['Returning customers total', 'New customers this period', 'Email Marketing campaigns', 'Direct traffic visitors', 'Organic search results'])
  assert.ok(five > 20, `the legend starts ${five} px above the drawing's foot: the gap has closed or moved`)
})
