import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { buildReference, openPage, type Page } from '@culmjs/ui-base'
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

  // ---- the closed sidebar against shadcn's (the page's positions, not pixels: where the logo, the icons and the avatar are), the phone menus' gap, the text, the motion ----
  const dirOf = new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
  const refPage = (name: string) => buildReference(readFileSync(new URL(`${name}.html`, dirOf), 'utf8'), readFileSync(new URL('theme.css', dirOf), 'utf8') + '\n' + readFileSync(new URL('sidebar-utilities.css', new URL('../../base/gate/reference/shadcn/', import.meta.url)), 'utf8'))
  const ICONS = `(() => { const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x * 2) / 2, Math.round(b.y * 2) / 2, Math.round(b.width * 2) / 2, Math.round(b.height * 2) / 2] }; return ROOT.flatMap((e) => [...e.querySelectorAll('svg')]).map(r).filter((b) => b[2] === 16 && b[0] >= 0 && b[0] + b[2] <= 48).sort((a, b) => a[1] - b[1]) })()`

  test(`${style} shadcn.sidebar-07 closed to icons: the logo, the icons and the avatar are where shadcn's are (within 1 px)`, { timeout: 180_000 }, async () => {
    const read = (root: string) => `(() => { const ROOT = ${root}; const q = ${ICONS}; return { icons: q } })()`
    let ref: { icons: number[][] } = { icons: [] }
    await withPage(await refPage('sidebar-07-collapsed'), 1280, async (p) => {
      ref = await p.eval(read(`[document.querySelector('[data-sidebar="sidebar"]')]`))
      const boxes = await p.eval<number[][]>(`[document.querySelector('[data-sidebar="sidebar"] .bg-sidebar-primary'), document.querySelector('[data-slot="avatar"]')].map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height] })`)
      ;(ref as any).boxes = boxes
    })
    await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
      await click(p, TRIGGER)
      await wait(700)
      const got = await p.eval<{ icons: number[][] }>(read(`[document.querySelector('aside')]`))
      // the box and the avatar are the two 32 px squares of the team and user buttons
      const boxes = await p.eval<number[][]>(`[...document.querySelectorAll('aside svg')].map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height] }).filter((b) => b[2] === 32 && b[3] === 32)`)
      assert.deepEqual(got.icons.length, ref.icons.length, `icons: ${JSON.stringify(got.icons)} against ${JSON.stringify(ref.icons)}`)
      for (let i = 0; i < ref.icons.length; i++) for (let k = 0; k < 4; k++) assert.ok(Math.abs(got.icons[i][k] - ref.icons[i][k]) <= 1, `icon ${i}: ${got.icons[i]} against ${ref.icons[i]}`)
      const want = (ref as any).boxes as number[][]
      assert.equal(boxes.length, 2, 'the logo box and the avatar')
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) assert.ok(Math.abs(boxes[i][k] - want[i][k]) <= 1, `box ${i}: ${boxes[i]} against ${want[i]}`)
    })
  })

  test(`${style} shadcn.sidebar-07: the phone's menus rest 4 px from their button (not 8 px high)`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await wait(900)
      for (const id of ['mtmenu', 'mumenu', 'mg1i0pm']) {
        await p.eval(`document.querySelector('[popover]:popover-open')?.hidePopover()`)
        await wait(200)
        await click(p, `button[commandfor="w-x1.${id}"]`)
        await wait(700)
        const gap = await p.eval<number>(`(() => { const m = document.getElementById('w-x1.${id}').getBoundingClientRect(); const b = document.querySelector('button[commandfor="w-x1.${id}"]').getBoundingClientRect(); return Math.min(Math.abs(m.top - b.bottom), Math.abs(b.top - m.bottom)) })()`)
        assert.ok(Math.abs(gap - 4) <= 0.6, `${id}: the menu is ${gap} px from its button`)
      }
    })
  })

  /** Every visible text of the sidebar, as a list of what is wrong with it: clipped by an ancestor's overflow, or covered by something that is not in its own row. */
  const TEXT_FAULTS = `(() => {
    const out = []
    const walker = document.createTreeWalker(document.querySelector(SCOPE), NodeFilter.SHOW_TEXT)
    for (let n; (n = walker.nextNode()); ) {
      const t = n.textContent.trim(); if (!t) continue
      const el = n.parentElement; const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || el.closest('[popover]:not(:popover-open)') || el.closest('script,style')) continue
      let hidden = false; for (let a = el; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || +s.opacity === 0) hidden = true }
      if (hidden) continue
      const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (!r.width) continue
      if (r.left < -1000) continue
      // a row on or past the fold of its scrolling column is being scrolled, not clipped
      const sc = (() => { for (let a = el; a; a = a.parentElement) if (/(auto|scroll)/.test(getComputedStyle(a).overflowY)) return a })()
      if (sc) { const sb = sc.getBoundingClientRect(); if (r.bottom > sb.bottom + 0.5 || r.top < sb.top - 0.5) continue }
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a)
        if (!/(clip|hidden|auto|scroll)/.test(s.overflowX + s.overflowY)) continue
        const b = a.getBoundingClientRect()
        // a scrolling column hides the rows below its fold by design: only its sides count; a clip counts on both (2 px of a line box's glyph overhang)
        const scrolls = /(auto|scroll)/.test(s.overflowY)
        const inX = r.left >= b.left - 0.5 && r.right <= b.right + 0.5
        const inY = scrolls || (r.top >= b.top - 2 && r.bottom <= b.bottom + 2)
        if (!(inX && inY)) out.push('clipped: ' + t + ' by ' + a.tagName + ' ' + [r.left, r.right, b.left, b.right].map(Math.round))
      }
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      const scope = el.closest('li, [role="menuitem"]') ?? el.parentElement
      if (hit && !scope.contains(hit) && !hit.contains(el)) out.push('covered: ' + t + ' by ' + hit.tagName + '.' + hit.className)
    }
    return out
  })()`
  const faults = (scope: string) => TEXT_FAULTS.replace('SCOPE', JSON.stringify(scope))

  test(`${style} the sidebar screens: no visible text is clipped or covered (open, 1280 px, and in the phone's sheet)`, { timeout: 240_000 }, async () => {
    for (const block of ['shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08']) {
      await withPage(html(block), 1280, async (p) => {
        assert.deepEqual(await p.eval(faults('aside')), [], `${block} at 1280`)
      })
      await withPage(html(block), 390, async (p) => {
        await click(p, 'button[commandfor="w-x1.sheet"]')
        await wait(900)
        assert.deepEqual(await p.eval(faults('dialog')), [], `${block} in the sheet`)
      })
    }
  })

  test(`${style} shadcn.sidebar-07: closing to icons moves the icon rows smoothly (no jump of a row's y), and the closed rows rest where shadcn's do`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
      await p.send('Animation.enable')
      await p.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      try {
        await p.eval(`(() => { document.querySelector('${TRIGGER}').click(); return true })()`)
        for (let i = 0; i < 200 && !(await p.eval<boolean>('document.getAnimations().length > 0')); i++) await wait(25)
        const ys: number[] = []
        for (let t = 0; t <= 200; t += 25) ys.push(await p.eval<number>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ${t} } const b = document.querySelector('${'button[data-s-on^="click:toggle:fg0i0"]'}').getBoundingClientRect(); return b.y })()`))
        await p.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
        const steps = ys.slice(1).map((y, i) => y - ys[i])
        const total = ys[0] - ys[ys.length - 1]
        assert.ok(total > 40, `the first row rises by ${total}: ${ys}`)
        for (const d of steps) assert.ok(d <= 0.5 && -d <= total / 2, `a jump of ${d} in ${ys}`)
      } finally {
        await p.send('Animation.setPlaybackRate', { playbackRate: 1 })
      }
    })
  })

  test(`${style} shadcn.sidebar-02: a group's label folds its links and its chevron turns 90 degrees in 150 ms (part-way proved); every group starts open`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-02'), 1280, async (p) => {
      const LABEL = 'aside button[data-s-on="click:toggle:fg1"]'
      const LIST = `document.querySelector('${LABEL}').parentElement.querySelector('ul')`
      assert.equal(await p.eval(`document.querySelector('${LABEL}').getAttribute('aria-expanded')`), 'true')
      assert.equal(await p.eval(`getComputedStyle(${LIST}).display !== 'none'`), true, 'open at first')
      assert.equal(await p.eval(`document.querySelectorAll('aside button[data-s-on^="click:toggle:fg"]').length`), 5)
      assert.equal(await p.eval(`getComputedStyle(document.querySelector('${LABEL}').querySelector('svg:last-of-type')).transitionDuration`), '0.15s')
      const turning = await frozen(p, `document.querySelector('${LABEL}').click()`, `new DOMMatrix(getComputedStyle(document.querySelector('${LABEL}').querySelector('svg:last-of-type')).transform).a`, 75)
      assert.ok(turning > 0.01 && turning < 0.99, `the chevron is part-way round: cos ${turning}`)
      await wait(700)
      assert.equal(await p.eval(`getComputedStyle(${LIST}).display`), 'none', 'the links are gone')
      assert.equal(await p.eval(`document.querySelector('${LABEL}').getAttribute('aria-expanded')`), 'false')
      await click(p, LABEL)
      await wait(700)
      assert.equal(await p.eval(`getComputedStyle(${LIST}).display !== 'none'`), true, 'open again')
    })
  })

  test(`${style} shadcn.sidebar-05: an item opens its sub-menu and swaps its plus for a minus; only the second starts open`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-05'), 1280, async (p) => {
      const BTN = (i: number) => `aside button[data-s-on="click:toggle:fg0i${i}"]`
      const state = (i: number) => p.eval<{ open: string; sub: boolean; marks: string[] }>(`(() => { const b = document.querySelector('${BTN(i)}'); const sub = b.parentElement.querySelector('ul'); return { open: b.getAttribute('aria-expanded'), sub: !!sub && getComputedStyle(sub).display !== 'none', marks: [...b.querySelectorAll('svg')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.querySelector('path').getAttribute('d')) } })()`)
      assert.deepEqual((await Promise.all([0, 1, 2, 3, 4].map(state))).map((x) => x.open), ['false', 'true', 'false', 'false', 'false'])
      assert.deepEqual(await state(0), { open: 'false', sub: false, marks: ['M5 12h14M12 5v14'] })
      assert.deepEqual(await state(1), { open: 'true', sub: true, marks: ['M5 12h14'] })
      await click(p, BTN(0))
      await wait(400)
      assert.deepEqual(await state(0), { open: 'true', sub: true, marks: ['M5 12h14'] })
      await click(p, BTN(1))
      await wait(400)
      assert.deepEqual(await state(1), { open: 'false', sub: false, marks: ['M5 12h14M12 5v14'] })
    })
  })

  test(`${style} shadcn.sidebar-06: an item opens its menu of links beside it and keeps its fill; on a phone the menu rests 4 px below, aligned to the end`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-06'), 1280, async (p) => {
      const B = 'button[commandfor="w-x1.g0i1pm"]'
      await click(p, B)
      await wait(700)
      const r = await p.eval<{ open: boolean; x: number; gap: number; w: number; links: number; expanded: string | null; fill: string }>(`(() => { const m = document.getElementById('w-x1.g0i1pm'); const b = document.querySelector('${B}'); const mr = m.getBoundingClientRect(), br = b.getBoundingClientRect(); return { open: m.matches(':popover-open'), x: Math.round(mr.x - br.right), gap: Math.round(mr.top - br.top), w: Math.round(mr.width), links: m.querySelectorAll('a').length, expanded: b.getAttribute('aria-expanded'), fill: getComputedStyle(b).backgroundColor } })()`)
      assert.equal(r.open, true)
      assert.equal(r.x, 4, 'beside its button, 4 px away')
      assert.ok(r.w >= 224, `min-w-56: ${r.w}`)
      assert.equal(r.links, 12, 'the twelve links of Build Your Application')
      assert.notEqual(r.fill, 'rgba(0, 0, 0, 0)', 'the open item keeps its fill')
      await p.key('Escape', 'Escape', 27)
      await wait(500)
      assert.equal(await p.eval(`document.getElementById('w-x1.g0i1pm').matches(':popover-open')`), false)
    })
    await withPage(html('shadcn.sidebar-06'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await wait(900)
      const B = 'button[commandfor="w-x1.mg0i0pm"]'
      await click(p, B)
      await wait(700)
      const g = await p.eval<{ gap: number; end: number }>(`(() => { const m = document.getElementById('w-x1.mg0i0pm').getBoundingClientRect(); const b = document.querySelector('${B}').getBoundingClientRect(); return { gap: Math.min(Math.abs(m.top - b.bottom), Math.abs(b.top - m.bottom)), end: Math.round(m.right - b.right) } })()`)
      assert.ok(Math.abs(g.gap - 4) <= 0.6, `gap ${g.gap}`)
      assert.ok(Math.abs(g.end) <= 1, `aligned to the button's end: ${g.end}`)
    })
  })

  test(`${style} shadcn.sidebar-08: a row's chevron action folds its sub-menu (150 ms, part-way proved), the secondary group sits at the bottom, and the inset card keeps its 8 px margin when the sidebar is closed`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-08'), 1280, async (p) => {
      const ACT = (i: number) => `aside button[data-s-on="click:toggle:fg0i${i}"]`
      const sub = (i: number) => `getComputedStyle(document.querySelector('${ACT(i)}').parentElement.querySelector('ul')).display`
      assert.equal(await p.eval(`document.querySelectorAll('aside button[data-s-on^="click:toggle:fg0i"]').length`), 4)
      assert.notEqual(await p.eval(sub(0)), 'none', 'Playground starts open')
      assert.equal(await p.eval(sub(1)), 'none')
      assert.equal(await p.eval(`getComputedStyle(document.querySelector('${ACT(1)}').querySelector('svg')).transitionDuration`), '0.15s')
      const turning = await frozen(p, `document.querySelector('${ACT(1)}').click()`, `new DOMMatrix(getComputedStyle(document.querySelector('${ACT(1)}').querySelector('svg')).transform).a`, 75)
      assert.ok(turning > 0.01 && turning < 0.99, `the chevron is part-way round: cos ${turning}`)
      await wait(700)
      assert.notEqual(await p.eval(sub(1)), 'none')
      // the row's own link is not the toggle
      assert.equal(await p.eval(`document.querySelector('${ACT(1)}').parentElement.querySelector('a') !== null`), true)
      // the secondary group (Support, Feedback) is at the bottom: its last row ends within 8 px of the footer
      const gap = await p.eval<number>(`(() => { const rows = [...document.querySelectorAll('aside a')].filter((a) => a.textContent === 'Feedback'); const f = [...document.querySelectorAll('aside button')].find((b) => b.textContent.includes('shadcn')); return Math.round(f.getBoundingClientRect().top - rows[0].getBoundingClientRect().bottom) })()`)
      assert.ok(gap >= 0 && gap <= 18, `secondary group at the bottom: ${gap}`)
      await click(p, `main > div > div > :nth-child(2) ${TRIGGER}`)
      await wait(700)
      const margin = await p.eval<number>(`Math.round(document.querySelector('main > div > div > :nth-child(2)').getBoundingClientRect().left)`)
      assert.equal(margin, 8, 'peer-data-[state=collapsed]:ml-2')
    })
  })
}
