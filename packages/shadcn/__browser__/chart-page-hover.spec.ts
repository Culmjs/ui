// shadcn.chart (the `chart` component page): the pointer over each month reads that month and its own values, in every look with a tooltip, on a left-to-right page and on a right-to-left one (where the months run from the right).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const theme = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const VALUES = [[186, 80], [305, 200], [237, 120], [73, 190], [209, 130], [214, 140]]
const EN = ['January', 'February', 'March', 'April', 'May', 'June']
const AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو']
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

for (const look of ['tooltip', 'legend', 'rtl'])
  for (const dir of ['ltr', 'rtl'] as const)
    test(`shadcn.chart ${look}, ${dir} page: each month's tooltip is that month's`, { timeout: 180_000 }, async () => {
      const site = emptySite('Ada', theme)
      if (dir === 'rtl') site.languages = [{ code: 'ar', dir: 'rtl' }]
      const r = insertBlock(registry, 'shadcn.chart', look, 'c1')
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      site.pages[0].root.children = [r.root]
      const compiled = compilePage(site, 'home', { registry, ...(dir === 'rtl' ? { lang: 'ar' } : {}) })
      assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
      const file = join(mkdtempSync(join(tmpdir(), 'chart-page-hover-')), 'p.html')
      writeFileSync(file, compiled.html)
      const page = await openPage('about:blank', 1280, 900)
      try {
        await page.send('Page.navigate', { url: pathToFileURL(file).href })
        await sleep(700)
        const cols = await page.eval<{ x: number; y: number }[]>(`[...document.querySelectorAll('[data-s-hv]')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })`)
        assert.equal(cols.length, 6)
        const names = look === 'rtl' ? AR : EN
        for (let i = 0; i < 6; i++) {
          // month i is the i-th from the page's start
          const p = [...cols].sort((a, b) => (dir === 'rtl' ? b.x - a.x : a.x - b.x))[i]
          await page.hover(p.x, p.y)
          await sleep(350)
          const got = await page.eval<{ text: string; label: string }>(`(() => { const on = [...document.querySelectorAll('[data-s-hv="on"]')]; const x = on[0].getBoundingClientRect(); const label = [...document.querySelectorAll('main p, main span')].filter((e) => !e.closest('[data-s-hv]') && e.textContent.length > 1 && e.getBoundingClientRect().width > 0 && Math.abs((e.getBoundingClientRect().left + e.getBoundingClientRect().right) / 2 - (x.left + x.right) / 2) < 8).map((e) => e.textContent)[0] ?? ''; return { text: on.map((c) => c.lastElementChild.innerText.replace(/\\s+/g, ' ')).join(' / '), label } })()`)
          const [a, b] = VALUES[i]
          assert.equal(got.text.replace(/\s+/g, ' ').trim(), `${names[i]} ${look === 'rtl' ? 'سطح المكتب' : 'Desktop'} ${a} ${look === 'rtl' ? 'الجوال' : 'Mobile'} ${b}`, `column ${i}`)
          assert.ok(names[i].startsWith(got.label) && got.label, `the label under column ${i} is "${got.label}"`)
          // the column's own two bars: tallest in the order of its values
          const bars = await page.eval<number[]>(`(() => { const x = document.querySelector('[data-s-hv="on"]').getBoundingClientRect(); return [...document.querySelectorAll('main div')].filter((e) => !e.children.length && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && e.getBoundingClientRect().height > 20 && e.getBoundingClientRect().left >= x.left && e.getBoundingClientRect().right <= x.right && !e.closest('[data-s-hv]')).map((e) => ({ x: e.getBoundingClientRect().x, h: e.getBoundingClientRect().height })).sort((a, b) => a.x - b.x).map((e) => e.h) })()`)
          // the `rtl` look writes each pair for a right-to-left page, so on a left-to-right one the second series stands first
          if (look === 'rtl' && dir === 'ltr') bars.reverse()
          if (bars.length) assert.ok(Math.abs(bars[0] / bars[1] - a / b) < 0.05, `column ${i}: bars ${bars} for ${a}, ${b}`)
          else assert.ok(look !== 'rtl', `column ${i}: no bar boxes`)
        }
      } finally {
        await page.close()
      }
    })
