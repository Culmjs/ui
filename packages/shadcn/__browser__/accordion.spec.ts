import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'
import { openPage, type Page } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)

// The page is opened with its scripts off: nothing here may need one.
async function withAccordion(run: (page: Page) => Promise<void>, groups: string[] = ['faq']) {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = groups.map((g, i) => {
    const r = insertBlock(registry, 'shadcn.accordion', 'faq', `ac${i + 1}`)
    assert.ok(r.ok)
    const s = applySetting(registry, r.root, 'group', g)
    assert.ok(s.ok)
    return s.root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 800, 600)
  try {
    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const opens = (page: Page) => page.eval<boolean[]>(`[...document.querySelectorAll('details')].map((d) => d.open)`)
const summaryCentre = (page: Page, n: number) =>
  page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelectorAll('summary')[${n}].getBoundingClientRect(); return { x: b.left + 20, y: b.top + b.height / 2 } })()`)

test('with scripts off, clicking a summary opens it and opening another closes the first (the shared name)', async () => {
  await withAccordion(async (page) => {
    assert.deepEqual(await opens(page), [false, false, false])
    let c = await summaryCentre(page, 0)
    await page.click(c.x, c.y)
    assert.deepEqual(await opens(page), [true, false, false])
    c = await summaryCentre(page, 1)
    await page.click(c.x, c.y)
    assert.deepEqual(await opens(page), [false, true, false])
  })
})

test('with scripts off, Space on a focused summary opens it and closes the one that was open', async () => {
  await withAccordion(async (page) => {
    for (const n of [0, 1]) {
      await page.eval(`document.querySelectorAll('summary')[${n}].focus()`)
      // a key press that types a character: keyDown with text, then keyUp (Chrome activates a summary on the Space keyup)
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 })
      assert.deepEqual(await opens(page), [n === 0, n === 1, false], `after Space on summary ${n + 1}`)
    }
  })
})

test('two accordions with different groups: opening an item in the second leaves the first one\'s open item open; one group closes across both', async () => {
  const click = async (page: Page, n: number) => {
    const c = await summaryCentre(page, n)
    await page.click(c.x, c.y)
  }
  await withAccordion(async (page) => {
    await click(page, 0)
    await click(page, 3)
    assert.deepEqual(await opens(page), [true, false, false, true, false, false])
  }, ['faq', 'pricing'])
  await withAccordion(async (page) => {
    await click(page, 0)
    await click(page, 3)
    assert.deepEqual(await opens(page), [false, false, false, true, false, false])
  }, ['faq', 'faq'])
})
