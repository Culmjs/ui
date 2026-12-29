// shadcn.chart (the `chart` component page): the pointer over each month reads that month and its own values, in every look with a tooltip, on a left-to-right page and on a right-to-left one (where the months run from the right).
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, retryUntil, serveDir } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const theme = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const VALUES = [[186, 80], [305, 200], [237, 120], [73, 190], [209, 130], [214, 140]]
const EN = ['January', 'February', 'March', 'April', 'May', 'June']
const AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو']
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** A file holding a page with one look of a chart block, or nothing where the look has no hover columns. */
function chartPage(id: string, look: string, dir: 'ltr' | 'rtl'): string | undefined {
  const site = emptySite('Ada', theme)
  if (dir === 'rtl') site.languages = [{ code: 'ar', dir: 'rtl' }]
  const r = insertBlock(registry, id, look, 'c1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  if (!JSON.stringify(r.root).includes('"Hover columns"')) return
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry, ...(dir === 'rtl' ? { lang: 'ar' } : {}) })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const file = join(mkdtempSync(join(tmpdir(), 'chart-page-hover-')), 'p.html')
  writeFileSync(file, compiled.html)
  return pathToFileURL(file).href
}

/**
 * The pointer high in the plot, where a panel stands, from the last column to the first and back: the column it is over is the one that is open,
 * whatever panel lies there. With `inside`, the open panel stays inside the plot.
 */
async function walk(page: Awaited<ReturnType<typeof openPage>>, inside: boolean, what: string) {
  const cols = await page.eval<{ x: number; y: number; left: number; right: number }[]>(`(() => { const all = [...document.querySelectorAll('[data-s-hv]')]; all[0].parentElement.scrollIntoView({ block: 'center' }); return all.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height * 0.55, left: b.left, right: b.right } }) })()`)
  const last = cols.length - 1
  const order = [...cols.keys()]
  // a long series: every third column is enough to cross every panel
  const some = order.filter((i) => cols.length <= 12 || i % 3 === 0 || i === last)
  for (const i of [...[...some].reverse(), ...some]) {
    const c = cols[i]
    await page.hover(Math.max(1, c.x), c.y)
    const got = await retryUntil(async () => {
      const v = await page.eval<{ on: number[]; panel: number[] }>(`(() => { const all = [...document.querySelectorAll('[data-s-hv]')]; const on = all.flatMap((e, i) => e.getAttribute('data-s-hv') === 'on' ? [i] : []); const t = on.length && [...all[on[0]].querySelectorAll('p')][0]; let p = t; while (p && getComputedStyle(p).borderTopWidth === '0px') p = p.parentElement; const r = p?.getBoundingClientRect(); return { on, panel: r ? [r.left, r.right] : [] } })()`)
      assert.deepEqual(v.on, [i], `${what}: pointer over column ${i}`)
      return v
    }, Date.now() + 3000, 50)
    if (inside) {
      const plot = [Math.min(...cols.map((x) => x.left)), Math.max(...cols.map((x) => x.right))]
      assert.ok(got.panel[0] >= plot[0] - 1 && got.panel[1] <= plot[1] + 1, `${what}: column ${i}'s panel ${got.panel} in the plot ${plot}`)
    }
  }
}

for (const width of [1280, 390])
  for (const dir of ['ltr', 'rtl'] as const)
    test(`every chart with hover columns, ${width} px, ${dir} page: the column under the pointer is the open one`, { timeout: 900_000 }, async () => {
      const page = await openPage('about:blank', width, 900)
      try {
        let seen = 0
        // shadcn.chart's looks, and each bar, line and area demo (a right-to-left page is for shadcn.chart's `rtl` look: the others are gap chart-rtl)
        const blocks = dir === 'rtl' || width === 1280 ? [{ id: 'shadcn.chart', looks: ['rtl'] }] : ui.blocks!.filter((b) => /^shadcn\.chart(-(bar|line|area)-|$)/.test(b.id)).map((b) => ({ id: b.id, looks: b.looks.map((l) => l.id) }))
        for (const b of blocks)
          for (const look of b.looks) {
            const url = chartPage(b.id, look, dir)
            if (!url) continue
            await page.send('Page.navigate', { url })
            await retryUntil(async () => assert.ok(await page.eval(`document.readyState === 'complete' && !!document.querySelector('[data-s-hv]')`)), Date.now() + 10_000, 50)
            await walk(page, look === 'rtl', `${b.id} ${look}`)
            seen++
          }
        assert.ok(seen >= (blocks.length > 1 ? 20 : 1), `${seen} charts`)
      } finally {
        await page.close()
      }
    })

for (const look of ['tooltip', 'legend', 'rtl'])
  for (const dir of ['ltr', 'rtl'] as const)
    test(`shadcn.chart ${look}, ${dir} page: each month's tooltip is that month's`, { timeout: 180_000 }, async () => {
      const url = chartPage('shadcn.chart', look, dir)!
      const page = await openPage('about:blank', 1280, 900)
      try {
        await page.send('Page.navigate', { url })
        await sleep(700)
        const cols = await page.eval<{ x: number; y: number }[]>(`[...document.querySelectorAll('[data-s-hv]')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })`)
        assert.equal(cols.length, 6)
        const names = look === 'rtl' ? AR : EN
        for (let i = 0; i < 6; i++) {
          // month i is the i-th from the page's start
          const p = [...cols].sort((a, b) => (dir === 'rtl' ? b.x - a.x : a.x - b.x))[i]
          await page.hover(p.x, p.y)
          await sleep(350)
          const got = await page.eval<{ text: string; label: string }>(`(() => { const on = [...document.querySelectorAll('[data-s-hv="on"]')]; const x = on[0].getBoundingClientRect(); const label = [...document.querySelectorAll('main p, main span')].filter((e) => !e.closest('[data-s-hv]') && e.textContent.length > 1 && e.getBoundingClientRect().width > 0 && Math.abs((e.getBoundingClientRect().left + e.getBoundingClientRect().right) / 2 - (x.left + x.right) / 2) < 8).map((e) => e.textContent)[0] ?? ''; return { text: on.map((c) => c.innerText.replace(/\\s+/g, ' ')).join(' / '), label } })()`)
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

test('a hit box is a bare box inside its column: what stands under the chart still takes its click, and culm check takes none for a control', { timeout: 300_000 }, async () => {
  const chart = insertBlock(registry, 'shadcn.chart', 'tooltip', 'c1')
  const button = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(chart.ok && button.ok)
  const site = await blocksSite([chart.root, button.root] as never)
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn'], out: 'dist', limits: { css: false } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const check = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8' })
  assert.doesNotMatch(check.stdout + check.stderr, /\.hx\d/, 'no finding names a hit box')
  const server = await serveDir(join(site, 'dist'))
  const page = await openPage('about:blank', 390, 900)
  try {
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await retryUntil(async () => assert.ok(await page.eval(`!!document.querySelector('[data-s-hv]')`)), Date.now() + 10_000, 50)
    const bare = await page.eval<string[]>(`[...document.querySelectorAll('[data-s-hv]')].map((c) => { const h = c.lastElementChild, a = c.getBoundingClientRect(), b = h.getBoundingClientRect(); return [...h.attributes].map((x) => x.name).join() + ' ' + h.childElementCount + ' ' + (b.left >= a.left - 0.5 && b.right <= a.right + 0.5 && b.top >= a.top - 0.5 && b.bottom <= a.bottom + 0.5) })`)
    assert.deepEqual(bare, Array(6).fill('class 0 true'))
    const [x, y] = await page.eval<number[]>(`(() => { const b = [...document.querySelectorAll('main button')].at(-1); b.scrollIntoView({ block: 'end' }); window.pressed = 0; b.addEventListener('click', () => window.pressed++); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
    await page.click(x, y)
    await retryUntil(async () => assert.equal(await page.eval('window.pressed'), 1), Date.now() + 3000, 50)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
