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

// Radix's AlertDialog ignores a click outside it and closes on Escape: the block sets no `closedBy`, and a modal dialog's default is `closerequest` (Escape only; probed in Chrome 159: no closedBy and `closerequest` behave the same). A trusted click on the ::backdrop, as a visitor's.
test('a click outside the open alert dialog leaves it open', async () => {
  const b = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('button').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
  await page.click(b.x, b.y)
  assert.ok((await state()).open)
  await new Promise((r) => setTimeout(r, 400))
  await page.click(380, 830)
  assert.equal((await state()).open, true, 'a click outside closed the alert dialog')
  await page.key('Escape', 'Escape', 27)
  const closed = await state()
  assert.equal(closed.open, false, 'Escape did not close the alert dialog')
  assert.ok(closed.onTrigger, 'focus did not return to the trigger')
})

// The alert dialog sets no closedBy. A modal dialog with no closedBy and one with `closerequest` must behave the same: both measured here (trusted input), so the kit can leave the attribute out (fewer bytes, and a browser without closedBy does the same).
test('a modal alert dialog with no closedBy and one with closerequest both close on Escape and stay open on a click outside', { timeout: 120_000 }, async () => {
  const registry = createRegistry()
  registry.use(ui)
  for (const closedBy of [undefined, 'closerequest'] as const) {
    const r = insertBlock(registry, 'shadcn.alert-dialog', 'default', 'ad1')
    assert.ok(r.ok)
    const panel = r.root.children!.find((n) => n.id.endsWith('.panel'))!
    assert.ok(!('closedBy' in panel.props!), 'the block itself sets none')
    if (closedBy) panel.props!.closedBy = closedBy
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok)
    assert.equal(/<dialog[^>]*closedby=/.test(compiled.html), !!closedBy, `closedby attribute written: ${closedBy}`)
    const p = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 1280, 800)
    try {
      const open = () => p.eval<boolean>(`document.querySelector('dialog').open`)
      const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('button').getBoundingClientRect(); return { x: r.x + 5, y: r.y + 5 } })()`)
      await p.click(b.x, b.y)
      await new Promise((r) => setTimeout(r, 400))
      assert.ok(await open(), `${closedBy}: opened`)
      await p.click(40, 780)
      await new Promise((r) => setTimeout(r, 400))
      assert.ok(await open(), `${closedBy}: a click outside left it open`)
      await p.key('Escape', 'Escape', 27)
      await new Promise((r) => setTimeout(r, 400))
      assert.ok(!(await open()), `${closedBy}: Escape closed it`)
    } finally {
      await p.close()
    }
  }
})
