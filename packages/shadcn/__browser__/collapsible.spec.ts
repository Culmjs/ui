import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'
import { openPage, pauseAnimations, type Page } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)

// Core's states runtime toggles the state: the page runs its scripts.
async function run(look: string, check: (page: Page) => Promise<void>) {
  const site = emptySite('Ada', LOOK)
  const r = insertBlock(registry, 'shadcn.collapsible', look, 'co1')
  assert.ok(r.ok)
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 800, 600)
  try {
    await check(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const content = (page: Page) => page.eval<{ display: string; opacity: string }>(`(() => { const c = getComputedStyle([...document.querySelectorAll('p, h4')].find((e) => e.textContent === '@stitches/react').parentElement); return { display: c.display, opacity: c.opacity } })()`)
const expanded = (page: Page) => page.eval<string>(`document.querySelector('button').getAttribute('aria-expanded')`)
const centre = (page: Page) => page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
/** The names the accessibility tree exposes: a node with display: none is not in it. */
const exposed = async (page: Page) => {
  const { nodes } = await page.send('Accessibility.getFullAXTree')
  return (nodes as { ignored?: boolean; name?: { value?: string } }[]).filter((n) => !n.ignored).map((n) => n.name?.value ?? '')
}
const press = async (page: Page, key: string, code: string, vk: number, text: string) => {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, text })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk })
}

test('closed: the first item shows, the content is display: none and out of the accessibility tree, the button is named Toggle and says aria-expanded false', async () => {
  await run('default', async (page) => {
    assert.equal((await content(page)).display, 'none')
    assert.equal(await expanded(page), 'false')
    const names = await exposed(page)
    assert.ok(names.includes('@radix-ui/primitives'), 'the first item is always there')
    assert.ok(!names.some((n) => n.includes('@stitches/react') || n.includes('@radix-ui/colors')), 'the content is hidden')
    assert.ok(names.includes('Toggle'), JSON.stringify(names))
  })
})

test('a click opens the content and sets aria-expanded true, a second click closes it', async () => {
  await run('default', async (page) => {
    const c = await centre(page)
    await page.click(c.x, c.y)
    assert.equal((await content(page)).display, 'flex')
    assert.equal(await expanded(page), 'true')
    assert.ok((await exposed(page)).some((n) => n.includes('@stitches/react')), 'open content is in the tree')
    await page.click(c.x, c.y)
    assert.equal((await content(page)).display, 'none')
    assert.equal(await expanded(page), 'false')
    assert.ok(!(await exposed(page)).some((n) => n.includes('@stitches/react')))
  })
})

// Review Focus 4
test('Enter and Space on the focused button toggle the content, and the closed content is out of the accessibility tree again', async () => {
  await run('default', async (page) => {
    await page.eval(`document.querySelector('button').focus()`)
    await press(page, 'Enter', 'Enter', 13, '\r')
    assert.equal((await content(page)).display, 'flex', 'Enter opens')
    assert.ok((await exposed(page)).some((n) => n.includes('@stitches/react')))
    await press(page, ' ', 'Space', 32, ' ')
    assert.equal((await content(page)).display, 'none', 'Space closes')
    assert.ok(!(await exposed(page)).some((n) => n.includes('@stitches/react')))
    await press(page, ' ', 'Space', 32, ' ')
    assert.equal((await content(page)).display, 'flex', 'Space opens')
  })
})

// Not in shadcn: its CollapsibleContent opens instantly. The owner's rule: what moves gets an animation.
test('the content fades in over 150 ms, ease out, when it opens; the still look opens at once', async () => {
  await run('default', async (page) => {
    assert.equal(await page.eval('document.getAnimations().filter((a) => a instanceof CSSAnimation).length'), 0)
    const c = await centre(page)
    await page.click(c.x, c.y)
    // the click also starts the button's own transition (a CSSTransition): the fade is the CSSAnimation, a css keyframe animation with no script behind it
    const a = await page.eval<{ name: string; duration: number; opacity: string[] }[]>(`document.getAnimations().filter((a) => a instanceof CSSAnimation).map((a) => ({ name: a.animationName, duration: a.effect.getTiming().duration, opacity: a.effect.getKeyframes().map((k) => k.opacity) }))`)
    assert.equal(a.length, 1, JSON.stringify(a))
    assert.deepEqual([a[0].duration, a[0].opacity], [150, ['0', '1']], JSON.stringify(a))
    await pauseAnimations(page, 0)
    assert.equal((await content(page)).opacity, '0')
    await pauseAnimations(page, 75)
    const mid = parseFloat((await content(page)).opacity)
    assert.ok(mid > 0.3 && mid < 1, `mid-fade opacity ${mid}`)
    await pauseAnimations(page, 150)
    assert.equal((await content(page)).opacity, '1')
  })
  await run('still', async (page) => {
    const c = await centre(page)
    await page.click(c.x, c.y)
    assert.equal(await page.eval('document.getAnimations().filter((a) => a instanceof CSSAnimation).length'), 0)
    assert.deepEqual(await content(page), { display: 'flex', opacity: '1' })
  })
})

test('the trigger button has the ghost button\'s 150 ms transition, so its hover fill eases', async () => {
  await run('default', async (page) => {
    const t = await page.eval<{ d: string; p: string }>(`(() => { const c = getComputedStyle(document.querySelector('button')); return { d: c.transitionDuration, p: c.transitionProperty } })()`)
    assert.deepEqual(t, { d: '0.15s', p: 'all' })
  })
})
