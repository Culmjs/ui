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
const CASES: [string, number, number][] = [['chart-area-default', 2, 1], ['chart-area-default', 3, 1], ['chart-line-dots', 2, 1], ['chart-line-interactive', 2, 2], ['chart-area-interactive', 2, 2]]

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
      for (const [label, x, y] of targets) {
        await page.eval('window.hits = 0')
        await page.hover(x, y)
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
        await new Promise((r) => setTimeout(r, 250))
        const open = await page.eval<number>(`[...document.querySelectorAll('main div')].filter((e) => getComputedStyle(e).minWidth === '128px' && e.getBoundingClientRect().width > 0).length`)
        if ((await page.eval<number>('window.hits')) !== 1 || open) lost.push(`${name}, ${n} rows: ${label}`)
      }
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(lost, [])
})
