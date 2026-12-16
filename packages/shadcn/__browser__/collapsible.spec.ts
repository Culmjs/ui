import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'
import { openPage } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)

// The guide says it starts closed and opens on a click or Space on the heading: both with scripts off.
async function run(check: (page: Awaited<ReturnType<typeof openPage>>) => Promise<void>) {
  const site = emptySite('Ada', LOOK)
  const r = insertBlock(registry, 'shadcn.collapsible', 'default', 'co1')
  assert.ok(r.ok)
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 800, 600)
  try {
    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await check(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const open = (page: Awaited<ReturnType<typeof openPage>>) => page.eval<boolean>(`document.querySelector('details').open`)

test('with scripts off the collapsible starts closed and a click on the heading opens it and a second click closes it', async () => {
  await run(async (page) => {
    assert.equal(await open(page), false)
    const c = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('summary').getBoundingClientRect(); return { x: b.left + 20, y: b.top + b.height / 2 } })()`)
    await page.click(c.x, c.y)
    assert.equal(await open(page), true)
    await page.click(c.x, c.y)
    assert.equal(await open(page), false)
  })
})

test('with scripts off Space on the focused heading opens it', async () => {
  await run(async (page) => {
    await page.eval(`document.querySelector('summary').focus()`)
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' })
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 })
    assert.equal(await open(page), true)
  })
})
