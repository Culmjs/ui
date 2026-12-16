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
  const r = insertBlock(registry, 'shadcn.alert-dialog', 'default', 'ad1')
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

test('at 390 px a click opens the alert dialog, Escape closes it and focus returns to the trigger', async () => {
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

// Cancel is a close command: a click on it closes the dialog and focus goes back to the trigger.
test('a click on Cancel closes the alert dialog and focus returns to the trigger', async () => {
  const trigger = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await page.click(trigger.x, trigger.y)
  assert.ok((await state()).open)
  const cancel = await page.eval<{ x: number; y: number }>(`(() => { const b = [...document.querySelectorAll('dialog button')].find((e) => e.textContent === 'Cancel').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await page.click(cancel.x, cancel.y)
  const closed = await state()
  assert.equal(closed.open, false, 'Cancel did not close the dialog')
  assert.ok(closed.onTrigger, 'focus did not return to the trigger')
})
