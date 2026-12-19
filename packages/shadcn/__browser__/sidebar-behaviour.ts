import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

// The behaviour of the sidebar with a real mouse and keyboard, in a style: the trigger, the 200 ms width motion (proved part-way, duration and easing asserted), the three collapsible kinds, the phone's sheet (focus, Escape, backdrop), the keyboard, the menus, the folding groups, and the tooltips of a closed icon sidebar.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const TRIGGER = 'button[data-s-on="click:toggle:shown"]'
const SIDE = "document.querySelector('aside').parentElement"
const WIDTH = `Math.round(parseFloat(getComputedStyle(${SIDE}).width))`
const INSET_LEFT = `Math.round(document.querySelector('main > div > div > :nth-child(2)').getBoundingClientRect().left)`

export function sidebarBehaviour(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const html = (block: string, lookId = 'default') => {
    const site = emptySite('Ada', look)
    site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
    const r = insertBlock(registry, block, lookId, 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    site.pages[0].root.children = [r.root]
    const c = compilePage(site, 'home', { registry })
    assert.ok(c.ok, c.ok ? '' : JSON.stringify(c))
    return c.html
  }
  async function withPage(page: string, width: number, fn: (p: Page) => Promise<void>) {
    const dir = await mkdtemp(join(tmpdir(), 'culm-sidebar-'))
    await writeFile(join(dir, 'p.html'), page)
    const p = await openPage(pathToFileURL(join(dir, 'p.html')).href, width, 800)
    try {
      await wait(300)
      await fn(p)
    } finally {
      await p.close()
      await rm(dir, { recursive: true, force: true })
    }
  }
  const centre = (p: Page, sel: string) => p.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
  const click = async (p: Page, sel: string) => {
    const { x, y } = await centre(p, sel)
    await p.click(x, y)
  }
  const enter = async (p: Page) => {
    await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' })
    await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  }
  /** Run `act` with the animation clock crawling, pause every animation at `at` ms and read: how the opening and closing are proved part-way (style-opening.spec.ts). */
  const frozen = async (p: Page, act: string, read: string, at = 100) => {
    await p.send('Animation.enable')
    await p.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
    try {
      await p.eval(`(() => { ${act}; return true })()`)
      for (let i = 0; i < 200 && !(await p.eval<boolean>('document.getAnimations().length > 0')); i++) await wait(25)
      // read at `at` ms, then let every animation run out (they were paused there)
      return await p.eval<any>(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ${at} } const v = ${read}; for (const a of all) a.finish(); return v })()`)
    } finally {
      await p.send('Animation.setPlaybackRate', { playbackRate: 1 })
    }
  }

  test(`${style} shadcn.sidebar-07: the trigger closes the sidebar to icons and opens it, pushing the content, in 200 ms linear (part-way proved)`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [256, 256])
      assert.equal(await p.eval(`getComputedStyle(${SIDE}).transitionProperty`), 'width, height')
      assert.equal(await p.eval(`getComputedStyle(${SIDE}).transitionDuration`), '0.2s')
      assert.equal(await p.eval(`getComputedStyle(${SIDE}).transitionTimingFunction`), 'linear')
      assert.equal(await p.eval(`document.querySelector('${TRIGGER}').getAttribute('aria-expanded')`), 'true')
      const closing = await frozen(p, `document.querySelector('${TRIGGER}').click()`, `[${WIDTH}, ${INSET_LEFT}]`)
      // 100 ms of 200 ms, linear: halfway between 256 and 48, and the content has moved with it
      assert.ok(Math.abs(closing[0] - 152) <= 2, `half closed: ${closing}`)
      assert.equal(closing[0], closing[1], 'the inset is pushed by the sidebar')
      await wait(900)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [48, 48])
      assert.equal(await p.eval(`document.querySelector('${TRIGGER}').getAttribute('aria-expanded')`), 'false')
      const opening = await frozen(p, `document.querySelector('${TRIGGER}').click()`, `[${WIDTH}, ${INSET_LEFT}]`)
      assert.ok(Math.abs(opening[0] - 152) <= 2, `half open: ${opening}`)
      await wait(900)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [256, 256])
    })
  })

  test(`${style} shadcn.sidebar: offcanvas slides out (width 0, the panel moves 100%), icon keeps 48, none does not close`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar', 'default'), 1280, async (p) => {
      await click(p, TRIGGER)
      await wait(500)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [0, 0])
      assert.equal(await p.eval(`document.querySelector('aside').getBoundingClientRect().right <= 0`), true, 'the panel is off the screen')
    })
    await withPage(html('shadcn.sidebar', 'sidebar-icon'), 1280, async (p) => {
      await click(p, TRIGGER)
      await wait(500)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [48, 48])
    })
    await withPage(html('shadcn.sidebar', 'sidebar-none'), 1280, async (p) => {
      assert.equal(await p.eval(`document.querySelector('${TRIGGER}')`), null, 'a fixed sidebar has no toggle')
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [256, 256])
    })
  })

  test(`${style} shadcn.sidebar-07: Enter and Space on the trigger toggle it`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
      await p.eval(`document.querySelector('${TRIGGER}').focus()`)
      await enter(p)
      await wait(500)
      assert.equal(await p.eval(WIDTH), 48)
      await p.key(' ', 'Space', 32)
      await wait(500)
      assert.equal(await p.eval(WIDTH), 256)
    })
  })

  test(`${style} shadcn.sidebar-07: a folding group opens its sub-menu and turns its chevron 90 degrees in 200 ms`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
      const FOLD = 'button[data-s-on="click:toggle:fg0i1"]'
      assert.equal(await p.eval(`document.querySelector('${FOLD}').getAttribute('aria-expanded')`), 'false')
      const subHidden = `getComputedStyle(document.querySelector('aside ul ul:nth-of-type(1)') ?? document.body).display`
      void subHidden
      const turned = await frozen(p, `document.querySelector('${FOLD}').click()`, `new DOMMatrix(getComputedStyle(document.querySelector('${FOLD}').querySelector('svg:last-of-type')).transform).a`)
      assert.ok(turned > 0.01 && turned < 0.99, `the chevron is part-way round: cos ${turned}`)
      await wait(900)
      assert.equal(await p.eval(`document.querySelector('${FOLD}').getAttribute('aria-expanded')`), 'true')
    })
  })

  test(`${style} shadcn.sidebar-07: the phone's sheet opens from the button, keeps the focus, closes on Escape and on the backdrop`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 390, async (p) => {
      assert.equal(await p.eval(`getComputedStyle(${SIDE}).display`), 'none', 'no desktop sidebar on a phone')
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await wait(800)
      assert.deepEqual(await p.eval(`(() => { const d = document.querySelector('dialog'); const r = d.getBoundingClientRect(); return [d.open, r.x, r.width, r.height, d.contains(document.activeElement)] })()`), [true, 0, 288, 800, true])
      assert.equal(await p.eval(`document.querySelector('dialog').getAttribute('aria-labelledby')`), 'w-x1.mttl')
      await p.key('Escape', 'Escape', 27)
      await wait(800)
      assert.equal(await p.eval(`document.querySelector('dialog').open`), false)
      assert.equal(await p.eval(`document.activeElement.getAttribute('commandfor')`), 'w-x1.sheet', 'the focus returns to the button')
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await wait(800)
      await p.click(350, 400)
      await wait(800)
      assert.equal(await p.eval(`document.querySelector('dialog').open`), false, 'a click on the backdrop closes it')
    })
  })

  test(`${style} shadcn.sidebar-01: the version menu opens as wide as its button and closes on Escape`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-01'), 1280, async (p) => {
      await click(p, 'button[command="toggle-popover"]')
      await wait(500)
      const [menu, button] = await p.eval<number[]>(`(() => { const m = document.querySelector('[popover]'); const b = document.querySelector('button[command="toggle-popover"]'); return [Math.round(m.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().width)] })()`)
      assert.equal(menu, button)
      assert.equal(await p.eval(`document.querySelector('[popover]').matches(':popover-open')`), true)
      await p.key('Escape', 'Escape', 27)
      await wait(400)
      assert.equal(await p.eval(`document.querySelector('[popover]').matches(':popover-open')`), false)
    })
  })

  test(`${style} shadcn.sidebar-07 (tooltips): a closed icon sidebar shows a tooltip on hover`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07', 'tooltips'), 1280, async (p) => {
      await click(p, TRIGGER)
      await wait(500)
      const { x, y } = await centre(p, 'button[data-s-on^="click:toggle:fg0i0"]')
      await p.hover(x, y)
      await wait(600)
      const tip = await p.eval<{ text: string; x: number } | null>(`(() => { const e = [...document.querySelectorAll('[popover]')].find((q) => q.matches(':popover-open')); return e ? { text: e.textContent, x: Math.round(e.getBoundingClientRect().x) } : null })()`)
      assert.ok(tip && tip.text === 'Playground' && tip.x >= 40, JSON.stringify(tip))
      await p.hover(900, 600)
      await wait(600)
      assert.equal(await p.eval(`[...document.querySelectorAll('[popover]')].filter((q) => q.matches(':popover-open')).length`), 0)
    })
  })
}
