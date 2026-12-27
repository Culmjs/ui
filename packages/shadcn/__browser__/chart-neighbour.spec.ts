// A line or area of few rows reaches half a step past its plot with its invisible hover columns: 100 px at 2 rows. Its card clips them, so that a button in the card beside it takes a real click (CDP mouse input: a click from script would skip the hit test).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const block = (id: string, look: string, nid: string, width: number, data?: string): Node => {
  const r = insertBlock(registry, id, look, nid)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let n = r.root
  if (data) { const a = applySetting(registry, n, 'data', data); assert.ok(a.ok, a.ok ? '' : JSON.stringify(a)); n = a.root }
  return { ...n, style: { ...n.style, base: { ...n.style!.base, width: { n: width, unit: 'px' } } } }
}

const rows = (n: number, series = 1) => Array.from({ length: n }, (_, i) => [`2024-04-0${i + 1}`, ...Array.from({ length: series }, (_, k) => 100 + 40 * i + k)].join(',')).join('\n')
const CASES: [string, number, number][] = [['chart-area-default', 2, 1], ['chart-area-default', 3, 1], ['chart-line-dots', 2, 1]]

const OPEN = `[...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).length`

test('a button in the card beside a line or area of 2 or 3 rows takes the click', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-beside-'))
  const lost: string[] = []
  for (const [name, n, series] of CASES) {
    const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-blue')!)
    const top = site.pages[0].root
    top.style = { base: { padding: 24, gap: 16 } }
    top.children = [{ id: 'rw', kind: 'row', name: 'Row', slot: {}, style: { base: { gap: 16, align: 'center' } }, children: [block(`shadcn.${name}`, 'default', 'c1', 448, rows(n, series)), block('shadcn.card', 'with-action', 'k1', 380)] }]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    writeFileSync(join(dir, 'p.html'), compiled.html)
    const page = await openPage('about:blank', 1000, 700)
    try {
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 1500))
      // the neighbour's own buttons and links, at their left end, the end that is near the chart
      const targets = await page.eval<[string, number, number][]>(`(() => { const card = [...document.querySelectorAll('main > div > div > div')][1]; return [...card.querySelectorAll('button, a')].map((e) => { e.addEventListener('click', (v) => { v.preventDefault(); window.hits++ }); const q = e.getBoundingClientRect(); return [e.textContent.trim(), q.left + 4, q.top + q.height / 2] }) })()`)
      assert.ok(targets.length > 0, name)
      // closed: the pointer comes to the button and clicks. open: it rests on the chart's end column, nearest the neighbour, and the press lands on the button while that tooltip is still open
      const [cx, cy] = await page.eval<[number, number]>(`(() => { const q = document.querySelector('main > div > div > div').getBoundingClientRect(); return [q.right - 30, q.top + q.height / 2] })()`)
      for (const [label, x, y] of targets) for (const tip of ['closed', 'open'] as const) {
        await page.eval('window.hits = 0')
        if (tip === 'closed') await page.hover(x, y)
        else {
          await page.hover(cx, cy)
          await new Promise((r) => setTimeout(r, 250))
          assert.equal(await page.eval<number>(OPEN), 1, `${name}, ${n} rows: no tooltip open before the click`)
        }
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
        await new Promise((r) => setTimeout(r, 250))
        if ((await page.eval<number>('window.hits')) !== 1 || (await page.eval<number>(OPEN))) lost.push(`${name}, ${n} rows, tooltip ${tip}: ${label}`)
      }
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(lost, [])
})

// the clip is a layer of the card's state `clip`: nothing a reader does may switch it off. The interactive line and area cards draw no tooltip (no hover columns), so they hold no clip; their tab and Select are used here beside a clipped card
test('a clipped card stays clipped while its tooltip is open, after a tab and a Select change beside it, with reduced motion and without script', { timeout: 300_000 }, async () => {
  const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-blue')!)
  const top = site.pages[0].root
  top.style = { base: { padding: 24, gap: 16 } }
  top.children = [block('shadcn.chart-area-default', 'default', 'c1', 448, rows(2)), block('shadcn.chart-line-interactive', 'default', 'c2', 700), block('shadcn.chart-area-interactive', 'default', 'c3', 700)]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const dir = mkdtempSync(join(tmpdir(), 'chart-clip-'))
  writeFileSync(join(dir, 'p.html'), compiled.html)
  const clipped = `getComputedStyle(document.querySelector('main > div > :nth-child(1)')).overflow`
  for (const [motion, script] of [['no-preference', true], ['reduce', true], ['no-preference', false]] as const) {
    const at = `${motion}${script ? '' : ', no script'}`
    const page = await openPage('about:blank', 1280, 900)
    try {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: motion }] })
      await page.send('Emulation.setScriptExecutionDisabled', { value: !script })
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 1500))
      assert.equal(await page.eval(clipped), 'clip', at)
      if (!script) continue // the hover and the actions are script
      const [x, y] = await page.eval<[number, number]>(`(() => { const q = document.querySelector('main > div > :nth-child(1)').getBoundingClientRect(); return [q.right - 30, q.top + q.height / 2] })()`)
      await page.hover(x, y)
      await new Promise((r) => setTimeout(r, 300))
      assert.equal(await page.eval(OPEN), 1, `${at}: no tooltip over the chart`)
      assert.equal(await page.eval(clipped), 'clip', `${at}, tooltip open`)
      assert.equal(await page.eval(`[...document.querySelectorAll('main > div > :nth-child(n + 2) div')].filter((e) => getComputedStyle(e).minWidth === '128px').length`), 0, 'an interactive card draws tooltips now: clip it too')
      const tab = `[...document.querySelectorAll('[role=tab]')][1]`
      await page.eval(`${tab}.click()`)
      await new Promise((r) => setTimeout(r, 300))
      assert.equal(await page.eval(`${tab}.getAttribute('aria-selected')`), 'true', `${at}: the tab did not change`)
      assert.equal(await page.eval(clipped), 'clip', `${at}, after a tab change`)
      const labels = `[...document.querySelectorAll('main > div > :nth-child(3) p')].filter((e) => /^[A-Z][a-z]{2} \\d+$/.test(e.textContent) && e.getBoundingClientRect().width > 0)[0].textContent`
      const first = await page.eval(labels)
      await page.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent === 'Choose the days').click()`)
      await new Promise((r) => setTimeout(r, 250))
      await page.eval(`[...document.querySelectorAll(':popover-open button')].find((b) => b.textContent === 'Last 7 days').click()`)
      await new Promise((r) => setTimeout(r, 300))
      assert.notEqual(await page.eval(labels), first, `${at}: the Select did not change the days`)
      assert.equal(await page.eval(clipped), 'clip', `${at}, after a Select change`)
    } finally {
      await page.close()
    }
  }
})
