// The hover tooltip of the charts (round 3, I10), in the shared code (chart-tooltip.ts `hoverLayer`): a state per chart up to 15 points (one panel open at a time, the `defaultIndex` one at rest), a state per point from 16 to 30, none over that (a named gap: the 90-point demos). Core states, no script of ours; the pointer by `hover`. Keyboard focus is a named gap (`chart-keyboard`).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { pageAt } from './chart-widths.ts'

const rows = (n: number) => Array.from({ length: n }, (_, i) => `D${i + 1},${100 + i * 3}`).join('\n')
/** The panels showing: elements as wide as a tooltip (min-width 8rem) with a shadow, their words. */
const SHOWING = `JSON.stringify([...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).map((e) => e.textContent))`

async function withChart(block: string, data: string | undefined, run: (hover: (i: number, n: number, margin: number, mode: 'points' | 'bands') => Promise<void>, showing: () => Promise<string[]>, away: () => Promise<void>) => Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), 'chart-hover-'))
  writeFileSync(join(dir, 'p.html'), pageAt(block, 'default', 398, data))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 700))
    const box = await page.eval<{ l: number; w: number; t: number; h: number }>(`(() => { const c = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); const s = [...document.querySelectorAll('main svg')].find((s) => s.getBoundingClientRect().width > 100).getBoundingClientRect(); return { l: c.left + 25, w: c.width - 50, t: s.top, h: s.height } })()`)
    await run(
      async (i, n, m, mode) => { await page.hover(box.l + m + ((mode === 'points' ? (i / Math.max(1, n - 1)) * 0.98 + 0.01 : (i + 0.5) / n)) * (box.w - 2 * m), box.t + box.h / 2); await new Promise((r) => setTimeout(r, 350)) },
      async () => {
        // review I10: an open panel is on the screen, and inside the card
        const r = JSON.parse(await page.eval<string>(`JSON.stringify([...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).map((e) => { const b = e.getBoundingClientRect(); const c = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); return { l: b.left - c.left, r: c.right - b.right, vl: b.left, vr: innerWidth - b.right } }))`)) as { l: number; r: number; vl: number; vr: number }[]
        for (const p of r) assert.ok(p.l >= -0.5 && p.r >= -0.5 && p.vl >= 0 && p.vr >= 0, `a tooltip is outside its card or the screen: ${JSON.stringify(p)}`)
        return JSON.parse(await page.eval<string>(SHOWING)) as string[]
      },
      async () => { await page.hover(5, 5); await new Promise((r) => setTimeout(r, 350)) },
    )
  } finally {
    await page.close()
  }
}

test('tooltip-default: the defaultIndex tooltip is open at rest; the pointer moves it; leaving brings it back', { timeout: 120_000 }, async () => {
  await withChart('shadcn.chart-tooltip-default', undefined, async (hover, showing, away) => {
    const rest = await showing()
    assert.equal(rest.length, 1)
    assert.match(rest[0], /2024-07-15.*Running.*380.*Swimming.*420/, 'Monday (index 1) is open')
    await hover(3, 6, 5, 'bands')
    const moved = await showing()
    assert.equal(moved.length, 1, 'one tooltip at a time')
    assert.match(moved[0], /2024-07-17.*Running.*140.*Swimming.*550/)
    await away()
    assert.match((await showing())[0], /2024-07-15/)
  })
})

// round 6: the three tooltip demos (the tooltip-default chart with another content): each has its defaultIndex tooltip at rest, the pointer moves it, leaving brings it back, and the content is the demo's own (icons, a formatter with a unit, a formatter with a total)
test('tooltip-icons, -formatter and -advanced: the default tooltip at rest, the pointer moves it, each with its own content', { timeout: 240_000 }, async () => {
  for (const [block, rest, moved] of [
    ['shadcn.chart-tooltip-icons', /^Running380Swimming420$/, /^Running140Swimming550$/],
    ['shadcn.chart-tooltip-formatter', /^Running380kcalSwimming420kcal$/, /^Running140kcalSwimming550kcal$/],
    ['shadcn.chart-tooltip-advanced', /^Running380kcalSwimming420kcalTotal800kcal$/, /^Running140kcalSwimming550kcalTotal690kcal$/],
  ] as const) {
    await withChart(block, undefined, async (hover, showing, away) => {
      const r = await showing()
      assert.equal(r.length, 1, `${block}: one tooltip at rest`)
      assert.match(r[0], rest, block)
      await hover(3, 6, 5, 'bands')
      const m = await showing()
      assert.equal(m.length, 1, `${block}: one tooltip at a time`)
      assert.match(m[0], moved, block)
      await away()
      assert.match((await showing())[0], rest, `${block}: back at rest`)
    })
  }
})

test('area: no tooltip at rest, the one of the column under the pointer on hover', { timeout: 120_000 }, async () => {
  await withChart('shadcn.chart-area-default', undefined, async (hover, showing, away) => {
    assert.deepEqual(await showing(), [])
    await hover(4, 6, 12, 'points')
    const s = await showing()
    assert.equal(s.length, 1)
    assert.match(s[0], /May.*Desktop.*209/)
    await away()
    assert.deepEqual(await showing(), [])
  })
})

test('a chart of 20 points (a state per point) and of 30 points hovers; 31 has no hover (a named gap)', { timeout: 120_000 }, async () => {
  for (const [n, hovers] of [[20, true], [30, true], [31, false]] as const) {
    await withChart('shadcn.chart-area-default', rows(n), async (hover, showing, away) => {
      assert.deepEqual(await showing(), [])
      await hover(Math.floor(n / 2), n, 12, 'points')
      const s = await showing()
      if (hovers) { assert.equal(s.length, 1, `${n} points`); assert.match(s[0], new RegExp(`^D${Math.floor(n / 2) + 1}(?!\\d)`)) } else assert.deepEqual(s, [], `${n} points: no hover`)
      await away()
      assert.deepEqual(await showing(), [])
    })
  }
})

// one new chart of each kind that has a hover (round 5): each opens the tooltip of the point under the pointer and closes it on leaving
test('new charts: a stacked area, a legend bar, a bar of colours, a curve and a negative bar open their point\'s tooltip', { timeout: 300_000 }, async () => {
  const cases: [string, number, number, number, 'points' | 'bands', RegExp][] = [
    ['shadcn.chart-area-stacked', 6, 12, 2, 'points', /Mobile.*120.*Desktop.*237/],
    ['shadcn.chart-bar-stacked', 6, 5, 3, 'bands', /Desktop.*73.*Mobile.*190/],
    ['shadcn.chart-bar-active', 5, 5, 2, 'bands', /275/],
    ['shadcn.chart-line-multiple', 6, 12, 4, 'points', /May.*Desktop.*209.*Mobile.*130/],
    ['shadcn.chart-bar-negative', 6, 5, 2, 'bands', /-207/],
    ['shadcn.chart-line-dots-colors', 5, 24, 1, 'points', /200/],
    ['shadcn.chart-area-icons', 6, 12, 2, 'points', /Mobile.*120.*Desktop.*237/],
    ['shadcn.chart-line-dots-custom', 6, 12, 2, 'points', /237/],
  ]
  for (const [block, n, margin, i, mode, re] of cases) {
    await withChart(block, undefined, async (hover, showing, away) => {
      await hover(i, n, margin, mode)
      const s = await showing()
      assert.equal(s.length, 1, `${block}: one tooltip`)
      assert.match(s[0], re, block)
      await away()
      assert.deepEqual(await showing(), [], `${block}: closed`)
    })
  }
})

test.todo('gap chart-hover-long: the 90-point interactive demos (bar-interactive and line-interactive built) have no hover tooltip on a bar or a point: a panel for each of 91 points is a css class of its own, and the card is 10.4 KB of css already, of the page\'s 16,000 B; every number is in the data table and the guide says so. Core ask: a hover that picks a value and a bound text, one shared panel')
