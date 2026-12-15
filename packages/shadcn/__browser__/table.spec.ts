import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK, wideTable } from '../__tests__/fixture.ts'
import { openPage, type Page } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)

async function withPage(children: Node[], width: number, run: (page: Page) => Promise<void>) {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = children
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, width, 844)
  try {
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

// The body-row cell text r1c0t of a block inserted with id tb1, found by id.
const bodyCell = (root: Node): Node => {
  const find = (n: Node): Node | undefined => (n.id === 'tb1.r1c0t' ? n : n.children?.map(find).find(Boolean))
  const cell = find(root)
  assert.equal(cell?.kind, 'text')
  return cell!
}

const measure = (page: Page) =>
  page.eval<{ doc: number; wrapScroll: number; wrapClient: number; table: number }>(`(() => {
    const t = document.querySelector('table'), w = t.parentElement
    return { doc: document.documentElement.scrollWidth, wrapScroll: w.scrollWidth, wrapClient: w.clientWidth, table: t.getBoundingClientRect().width }
  })()`)

test('at 390 px the 8-cell table of long words scrolls inside its wrapper and the page does not scroll sideways', async () => {
  await withPage([wideTable()], 390, async (page) => {
    const m = await measure(page)
    assert.ok(m.doc <= 390, JSON.stringify(m))
    assert.ok(m.table > 390, `the table is wider than the phone: ${JSON.stringify(m)}`)
    assert.ok(m.wrapScroll > m.wrapClient, JSON.stringify(m))
  })
})

// .s-site clips overflow-x, so the document's scrollWidth stays 390 whatever the table does: the table's own width and the wrapper are the real measure.
test('without its wrapper the same wide table is wider than the phone and sticks out of the page (the guard above measures something)', async () => {
  const wide = wideTable()
  wide.style!.base!.overflow = 'visible'
  await withPage([wide], 390, async (page) => {
    const m = await measure(page)
    assert.ok(m.table > 390, JSON.stringify(m))
  })
})

test('with scroll set to fit the wide table wraps its words to the screen: no sideways scroll anywhere', async () => {
  const wide = wideTable()
  wide.style!.base!.overflow = 'visible'
  delete wide.children![0].style!.base!.nowrap
  await withPage([wide], 390, async (page) => {
    const m = await measure(page)
    assert.ok(m.doc <= 390 && m.table <= 390, JSON.stringify(m))
  })
})

test('the simple look needs no scrolling at 390 px, its rows draw the line border but the last, and its cells are shadcn\'s', async () => {
  const r = insertBlock(registry, 'shadcn.table', 'simple', 'tb1')
  assert.ok(r.ok)
  await withPage([r.root], 390, async (page) => {
    const m = await measure(page)
    assert.ok(m.doc <= 390 && m.wrapScroll <= m.wrapClient, JSON.stringify(m))
    const rows = await page.eval<string[]>(`[...document.querySelectorAll('tr')].map((r) => { const s = getComputedStyle(r); return s.borderBottomWidth + ' ' + s.borderBottomStyle })`)
    assert.deepEqual(rows, ['1px solid', '1px solid', '1px solid', '0px none'])
    const cells = await page.eval<string[]>(`[...document.querySelectorAll('tr:first-child th, tr:last-child td')].map((c) => { const s = getComputedStyle(c); return s.paddingTop + ' ' + s.paddingLeft + ' ' + s.fontWeight + ' ' + s.textAlign + ' ' + s.whiteSpace })`)
    assert.deepEqual(cells.slice(0, 4), ['0px 8px 500 start nowrap', '0px 8px 500 start nowrap', '0px 8px 500 start nowrap', '0px 8px 500 end nowrap'])
    assert.deepEqual(cells.slice(4), ['8px 8px 500 start nowrap', '8px 8px 400 start nowrap', '8px 8px 400 start nowrap', '8px 8px 400 end nowrap'])
  })
})

test('toggling scroll through the setting: fit wraps the wide table to the phone, scroll makes the wrapper scroll again', async () => {
  const r = insertBlock(registry, 'shadcn.table', 'simple', 'tb1')
  assert.ok(r.ok)
  // the simple look at 390 needs no scroll either way; give a cell a long sentence so the setting has something to do
  const cell = bodyCell(r.root)
  cell.props = { ...cell.props, runs: [{ text: SENTENCE }] }
  const fit = applySetting(registry, r.root, 'scroll', 'fit')
  assert.ok(fit.ok)
  await withPage([fit.root], 390, async (page) => {
    const m = await measure(page)
    assert.ok(m.wrapScroll <= m.wrapClient && m.table <= 390, JSON.stringify(m))
  })
  const back = applySetting(registry, fit.root, 'scroll', 'scroll')
  assert.ok(back.ok)
  await withPage([back.root], 390, async (page) => {
    const m = await measure(page)
    assert.ok(m.wrapScroll > m.wrapClient, JSON.stringify(m))
  })
})

// About 190 characters of ordinary words in one body cell
const SENTENCE = 'This plan covers every seat in the team, including contractors and guests, with shared billing, one invoice a month, priority support by email and chat, and a review of usage every quarter.'

test('a long sentence in a body cell does not wrap (shadcn\'s whitespace-nowrap): the wrapper scrolls at 1280 px and at 390 px; with scroll set to fit it wraps between words and does not', async () => {
  const r = insertBlock(registry, 'shadcn.table', 'simple', 'tb1')
  assert.ok(r.ok)
  const cell = bodyCell(r.root)
  cell.props = { ...cell.props, runs: [{ text: SENTENCE }] }
  assert.ok(SENTENCE.length >= 180)
  const fit = applySetting(registry, r.root, 'scroll', 'fit')
  assert.ok(fit.ok)
  for (const width of [1280, 390]) {
    await withPage([r.root], width, async (page) => {
      const m = await measure(page)
      assert.ok(m.wrapScroll > m.wrapClient, `${width}: ${JSON.stringify(m)}`)
    })
  }
  await withPage([fit.root], 1280, async (page) => {
    const m = await measure(page)
    assert.ok(m.wrapScroll <= m.wrapClient, JSON.stringify(m))
    const h = await page.eval<number>(`document.querySelectorAll('tr')[1].querySelector('td').getBoundingClientRect().height`)
    assert.ok(h > 8 + 8 + 20 * 1.5, `the cell wraps onto several lines: ${h}`)
  })
})
