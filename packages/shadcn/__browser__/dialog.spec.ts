import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Look } from '@culmjs/core'
import ui from '../src/index.ts'
import { openPage, type Page } from '@culmjs/ui-base'

const LOOK: Look = {
  id: 'plain',
  name: 'Plain',
  family: 'Minimal',
  brand: '#2255aa',
  ink: '#111111',
  bg: '#ffffff',
  headingFont: 'sys:serif',
  bodyFont: 'sys:sans',
  corners: 4,
  dark: 'auto',
}

let dir: string
let page: Page

before(async () => {
  const registry = createRegistry()
  registry.use(ui)
  const r = insertBlock(registry, 'shadcn.dialog', 'default', 'd1')
  assert.ok(r.ok)
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), compiled.html) // the CSS and the one script are inline
  page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 390, 844)
})

after(async () => {
  await page?.close()
  await rm(dir, { recursive: true, force: true })
})

const state = () =>
  page.eval<{ open: boolean; modal: boolean; onTrigger: boolean; inDialog: boolean; scroll: number; client: number; right: number }>(`(() => {
    const d = document.querySelector('dialog'), de = document.documentElement
    return { open: d.open, modal: d.matches(':modal'), onTrigger: document.activeElement === document.querySelector('button[commandfor]'),
      inDialog: d.contains(document.activeElement),
      scroll: de.scrollWidth, client: de.clientWidth, right: d.getBoundingClientRect().right }
  })()`)

test('at 390 px a click opens the dialog, Escape closes it and focus returns to the trigger', async () => {
  assert.equal((await state()).open, false)
  const { x, y } = await page.eval<{ x: number; y: number }>(`(() => {
    const b = document.querySelector('button').getBoundingClientRect()
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  })()`)
  await page.click(x, y)
  const opened = await state()
  assert.ok(opened.open && opened.modal, 'the click did not open a modal dialog')
  assert.ok(opened.inDialog, 'focus is not inside the open dialog')
  assert.ok(opened.right <= 390, `the dialog overflows the viewport: right edge ${opened.right}`)
  assert.ok(opened.scroll <= opened.client, `horizontal scroll with the dialog open: ${opened.scroll} > ${opened.client}`)

  await page.key('Escape', 'Escape', 27)
  const closed = await state()
  assert.equal(closed.open, false, 'Escape did not close the dialog')
  assert.ok(closed.onTrigger, 'focus did not return to the trigger')
  assert.ok(closed.scroll <= closed.client, `horizontal scroll with the dialog closed: ${closed.scroll} > ${closed.client}`)
})

// shadcn's Radix dialog closes on a click outside it: core beta.10's `closedby: 'any'` on the dialog (a trusted click on the ::backdrop; a synthetic click() never light-dismisses).
test('a click outside the open dialog closes it and focus returns to the trigger', async () => {
  const b = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('button').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
  await page.click(b.x, b.y)
  assert.ok((await state()).open)
  await new Promise((r) => setTimeout(r, 400))
  await page.click(380, 830)
  const closed = await state()
  assert.equal(closed.open, false, 'a click outside did not close the dialog')
  assert.ok(closed.onTrigger, 'focus did not return to the trigger')
})

// The footer's buttons and the X are close commands: a trusted click on each closes the dialog and focus goes back to the trigger.
for (const [what, pick] of [['Cancel', `[...document.querySelectorAll('dialog button')].find((e) => e.textContent.trim() === 'Cancel')`], ['Save changes', `[...document.querySelectorAll('dialog button')].find((e) => e.textContent.trim() === 'Save changes')`], ['the close X', `document.querySelector('dialog > button')`]] as const)
  test(`a click on ${what} closes the dialog and focus returns to the trigger`, async () => {
    const trigger = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
    await page.click(trigger.x, trigger.y)
    assert.ok((await state()).open)
    await new Promise((r) => setTimeout(r, 400))
    const at = await page.eval<{ x: number; y: number }>(`(() => { const b = (${pick}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
    assert.ok(at.x > 0 && at.y > 0, `${what} is not drawn: ${JSON.stringify(at)}`)
    await page.click(at.x, at.y)
    const closed = await state()
    assert.equal(closed.open, false, `${what} did not close the dialog`)
    assert.ok(closed.onTrigger, 'focus did not return to the trigger')
  })
