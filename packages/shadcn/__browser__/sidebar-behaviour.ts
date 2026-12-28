import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock, walk } from '@culmjs/core'
import { buildReference, openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { MAILS } from '../src/blocks/sidebar-09.ts'
import type { StyleName } from '../src/styles/index.ts'
import { SETTLE } from './settle.ts'

// The behaviour of the sidebar with a real mouse and keyboard, in a style: the trigger, the 200 ms width motion (proved part-way, duration and easing asserted), the three collapsible kinds, the phone's sheet (focus, Escape, backdrop), the keyboard, the menus, the folding groups, and the tooltips of a closed icon sidebar.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Wait, then until nothing moves: a fixed wait alone read places part-way on a busy machine. */
const still = async (p: Page, ms: number) => { await wait(ms); await p.eval(SETTLE) }
const TRIGGER = 'button[data-s-on="click:toggle:shown"]'
const SIDE = "document.querySelector('aside').parentElement"
const WIDTH = `Math.round(parseFloat(getComputedStyle(${SIDE}).width))`
const INSET_LEFT = `Math.round(document.querySelector('main > div > div > :nth-child(2)').getBoundingClientRect().left)`

export function sidebarBehaviour(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  // `words`: a site's own longer text runs in place of the demo's; `centre`: every `culm init` site's `centreMaxWidth`
  const html = (block: string, lookId = 'default', dir: 'ltr' | 'rtl' = 'ltr', { centre = false, words = {} as Record<string, string> } = {}) => {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = centre
    // a right-to-left language: core mirrors paddings and insets as it compiles, which `dir` set on a finished page does not
    if (dir === 'rtl') site.languages = [{ code: 'ar', dir: 'rtl' }]
    site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
    const r = insertBlock(registry, block, lookId, 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    walk(r.root, (n) => {
      if (n.kind === 'text') for (const run of (n.props as { runs: { text?: string }[] }).runs) if (run.text && words[run.text]) run.text = words[run.text]
    })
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
      await still(p, 300)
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
      await still(p, 900)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [48, 48])
      assert.equal(await p.eval(`document.querySelector('${TRIGGER}').getAttribute('aria-expanded')`), 'false')
      const opening = await frozen(p, `document.querySelector('${TRIGGER}').click()`, `[${WIDTH}, ${INSET_LEFT}]`)
      assert.ok(Math.abs(opening[0] - 152) <= 2, `half open: ${opening}`)
      await still(p, 900)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [256, 256])
    })
  })

  test(`${style} shadcn.sidebar: offcanvas slides out (width 0, the panel moves 100%), icon keeps 48, none does not close`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar', 'default'), 1280, async (p) => {
      await click(p, TRIGGER)
      await still(p, 500)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [0, 0])
      assert.equal(await p.eval(`document.querySelector('aside').getBoundingClientRect().right <= 0`), true, 'the panel is off the screen')
    })
    await withPage(html('shadcn.sidebar', 'sidebar-icon'), 1280, async (p) => {
      await click(p, TRIGGER)
      await still(p, 500)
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
      await still(p, 500)
      assert.equal(await p.eval(WIDTH), 48)
      await p.key(' ', 'Space', 32)
      await still(p, 500)
      assert.equal(await p.eval(WIDTH), 256)
    })
  })

  test(`${style} shadcn.sidebar-07: a folding group opens its sub-menu and turns its chevron 90 degrees in 200 ms`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
      const FOLD = 'button[data-s-on="click:toggle:fg0i1"]'
      assert.equal(await p.eval(`document.querySelector('${FOLD}').getAttribute('aria-expanded')`), 'false')
      const subHidden = `getComputedStyle(document.querySelector('aside ul ul:nth-of-type(1)') ?? document.body).display`
      void subHidden
      const turned = await frozen(p, `document.querySelector('${FOLD}').click()`, `new DOMMatrix(getComputedStyle(document.querySelector('${FOLD}').parentElement.querySelector(':scope > svg:last-of-type')).transform).a`)
      assert.ok(turned > 0.01 && turned < 0.99, `the chevron is part-way round: cos ${turned}`)
      await still(p, 900)
      assert.equal(await p.eval(`document.querySelector('${FOLD}').getAttribute('aria-expanded')`), 'true')
    })
  })

  test(`${style} shadcn.sidebar-07: the phone's sheet opens from the button, keeps the focus, closes on Escape and on the backdrop`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07'), 390, async (p) => {
      assert.equal(await p.eval(`getComputedStyle(${SIDE}).display`), 'none', 'no desktop sidebar on a phone')
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 800)
      assert.deepEqual(await p.eval(`(() => { const d = document.querySelector('dialog'); const r = d.getBoundingClientRect(); return [d.open, r.x, r.width, r.height, d.contains(document.activeElement)] })()`), [true, 0, 288, 800, true])
      assert.equal(await p.eval(`document.querySelector('dialog').getAttribute('aria-labelledby')`), 'w-x1.mttl')
      await p.key('Escape', 'Escape', 27)
      await still(p, 800)
      assert.equal(await p.eval(`document.querySelector('dialog').open`), false)
      assert.equal(await p.eval(`document.activeElement.getAttribute('commandfor')`), 'w-x1.sheet', 'the focus returns to the button')
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 800)
      await p.click(350, 400)
      await still(p, 800)
      assert.equal(await p.eval(`document.querySelector('dialog').open`), false, 'a click on the backdrop closes it')
    })
  })

  test(`${style} shadcn.sidebar-01: the version menu opens as wide as its button and closes on Escape`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-01'), 1280, async (p) => {
      await click(p, 'button[command="toggle-popover"]')
      await still(p, 500)
      const [menu, button] = await p.eval<number[]>(`(() => { const m = document.querySelector('[popover]'); const b = document.querySelector('button[command="toggle-popover"]'); return [Math.round(m.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().width)] })()`)
      assert.equal(menu, button)
      assert.equal(await p.eval(`document.querySelector('[popover]').matches(':popover-open')`), true)
      await p.key('Escape', 'Escape', 27)
      await still(p, 400)
      assert.equal(await p.eval(`document.querySelector('[popover]').matches(':popover-open')`), false)
    })
  })

  test(`${style} shadcn.sidebar-07 (tooltips): a closed icon sidebar shows a tooltip on hover`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07', 'tooltips'), 1280, async (p) => {
      await click(p, TRIGGER)
      await still(p, 500)
      const { x, y } = await centre(p, 'button[data-s-on^="click:toggle:fg0i0"]')
      await p.hover(x, y)
      await still(p, 600)
      const tip = await p.eval<{ text: string; x: number } | null>(`(() => { const e = [...document.querySelectorAll('[popover]')].find((q) => q.matches(':popover-open')); return e ? { text: e.textContent, x: Math.round(e.getBoundingClientRect().x) } : null })()`)
      assert.ok(tip && tip.text === 'Playground' && tip.x >= 40, JSON.stringify(tip))
      await p.hover(900, 600)
      await still(p, 600)
      assert.equal(await p.eval(`[...document.querySelectorAll('[popover]')].filter((q) => q.matches(':popover-open')).length`), 0)
    })
  })

  test(`${style} the rail under keyboard focus shows a 2 px line at its middle in the ring's colour, no box round the rail`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-01'), 1280, async (p) => {
      for (const type of ['rawKeyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      const got = await p.eval<{ visible: boolean; image: string; ring: string; spread: number[] }>(`(() => { const e = [...document.querySelectorAll('button')].find((b) => b.querySelector('[aria-label="Toggle Sidebar"]') && b.getBoundingClientRect().width === 16); e.focus({ focusVisible: true }); e.style.transition = 'none'; const s = getComputedStyle(e); const probe = document.createElement('i'); probe.style.color = 'var(--s-c-shadcn-sidebar-ring)'; e.append(probe); const ring = getComputedStyle(probe).color; probe.remove(); return { visible: e.matches(':focus-visible'), image: s.backgroundImage, ring, spread: [...s.boxShadow.matchAll(/(-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px/g)].map((m) => Number(m[4])) } })()`)
      assert.ok(got.visible)
      assert.ok(got.image.includes(`${got.ring} 43.75%, ${got.ring} 56.25%`), `${got.image} against ${got.ring}`)
      // what core asks for beside `outline: none` is a 1 px shadow at 1/255 (RING_ELSEWHERE)
      assert.ok(got.spread.every((n) => n <= 1), `a box of ${got.spread} px`)
    })
  })

  test(`${style} gap sidebar-mail-sender: a long sender on sidebar-09 ends in an ellipsis; shadcn's row runs over and its list scrolls sideways`, { timeout: 180_000 }, async () => {
    const LONG = 'Maximiliana Alexandra von Hohenberg-Wolfenstein of the Western Office'
    // the list is the first box round the name that scrolls or clips
    const read = `(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.trim() === 'William Smith' && n.parentElement.getBoundingClientRect().width) break; n.nodeValue = ${JSON.stringify(LONG)}; const name = n.parentElement; let list = name.parentElement; while (getComputedStyle(list).overflowY === 'visible') list = list.parentElement; return { over: list.scrollWidth - list.clientWidth, ellipsis: getComputedStyle(name).textOverflow === 'ellipsis' || getComputedStyle(name).webkitLineClamp === '1' } })()`
    await withPage(await refPage('sidebar-09'), 1280, async (p) => {
      const got = await p.eval<{ over: number; ellipsis: boolean }>(read)
      assert.ok(got.over > 100 && !got.ellipsis, JSON.stringify(got))
    })
    await withPage(html('shadcn.sidebar-09'), 1280, async (p) => {
      assert.deepEqual(await p.eval(read), { over: 0, ellipsis: true })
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
      await still(p, 700)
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
      await still(p, 900)
      for (const id of ['mtmenu', 'mumenu', 'mg1i0pm']) {
        await p.eval(`document.querySelector('[popover]:popover-open')?.hidePopover()`)
        await wait(200)
        await click(p, `button[commandfor="w-x1.${id}"]`)
        await still(p, 700)
        const gap = await p.eval<number>(`(() => { const m = document.getElementById('w-x1.${id}').getBoundingClientRect(); const b = document.querySelector('button[commandfor="w-x1.${id}"]').getBoundingClientRect(); return Math.min(Math.abs(m.top - b.bottom), Math.abs(b.top - m.bottom)) })()`)
        assert.ok(Math.abs(gap - 4) <= 0.6, `${id}: the menu is ${gap} px from its button`)
      }
    })
  })

  /** The fill shadcn's action takes while its menu is open, from the style's own reference page (new-york's has none). */
  const openDotsFill = async () => {
    let fill = ''
    await withPage(await refPage('sidebar-07'), 1280, async (p) => {
      await p.setScheme('light')
      await still(p, 300)
      fill = await p.eval<string>(`(() => { const a = document.querySelector('[data-sidebar="menu-action"]'); a.setAttribute('aria-expanded', 'true'); a.setAttribute('data-state', 'open'); a.style.transition = 'none'; return getComputedStyle(a).backgroundColor })()`)
    })
    return fill
  }
  /** Any css colour as its drawn bytes: the two pages write one colour in two ways. */
  const bytes = (p: Page, colour: string) => p.eval<number[]>(`(() => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = ${JSON.stringify(colour)}; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data] })()`)

  test(`${style} the project rows of 07, 08 and 16: the dots are clear at rest and drawn while the row is hovered or focused (shadcn's showOnHover)`, { timeout: 240_000 }, async () => {
    for (const block of ['shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-16']) {
      const want = await openDotsFill()
      await withPage(html(block), 1280, async (p) => {
        const ACT = 'aside button[commandfor$=".g1i0pm"]'
        // the box round the row's own link: the element that takes the row's fill
        const ROW = `document.querySelector('${ACT}').closest('li').querySelector('a, button').parentElement`
        const fill = () => p.eval<string>(`getComputedStyle(${ROW}).backgroundColor`)
        const read = () => p.eval<[string, string]>(`(() => { const b = ${ROW}.querySelector(':scope > a, :scope > button'); const s = b.querySelector('svg'); return [getComputedStyle(s).color, getComputedStyle(document.querySelector('${ACT}')).opacity] })()`)
        const dots = () => p.eval<[string, string]>(`[getComputedStyle(document.querySelector('${ACT}')).backgroundColor, getComputedStyle(document.querySelector('${ACT} svg')).color]`)
        // light: in dark `accent-foreground` and `sidebar-foreground` are one colour
        await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
        await still(p, 300)
        const restDots = await dots()
        const rest = await read()
        assert.deepEqual(rest, ['rgba(0, 0, 0, 0)', '0'], `${block} at rest`)
        assert.equal(await fill(), 'rgba(0, 0, 0, 0)')
        const row = await p.eval<{ x: number; y: number }>(`(() => { const b = ${ROW}.getBoundingClientRect(); return { x: b.left + 80, y: b.top + b.height / 2 } })()`)
        await p.hover(row.x, row.y)
        await still(p, 300)
        const hovered = await read()
        assert.notEqual(hovered[0], 'rgba(0, 0, 0, 0)', `${block}: the row is hovered`)
        assert.equal(hovered[1], '0', 'the action itself is not hovered')
        assert.notEqual(await fill(), 'rgba(0, 0, 0, 0)', `${block}: the hovered row is filled`)
        const c = await centre(p, ACT)
        await p.hover(c.x, c.y)
        await still(p, 300)
        assert.equal((await read())[1], '1', `${block}: the action is hovered`)
        assert.equal(await fill(), 'rgba(0, 0, 0, 0)', `${block}: the row has no fill under the hovered action (shadcn fills the 20 px square alone)`)
        await p.hover(900, 600)
        await p.eval(`${ROW}.querySelector(':scope > a, :scope > button').focus({ focusVisible: true })`)
        await still(p, 300)
        assert.notEqual((await read())[0], 'rgba(0, 0, 0, 0)', `${block}: the row is focused`)
        // the open menu, pointer away: shadcn's fill behind the dots (Base's `aria-expanded:bg-muted`; new-york's action has none) and no colour of their own
        await click(p, ACT)
        await p.hover(900, 600)
        await still(p, 700)
        assert.ok(await p.eval(`!!document.querySelector('[popover]:popover-open')`), `${block}: the menu is open`)
        const open = await dots()
        assert.deepEqual(await bytes(p, open[0]), await bytes(p, want), `${block}: the open menu's dots are filled as shadcn's (${open[0]} against ${want})`)
        assert.equal(open[1], restDots[1], `${block}: the open menu's dots keep the sidebar's text colour`)
      })
    }
  })

  // Each large opener, its menu open and the pointer away: shadcn's fill, or none. Both sides are held to the expectation, so kit and reference cannot be wrong together.
  // New York's class fills every one but sidebar-10's team button. Base's triggers write `data-popup-open` and never `data-open`, so only the user's `aria-expanded:bg-muted` fills.
  const ny = style === 'new-york'
  const openers: [name: string, block: string, menu: string, ref: string, pick: 'first' | 'last', filled: boolean][] = [
    ['01 version', 'sidebar-01', 'vmenu', 'sidebar-01', 'first', ny],
    ['02 version', 'sidebar-02', 'vmenu', 'sidebar-02', 'first', ny],
    ['07 team', 'sidebar-07', 'tmenu', 'sidebar-07', 'first', ny],
    ['07 user', 'sidebar-07', 'umenu', 'sidebar-07', 'last', true],
    ['08 user', 'sidebar-08', 'umenu', 'sidebar-08', 'last', true],
    ['09 user', 'sidebar-09', 'umenu', 'sidebar-09', 'last', ny],
    ['10 team', 'sidebar-10', 'tmenu', 'sidebar-10', 'first', false],
    ['16 user', 'sidebar-16', 'umenu', 'sidebar-16', 'last', true],
  ]
  for (const [name, block, menu, ref, pick, filled] of openers)
    test(`${style} ${name}: the open menu's button is ${filled ? 'filled' : 'not filled'}, as shadcn's (pointer away, light and dark)`, { timeout: 180_000 }, async () => {
      const attrs: [string, string][] = ny ? [['data-state', 'open'], ['aria-expanded', 'true']] : [['aria-expanded', 'true'], ['data-popup-open', ''], ['data-pressed', '']]
      const want: number[][] = []
      await withPage(await refPage(ref), 1280, async (p) => {
        for (const scheme of ['light', 'dark'] as const) {
          await p.setScheme(scheme)
          await still(p, 300)
          const colour = await p.eval<string>(`(() => { const all = [...document.querySelectorAll('[data-slot=sidebar-menu-button][aria-haspopup=menu]')]; const b = all[${pick === 'first' ? 0 : 'all.length - 1'}]; b.style.transition = 'none'; for (const [k, v] of ${JSON.stringify(attrs)}) b.setAttribute(k, v); return getComputedStyle(b).backgroundColor })()`)
          want.push(await bytes(p, colour))
        }
      })
      await withPage(html(`shadcn.${block}`), 1280, async (p) => {
        const sel = `aside button[commandfor$=".${menu}"]`
        await click(p, sel)
        await p.hover(900, 600)
        await still(p, 900)
        assert.ok(await p.eval(`!!document.querySelector('[popover]:popover-open')`), 'the menu is open')
        for (const [i, scheme] of (['light', 'dark'] as const).entries()) {
          await p.setScheme(scheme)
          await still(p, 500)
          const got = await bytes(p, await p.eval<string>(`getComputedStyle(document.querySelector('${sel}')).backgroundColor`))
          assert.equal(want[i][3] > 0, filled, `${scheme}: the reference page's fill (${want[i]})`)
          assert.equal(got[3] > 0, filled, `${scheme}: the kit's fill (${got})`)
          if (filled) assert.deepEqual(got, want[i], `${scheme}: the kit's fill is shadcn's`)
          // the fill is under the words and the icons: plenty of pixels still stand out from the one in the button's left padding
          const b = await p.eval<{ x: number; y: number; width: number; height: number }>(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) } })()`)
          const png = await p.shot(b)
          const ink = await p.eval<number>(`new Promise((done) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; const at = (Math.floor(i.height / 2) * i.width + 4) * 4; let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.max(Math.abs(d[k] - d[at]), Math.abs(d[k + 1] - d[at + 1]), Math.abs(d[k + 2] - d[at + 2])) > 60) n++; done(n) }; i.src = 'data:image/png;base64,${png}' })`)
          assert.ok(ink > 40, `${scheme}: words and icons show over the fill (${ink} pixels)`)
        }
      })
    })

  // Named difference (sidebar-chevron-turn): in Nova and Rhea shadcn's chevrons of sidebar-11's folders and sidebar-10's workspaces never turn; the kit's do.
  test(`${style} gap sidebar-chevron-turn: the kit turns an open folder's and workspace's chevron, shadcn's Base page does not`, { timeout: 180_000, skip: style === 'new-york' && 'new-york turns them on both sides' }, async () => {
    const turned = (root: string) => `[...document.querySelector('${root}').querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return s.rotate === '90deg' || s.transform.startsWith('matrix(0, 1, -1, 0') || s.transform.startsWith('matrix(6.12') }).length`
    const REF = '[data-slot=sidebar]'
    await withPage(await refPage('sidebar-11'), 1280, async (p) => {
      await still(p, 500)
      assert.ok(await p.eval<number>(`document.querySelectorAll('[data-slot=collapsible][data-open]').length`) >= 2, 'folders are open')
      assert.equal(await p.eval(turned(REF)), 0, "shadcn's open folders keep their chevrons")
      // the rule is in the page: with New York's attribute it turns
      await p.eval(`document.querySelector('[data-slot=collapsible][data-open]').setAttribute('data-state', 'open')`)
      await still(p, 500)
      assert.equal(await p.eval(turned(REF)), 1)
    })
    await withPage(await refPage('sidebar-10'), 1280, async (p) => {
      await p.eval(`(() => { const c = document.querySelector('[data-slot=collapsible]'); c.removeAttribute('data-closed'); c.setAttribute('data-open', ''); const b = c.querySelector('[data-sidebar=menu-action]'); b.setAttribute('aria-expanded', 'true'); b.setAttribute('data-panel-open', '') })()`)
      await still(p, 500)
      assert.equal(await p.eval(turned(REF)), 0, "shadcn's open workspace keeps its chevron")
      await p.eval(`document.querySelector('[data-slot=collapsible] [data-sidebar=menu-action]').setAttribute('data-open', '')`)
      await still(p, 500)
      assert.equal(await p.eval(turned(REF)), 1)
    })
    await withPage(html('shadcn.sidebar-11'), 1280, async (p) => {
      await still(p, 500)
      assert.ok(await p.eval<number>(turned('aside')) >= 2, 'the kit turns its open folders')
    })
    await withPage(html('shadcn.sidebar-10'), 1280, async (p) => {
      const before = await p.eval<number>(turned('aside'))
      await p.eval(`document.querySelector('aside button[data-s-on^="click:toggle:"]').click()`)
      await still(p, 600)
      assert.equal(await p.eval(turned('aside')), before + 1, 'the kit turns an open workspace')
    })
  })

  test(`${style} shadcn.sidebar-10: the star and the dots buttons of the page header have shadcn's size and corner`, { timeout: 120_000 }, async () => {
    const boxes = async (page: string, sel: string) => {
      let r: unknown[] = []
      await withPage(page, 1280, async (p) => { r = await p.eval<unknown[]>(`[...document.querySelectorAll('${sel}')].map((b) => { const s = getComputedStyle(b), r = b.getBoundingClientRect(); return [r.width, r.height, s.borderTopLeftRadius] })`) })
      return r
    }
    const want = await boxes(await refPage('sidebar-10'), '[data-slot=button].h-7.w-7, [data-slot=popover-trigger]')
    assert.equal(want.length, 2)
    assert.deepEqual(await boxes(html('shadcn.sidebar-10'), 'main button:has(> [aria-label="Star"]), main button[commandfor$=".apop"]'), want)
  })

  test(`${style} gap sidebar-switch-track-dark: the dark unchecked track of 09's switch is lighter than shadcn's input/80 (new-york, nova)`, { timeout: 120_000, skip: style === 'rhea' && 'rhea has no dark track class' }, async () => {
    const alpha = async (page: string, sel: string) => {
      let a = 0
      await withPage(page, 1280, async (p) => {
        await p.setScheme('dark')
        await still(p, 500)
        a = await p.eval<number>(`(() => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = getComputedStyle(document.querySelector('${sel}')).backgroundColor; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data[3] })()`)
      })
      return a
    }
    const kit = await alpha(html('shadcn.sidebar-09'), 'aside input[type="checkbox"]')
    const ref = await alpha(await refPage('sidebar-09'), '[data-slot="switch"]')
    assert.ok(kit > ref + 3, `the track still differs: ${kit} against ${ref}`)
  })

  test(`${style} gap sidebar-rail-half: the outer half of 08's rail lies under the inset card and takes no click (shadcn's does)`, { timeout: 120_000 }, async () => {
    const hit = async (page: string, expr: string) => {
      let r = false
      await withPage(page, 1280, async (p) => { r = await p.eval<boolean>(expr) })
      return r
    }
    assert.equal(await hit(await refPage('sidebar-08'), `!!document.elementFromPoint(259, 400)?.closest('[data-sidebar="rail"]')`), true, "shadcn's rail answers at x 259")
    assert.equal(await hit(html('shadcn.sidebar-08'), `document.elementFromPoint(252, 400)?.closest('button[data-s-on="click:toggle:shown"]') != null`), true, "the kit's rail answers on the sidebar's side")
    assert.equal(await hit(html('shadcn.sidebar-08'), `document.elementFromPoint(259, 400)?.closest('button[data-s-on="click:toggle:shown"]') != null`), false, 'the other half is covered')
  })

  test(`${style} gap sidebar-theme-fade: a change of light and dark fades sidebar-16's panel, its drawings and its group labels, and nothing of the kind on shadcn's page`, { timeout: 120_000 }, async () => {
    // the elements of the sidebar whose colours are mid-transition just after the change
    const fading = async (page: string, side: string) => {
      let got: string[] = []
      await withPage(page, 1280, async (p) => {
        await p.setScheme('light')
        await still(p, 600)
        await p.send('Animation.enable')
        await p.send('Animation.setPlaybackRate', { playbackRate: 0.001 })
        await p.setScheme('dark')
        // the switch has arrived and two frames have started its transitions
        await p.eval(`(async () => { const frame = () => new Promise(requestAnimationFrame); while (!matchMedia('(prefers-color-scheme: dark)').matches) await frame(); await frame(); await frame(); return true })()`)
        got = await p.eval<string[]>(`[...new Set(document.getAnimations().filter((a) => /color|fill/.test(a.transitionProperty) && a.effect.target.closest('${side}')).map((a) => a.effect.target.tagName.toLowerCase()))]`)
      })
      return got
    }
    const kit = await fading(html('shadcn.sidebar-16'), 'aside')
    for (const tag of ['aside', 'svg', 'p']) assert.ok(kit.includes(tag), `the kit fades ${kit}`)
    const ref = await fading(await refPage('sidebar-16'), '[data-slot=sidebar]')
    assert.deepEqual(ref.filter((tag) => ['div', 'svg', 'p'].includes(tag)), [], `shadcn fades ${ref}`)
  })

  test(`${style} gap sidebar-rtl-ends: right to left, the kit puts a row's action at the row's left edge and shadcn keeps it at the right`, { timeout: 120_000 }, async () => {
    // where the first project row's action sits between the sidebar's edges: 0 the left, 1 the right
    const place = async (page: string, action: string, side: string) => {
      let r = 0
      await withPage(page, 1280, async (p) => {
        await p.eval(`(() => { document.documentElement.dir = 'rtl'; return true })()`)
        await still(p, 400)
        assert.equal(await p.eval(`getComputedStyle(document.querySelector('${side}')).direction`), 'rtl')
        r = await p.eval<number>(`(() => { const a = document.querySelector('${action}').getBoundingClientRect(); const s = document.querySelector('${side}').getBoundingClientRect(); return (a.left + a.width / 2 - s.left) / s.width })()`)
      })
      return r
    }
    const ref = await place(await refPage('sidebar-07'), '[data-sidebar="menu-action"]', '[data-sidebar="sidebar"]')
    const kit = await place(html('shadcn.sidebar-07', 'default', 'rtl'), 'aside button[commandfor$=".g1i0pm"]', 'aside')
    assert.ok(ref > 0.7, `shadcn's action stays at the right: ${ref}`)
    assert.ok(kit < 0.3, `the kit's action is at the left: ${kit}`)
  })

  test(`${style} shadcn.sidebar-07 right to left: the two-line rows are mirrored (the box or avatar at the right, the chevrons at the left)`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-07', 'default', 'rtl'), 1280, async (p) => {
      // for the team row and the user row: where the first and the last drawing sit between the row's edges, 0 the left, 1 the right
      const got = await p.eval<number[][]>(`['tmenu', 'umenu'].map((m) => { const row = document.querySelector('aside button[commandfor$=".' + m + '"]').parentElement; const r = row.getBoundingClientRect(); const s = [...row.querySelectorAll('svg')].filter((e) => !e.closest('button')); return [s[0], s.at(-1)].map((e) => { const b = e.getBoundingClientRect(); return (b.left + b.width / 2 - r.left) / r.width }) })`)
      for (const [box, chevrons] of got) assert.ok(box > 0.8 && chevrons < 0.2, JSON.stringify(got))
    })
  })

  for (const closed of [false, true]) {
    for (const by of ['click', 'tap'] as const) {
      // while the menu is open the button is under its own words and icons (to show the open fill): a press there must still close the menu and leave it closed
      test(`${style} shadcn.sidebar-07${closed ? ' closed to icons' : ''}: a ${by} on the words of the open user button closes the menu, and the pointer there is the button's`, { timeout: 120_000 }, async () => {
        await withPage(html('shadcn.sidebar-07'), 1280, async (p) => {
          if (closed) { await click(p, TRIGGER); await still(p, 700) }
          if (by === 'tap') await p.send('Emulation.setTouchEmulationEnabled', { enabled: true })
          const BUTTON = 'aside button[commandfor$=".umenu"]'
          const isOpen = `document.querySelector('[popover][id$=".umenu"]').matches(':popover-open')`
          // the name while the sidebar is open, the avatar while it is closed to icons
          const at = await p.eval<{ x: number; y: number }>(`(() => { const row = document.querySelector('${BUTTON}').parentElement; const b = [...row.querySelectorAll('${closed ? 'svg' : 'span'}')].find((e) => !e.closest('button')).getBoundingClientRect(); return { x: b.left + Math.min(b.width, 40) / 2, y: b.top + b.height / 2 } })()`)
          const press = async () => {
            if (by === 'click') await p.click(at.x, at.y)
            else {
              await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
              await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            }
            await still(p, 600)
          }
          await press()
          assert.equal(await p.eval(isOpen), true, 'the first press opens it')
          const [hit, button] = await p.eval<string[]>(`[getComputedStyle(document.elementFromPoint(${at.x}, ${at.y})).cursor, getComputedStyle(document.querySelector('${BUTTON}')).cursor]`)
          await press()
          assert.equal(await p.eval(isOpen), false, 'the second press closes it')
          assert.equal(hit, button, 'the cursor over the words of the open button')
        })
      })
    }
  }

  for (const [block, lookId] of [['shadcn.sidebar', 'default'], ['shadcn.sidebar-07', 'default'], ['shadcn.sidebar-16', 'default'], ['shadcn.sidebar', 'right']] as const) {
    const right = lookId === 'right'
    test(`${style} ${block}${right ? ' right' : ''} right to left: the sidebar is at the ${right ? 'left' : 'right'}, leaves by that side when closed, and no closed page scrolls sideways`, { timeout: 120_000 }, async () => {
      await withPage(html(block, lookId, 'rtl'), 1280, async (p) => {
        const at = () => p.eval<number[]>(`(() => { const a = document.querySelector('aside').getBoundingClientRect(); return [Math.round(a.left), Math.round(a.right), document.documentElement.scrollWidth] })()`)
        assert.deepEqual(await at(), right ? [0, 256, 1280] : [1024, 1280, 1280])
        await p.eval(`(() => { [...document.querySelectorAll('${TRIGGER}')].find((e) => e.checkVisibility()).click(); return true })()`)
        await still(p, 700)
        const [left, edge, width] = await at()
        assert.equal(width, 1280)
        // closed to icons (07) 48 px of it stay at the right edge; offcanvas, nothing does
        if (right) assert.equal(edge, 0)
        else assert.equal(left, block === 'shadcn.sidebar-07' ? 1232 : 1280)
        if (block !== 'shadcn.sidebar-07') return
        // the closed rail holds its icons at its middle and not one letter of a row's name
        const [icons, spans, off, names] = await p.eval<number[]>(`(() => { const all = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility()); const icons = all('aside ul li svg').map((e) => e.getBoundingClientRect()).filter((b) => b.width === 16), spans = all('aside ul li span'); return [icons.length, spans.length, Math.max(...icons.map((b) => Math.abs(b.left + 8 - 1256))), Math.max(...spans.map((e) => e.getBoundingClientRect().width))] })()`)
        // a selector that matches nothing must not pass: the maximum of nothing is under any bound
        assert.deepEqual([icons, spans], [5, 10], 'the icons and row names measured')
        assert.ok(off <= 1, `an icon is ${off} px off the rail's middle`)
        // a button's own label stays as the 1 px a screen reader reads
        assert.ok(names <= 1, `a row name is ${names} px wide in the closed rail`)
      })
    })
  }

  // an offcanvas column's width slide carries its panel: the panel's inner edge (the one facing the content) is the column's all the way, as shadcn's one width of travel is
  for (const [block, lookId, right] of [['shadcn.sidebar', 'default', false], ['shadcn.sidebar', 'right', true], ['shadcn.sidebar-14', 'default', true]] as const) {
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`${style} ${block} ${lookId} ${dir}: half-way through closing, the panel's inner edge is its column's edge`, { timeout: 120_000 }, async () => {
        await withPage(html(block, lookId, dir), 1280, async (p) => {
          const at = `(() => { const a = document.querySelector('aside').getBoundingClientRect(), c = ${SIDE}.getBoundingClientRect(); return [a.left, a.right, c.left, c.right, document.documentElement.scrollWidth] })()`
          const [left, edge, from, to, width] = await frozen(p, `[...document.querySelectorAll('${TRIGGER}')].find((e) => e.checkVisibility()).click()`, at)
          // the sidebar at the right of the screen faces the content with its left edge
          const atRight = right !== (dir === 'rtl')
          assert.ok(to - from > 64 && to - from < 192, `half-way, the column is ${to - from} px wide`)
          assert.ok(Math.abs(atRight ? left - from : edge - to) <= 1, `panel ${left}..${edge}, column ${from}..${to}`)
          assert.deepEqual([Math.round(edge - left), width], [256, 1280])
          await still(p, 300)
          const closed = await p.eval<number[]>(at)
          assert.deepEqual([Math.round(atRight ? closed[0] : closed[1]), closed[4]], [atRight ? 1280 : 0, 1280])
        })
      })
    }
  }

  for (const centre of [true, false]) {
    test(`${style} shadcn.sidebar-09 on a ${centre ? 'centred' : 'bare'} site: a long sender name ends before the date, and a long title stays clear of "Unreads"`, { timeout: 120_000 }, async () => {
      const words = { 'William Smith': 'Alexandria Montgomery-Fitzgerald', 'Alice Smith': 'Customer Success Team at Northwind', Yesterday: 'Yesterday at 10:30 AM', Inbox: 'Quarterly planning and hiring' }
      await withPage(html('shadcn.sidebar-09', 'default', 'ltr', { centre, words }), 1280, async (p) => {
        // what a text paints: the boxes of its words, cut to its own box where that clips
        const got = await p.eval<Record<string, number[][]>>(`(() => {
          const ink = (el) => {
            const g = document.createRange(); g.selectNodeContents(el)
            const b = el.getBoundingClientRect(), cut = getComputedStyle(el).overflow !== 'visible'
            return [...g.getClientRects()].map((r) => cut ? [Math.max(r.left, b.left), Math.min(r.right, b.right), Math.max(r.top, b.top), Math.min(r.bottom, b.bottom)] : [r.left, r.right, r.top, r.bottom]).filter((r) => r[1] - r[0] > 0.5 && r[3] - r[2] > 0.5)
          }
          const say = (t) => [...document.querySelectorAll('aside span, aside p')].find((e) => e.textContent === t && e.checkVisibility())
          const out = {}
          for (const t of ['Alexandria Montgomery-Fitzgerald', 'Customer Success Team at Northwind']) {
            const name = say(t), b = name.getBoundingClientRect()
            out[t] = ink(name)
            out[t + ' date'] = ink(name.nextElementSibling)
            out[t + ' box'] = [[b.height, name.scrollHeight, name.scrollWidth - name.clientWidth, getComputedStyle(name).webkitLineClamp]]
          }
          out.title = ink(say('Quarterly planning and hiring'))
          out.unreads = ink(say('Unreads'))
          return out
        })()`)
        const meet = (a: number[][], b: number[][]) => a.some((p) => b.some((q) => p[0] < q[1] - 0.5 && q[0] < p[1] - 0.5 && p[2] < q[3] - 0.5 && q[2] < p[3] - 0.5))
        for (const t of ['Alexandria Montgomery-Fitzgerald', 'Customer Success Team at Northwind']) {
          assert.ok(!meet(got[t], got[`${t} date`]), `${t}: ${JSON.stringify(got[t])} under its date ${JSON.stringify(got[`${t} date`])}`)
          const [height, full, , clamp] = got[`${t} box`][0] as unknown as [number, number, number, string]
          assert.ok(height < 20 && clamp === '1' && full > height, `${t}: one line cut with "…": ${got[`${t} box`]}`)
        }
        assert.ok(!meet(got.title, got.unreads), `the title ${JSON.stringify(got.title)} under Unreads ${JSON.stringify(got.unreads)}`)
      })
    })
  }

  for (const centre of [true, false]) {
    test(`${style} shadcn.sidebar-11 on a ${centre ? 'centred' : 'bare'} site: a wide badge grows inwards from the row's end, on one line`, { timeout: 120_000 }, async () => {
      for (const words of [{ M: '128', U: 'New' }, { M: '1,204', U: 'New' }] as Record<string, string>[]) {
        await withPage(html('shadcn.sidebar-11', 'default', 'ltr', { centre, words }), 1280, async (p) => {
          const got = await p.eval<[string, number[]][]>(`${JSON.stringify(Object.values(words))}.map((w) => {
            const badge = [...document.querySelectorAll('aside span')].find((e) => e.textContent === w && e.checkVisibility())
            const g = document.createRange(); g.selectNodeContents(badge)
            const t = g.getBoundingClientRect(), b = badge.getBoundingClientRect(), row = badge.closest('li').getBoundingClientRect()
            return [w, [t.left - b.left, b.right - t.right, row.right - b.right, b.width, b.height, t.height]]
          })`)
          for (const [w, [before, after, end, width, height, words]] of got) {
            // the words are inside their box, which ends 4 px in from the row's end (`right-1`) and is one line of 20 px, at least 20 wide
            assert.ok(before >= 3.5 && after >= 3.5 && Math.abs(end - 4) <= 0.5 && width >= 20 && height === 20 && words < 20, `${w}: ${[before, after, end, width, height, words]}`)
          }
        })
      }
    })
  }

  for (const lookId of ['default', 'right'] as const) {
    test(`${style} shadcn.sidebar ${lookId} right to left: the phone sheet slides in from the side it rests at`, { timeout: 120_000 }, async () => {
      await withPage(html('shadcn.sidebar', lookId, 'rtl'), 390, async (p) => {
        const x = `Math.round(document.querySelector('dialog[id$=".sheet"]').getBoundingClientRect().x)`
        const start = await frozen(p, `[...document.querySelectorAll('button[commandfor$=".sheet"]')].find((e) => e.checkVisibility()).click()`, x, 1)
        await p.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
        const rest = await p.eval<number>(x)
        // 390 wide, the sheet 288: the start side of an rtl page is the right one, and a right sheet is at the other
        if (lookId === 'right') assert.ok(rest === 0 && (start as number) < -250, `from ${start} to ${rest}`)
        else assert.ok(rest === 102 && (start as number) > 350, `from ${start} to ${rest}`)
      })
    })
  }

  test(`${style} the header separators of 01 to 11 (and 07 closed) are where shadcn's are (within 1 px)`, { timeout: 600_000 }, async () => {
    // the 1 px wide box right of the trigger: [from the trigger's right, its middle from the trigger's middle, its height]; null when none is drawn (new-york's 03)
    const at = (p: Page, trigger: string) => p.eval<number[] | null>(`(() => { const t = [...document.querySelectorAll('${trigger}')].map((e) => e.getBoundingClientRect()).find((b) => b.width > 0 && b.height < 60); const s = [...document.querySelectorAll('body *')].map((e) => e.getBoundingClientRect()).find((b) => b.width > 0 && b.width <= 1.5 && b.height >= 8 && b.left >= t.right && b.left < t.right + 40 && b.top < t.bottom && b.bottom > t.top); return s ? [s.left - t.right, s.top + s.height / 2 - t.top - t.height / 2, s.height] : null })()`)
    const off: string[] = []
    const screens = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'].map((n) => [`sidebar-${n}`, `shadcn.sidebar-${n}`, false] as const)
    for (const [name, block, close] of [...screens, ['sidebar-07-collapsed', 'shadcn.sidebar-07', true] as const]) {
      let want: number[] | null = null
      await withPage(await refPage(name), 1280, async (p) => { want = await at(p, '[data-sidebar="trigger"]') })
      await withPage(html(block), 1280, async (p) => {
        if (close) { await click(p, TRIGGER); await still(p, 700) }
        const got = await at(p, TRIGGER)
        const w = want as number[] | null
        if (!(got === w || (got && w && got.every((v, i) => Math.abs(v - w[i]) <= 1)))) off.push(`${name}: ${got} against ${w}`)
      })
    }
    assert.deepEqual(off, [])
  })

  test(`${style} shadcn.sidebar-09: the Unreads switch's focus ring is whole (the box that cuts off its words leaves it room)`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-09'), 1280, async (p) => {
      await p.setScheme('light')
      await still(p, 300)
      const b = await p.eval<{ l: number; r: number; t: number; b: number }>(`(() => { const e = document.querySelector('aside input[role=switch]').getBoundingClientRect(); return { l: e.left, r: e.right, t: e.top, b: e.bottom } })()`)
      // 2 px outside each side of the switch
      const points = [[(b.l + b.r) / 2, b.t - 2], [(b.l + b.r) / 2, b.b + 1], [b.l - 2, (b.t + b.b) / 2], [b.r + 1, (b.t + b.b) / 2]]
      const read = async () => {
        const out: string[] = []
        for (const [x, y] of points) {
          const png = await p.shot({ x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 })
          out.push(await p.eval<string>(`new Promise((done) => { const i = new Image(); i.onload = () => { const x = document.createElement('canvas').getContext('2d'); x.drawImage(i, 0, 0); done(x.getImageData(0, 0, 1, 1).data.join()) }; i.src = 'data:image/png;base64,${png}' })`))
        }
        return out
      }
      const rest = await read()
      await p.eval(`(() => { document.querySelector('aside input[role=switch]').focus({ focusVisible: true }); return true })()`)
      await still(p, 500)
      const ring = await read()
      assert.deepEqual(ring.map((v, i) => v !== rest[i]), [true, true, true, true], `ring drawn above, below, left, right: ${rest} -> ${ring}`)
    })
  })

  test(`${style} gap sidebar-dark-scrollbar: 13's dialog opened in light keeps a light classic scrollbar when the page turns dark, shadcn's turns dark`, { timeout: 120_000 }, async () => {
    // [the column's color-scheme, the scrollbar's width, the red of a pixel of its track]
    const read = async (page: string, opener?: string) => {
      let r: [string, number, number] = ['', 0, 0]
      await withPage(page, 1280, async (p) => {
        await p.setScheme('light')
        await still(p, 300)
        if (opener) { await click(p, opener); await still(p, 700) }
        await p.setScheme('dark')
        await still(p, 700)
        const c = await p.eval<{ scheme: string; bar: number; x: number; y: number }>(`(() => { const e = [...document.querySelectorAll('[data-slot="dialog-content"] *, dialog *')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 100); const b = e.getBoundingClientRect(); return { scheme: getComputedStyle(e).colorScheme, bar: e.offsetWidth - e.clientWidth, x: b.right - 7, y: b.bottom - 20 } })()`)
        const png = await p.shot({ x: c.x, y: c.y, width: 1, height: 1 })
        const red = await p.eval<number>(`new Promise((done) => { const i = new Image(); i.onload = () => { const x = document.createElement('canvas').getContext('2d'); x.drawImage(i, 0, 0); done(x.getImageData(0, 0, 1, 1).data[0]) }; i.src = 'data:image/png;base64,${png}' })`)
        r = [c.scheme, c.bar, red]
      })
      return r
    }
    // classic scrollbars, whatever the machine draws by default (macOS with no mouse draws overlay ones)
    const chromeArgs = process.env.CULM_CHROME_ARGS
      process.env.CULM_CHROME_ARGS = '--disable-features=OverlayScrollbar,OverlayScrollbarsMac,FluentOverlayScrollbar'
    try {
      const ref = await read(await refPage('sidebar-13-open'))
      const kit = await read(html('shadcn.sidebar-13'), 'main > div > :nth-child(1) > button')
      assert.deepEqual([ref[0], kit[0]], ['dark', 'dark'], 'both columns are color-scheme dark')
      assert.ok(ref[1] > 0 && kit[1] > 0, `classic scrollbars: ${ref[1]} and ${kit[1]} px wide`)
      assert.ok(ref[2] < 100, `shadcn's track turns dark: ${ref[2]}`)
      assert.ok(kit[2] > 200, `the kit's track stays light: ${kit[2]}; if it turns dark now, close the gap`)
    } finally {
      if (chromeArgs === undefined) delete process.env.CULM_CHROME_ARGS
        else process.env.CULM_CHROME_ARGS = chromeArgs
    }
  })

  if (style === 'new-york')
    test(`${style} gap sidebar-classic-mail-width: with classic scrollbars shadcn's Unreads switch in 09 sits 7 px right of the kit's`, { timeout: 120_000 }, async () => {
      // classic scrollbars, whatever the machine draws by default
      const chromeArgs = process.env.CULM_CHROME_ARGS
      process.env.CULM_CHROME_ARGS = '--disable-features=OverlayScrollbar,OverlayScrollbarsMac,FluentOverlayScrollbar'
      try {
        const right = async (page: string, sel: string) => {
          let r = 0
          await withPage(page, 1280, async (p) => { r = await p.eval<number>(`document.querySelector('${sel}').getBoundingClientRect().right`) })
          return r
        }
        const ref = await right(await refPage('sidebar-09'), '[data-slot="switch"]')
        const kit = await right(html('shadcn.sidebar-09'), 'aside input[role=switch]')
        assert.ok(Math.abs(ref - kit - 7) <= 1, `shadcn ${ref}, the kit ${kit}: if they agree now, close the gap`)
      } finally {
        if (chromeArgs === undefined) delete process.env.CULM_CHROME_ARGS
        else process.env.CULM_CHROME_ARGS = chromeArgs
      }
    })

  if (style !== 'new-york')
    test(`${style} gap sidebar-destructive-hover-dark: in dark the focused Delete Project is filled at 10 %, shadcn's at 20 %`, { timeout: 120_000 }, async () => {
      const alpha = async (page: string, row: string, filled: string) => {
        let a = 0
        await withPage(page, 1280, async (p) => {
          await p.setScheme('dark')
          await still(p, 300)
          await p.eval(`(() => { document.getElementById('w-x1.g1i0pm')?.showPopover(); return true })()`)
          await still(p, 500)
          await p.eval(`(() => { const e = document.querySelector('${row}'); e.tabIndex = 0; e.focus({ focusVisible: true }); return true })()`)
          await still(p, 500)
          const colour = await p.eval<string>(`(() => { const e = document.querySelector('${row}'); return getComputedStyle(${filled}).backgroundColor })()`)
          a = (await bytes(p, colour))[3] / 255
        })
        return a
      }
      const ref = await alpha(await refPage('sidebar-07-project-menu'), '[data-variant="destructive"]', 'e')
      // the kit's menu is shown first, and its row takes the fill round the focused button
      const kit = await alpha(html('shadcn.sidebar-07'), '[id="w-x1.g1i0pm"] > :last-child button', 'e.parentElement')
      assert.ok(Math.abs(ref - 0.2) < 0.02 && Math.abs(kit - 0.1) < 0.02, `shadcn ${ref}, the kit ${kit}: if they agree now, close the gap`)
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
      // the button's own name for a screen reader (a visually hidden 1 px span) is not drawn
      if (el.getBoundingClientRect().width <= 1.5 && /(clip|hidden)/.test(cs.overflowX)) continue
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
      if (hit && !scope.contains(hit) && !hit.contains(el)) out.push('covered: ' + t + ' by ' + hit.tagName + '.' + hit.className + ' from ' + el.tagName)
    }
    return out
  })()`
  const faults = (scope: string) => TEXT_FAULTS.replace('SCOPE', JSON.stringify(scope))

  test(`${style} the sidebar screens: no visible text is clipped or covered (open, 1280 px, and in the phone's sheet)`, { timeout: 240_000 }, async () => {
    for (const block of ['shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-04', 'shadcn.sidebar-14', 'shadcn.sidebar-10', 'shadcn.sidebar-09', 'shadcn.sidebar-11', 'shadcn.sidebar-16']) {
      await withPage(html(block), 1280, async (p) => {
        // sidebar-10's long page names are clipped at the button's edge where shadcn draws an ellipsis (gap sidebar-truncate): those, and only those, are allowed
        // sidebar-09's rail hides its buttons' names past the 32 px square, and the switch's own words are cut off beside it (both as shadcn draws them, or does not)
        const rail = /^(clipped|covered): (Acme Inc|Inbox|Drafts|Sent|Junk|Trash|shadcn) by (\S+ 40,|P\.c|DIV\.c|A\.c|SPAN\.c)|^clipped: Unreads by (LABEL|DIV|ASIDE) 343,/
        // the teasers are cut after two lines (`line-clamp-2`), as shadcn's; the switch's own words are cut beside it and lie under the words drawn before it
        const teaser = (f: string) => { const m = /^clipped: (.*) by SPAN 65,/.exec(f); return !!m && MAILS.some(([, , , t]) => t.split('\n').includes(m[1])) }
        const unreads = (f: string) => /^covered: Unreads by .* from LABEL$/.test(f)
        const got = (await p.eval<string[]>(faults('aside'))).filter((f) => !(block === 'shadcn.sidebar-10' && /^clipped: [^ ].{22,} by /.test(f)) && !(block === 'shadcn.sidebar-09' && (rail.test(f) || teaser(f) || unreads(f))))
        assert.deepEqual(got, [], `${block} at 1280`)
      })
      await withPage(html(block), 390, async (p) => {
        await click(p, 'button[commandfor="w-x1.sheet"]')
        await still(p, 900)
        const got = (await p.eval<string[]>(faults('dialog'))).filter((f) => !(block === 'shadcn.sidebar-10' && /^clipped: [^ ].{22,} by /.test(f)) && !(block === 'shadcn.sidebar-09' && /(Acme Inc|Inbox|Drafts|Sent|Junk|Trash|shadcn) by /.test(f)))
        assert.deepEqual(got, [], `${block} in the sheet`)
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
      await still(p, 700)
      assert.equal(await p.eval(`getComputedStyle(${LIST}).display`), 'none', 'the links are gone')
      assert.equal(await p.eval(`document.querySelector('${LABEL}').getAttribute('aria-expanded')`), 'false')
      await click(p, LABEL)
      await still(p, 700)
      assert.equal(await p.eval(`getComputedStyle(${LIST}).display !== 'none'`), true, 'open again')
    })
  })

  test(`${style} shadcn.sidebar-05: an item opens its sub-menu and swaps its plus for a minus; only the second starts open`, { timeout: 120_000 }, async () => {
    await withPage(html('shadcn.sidebar-05'), 1280, async (p) => {
      const BTN = (i: number) => `aside button[data-s-on="click:toggle:fg0i${i}"]`
      const state = (i: number) => p.eval<{ open: string; sub: boolean; marks: string[] }>(`(() => { const b = document.querySelector('${BTN(i)}'); const sub = b.closest('li').querySelector('ul'); return { open: b.getAttribute('aria-expanded'), sub: !!sub && getComputedStyle(sub).display !== 'none', marks: [...b.parentElement.querySelectorAll(':scope > svg')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.querySelector('path').getAttribute('d')) } })()`)
      assert.deepEqual((await Promise.all([0, 1, 2, 3, 4].map(state))).map((x) => x.open), ['false', 'true', 'false', 'false', 'false'])
      assert.deepEqual(await state(0), { open: 'false', sub: false, marks: ['M5 12h14M12 5v14'] })
      assert.deepEqual(await state(1), { open: 'true', sub: true, marks: ['M5 12h14'] })
      await click(p, BTN(0))
      await still(p, 400)
      assert.deepEqual(await state(0), { open: 'true', sub: true, marks: ['M5 12h14'] })
      await click(p, BTN(1))
      await still(p, 400)
      assert.deepEqual(await state(1), { open: 'false', sub: false, marks: ['M5 12h14M12 5v14'] })
    })
  })

  test(`${style} shadcn.sidebar-06: an item opens its menu of links beside it and keeps its fill; on a phone the menu rests 4 px below, aligned to the end`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-06'), 1280, async (p) => {
      const B = 'button[commandfor="w-x1.g0i1pm"]'
      await click(p, B)
      // the pointer away: a hovered button is filled anyway
      await p.hover(900, 600)
      await still(p, 700)
      const r = await p.eval<{ open: boolean; x: number; gap: number; w: number; links: number; expanded: string | null; fill: string }>(`(() => { const m = document.getElementById('w-x1.g0i1pm'); const b = document.querySelector('${B}'); const mr = m.getBoundingClientRect(), br = b.getBoundingClientRect(); return { open: m.matches(':popover-open'), x: Math.round(mr.x - br.right), gap: Math.round(mr.top - br.top), w: Math.round(mr.width), links: m.querySelectorAll('a').length, expanded: b.getAttribute('aria-expanded'), fill: getComputedStyle(b).backgroundColor } })()`)
      assert.equal(r.open, true)
      assert.equal(r.x, 4, 'beside its button, 4 px away')
      assert.ok(r.w >= 224, `min-w-56: ${r.w}`)
      assert.equal(r.links, 12, 'the twelve links of Build Your Application')
      assert.notEqual(r.fill, 'rgba(0, 0, 0, 0)', 'the open item keeps its fill')
      let want = ''
      await withPage(await refPage('sidebar-06'), 1280, async (q) => {
        want = await q.eval<string>(`(() => { const b = document.querySelectorAll('[data-sidebar=menu] [aria-haspopup=menu]')[1]; b.style.transition = 'none'; for (const [k, v] of ${JSON.stringify(style === 'new-york' ? [['data-state', 'open'], ['aria-expanded', 'true']] : [['aria-expanded', 'true'], ['data-popup-open', ''], ['data-pressed', '']])}) b.setAttribute(k, v); return getComputedStyle(b).backgroundColor })()`)
      })
      assert.deepEqual(await bytes(p, r.fill), await bytes(p, want), `the open item's fill is shadcn's (${r.fill} against ${want})`)
      await p.key('Escape', 'Escape', 27)
      await still(p, 500)
      assert.equal(await p.eval(`document.getElementById('w-x1.g0i1pm').matches(':popover-open')`), false)
    })
    await withPage(html('shadcn.sidebar-06'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 900)
      const B = 'button[commandfor="w-x1.mg0i0pm"]'
      await click(p, B)
      await still(p, 700)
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
      await still(p, 700)
      assert.notEqual(await p.eval(sub(1)), 'none')
      // the row's own link is not the toggle
      assert.equal(await p.eval(`document.querySelector('${ACT(1)}').parentElement.querySelector('a') !== null`), true)
      // the secondary group (Support, Feedback) is at the bottom: its last row ends within 8 px of the footer
      const gap = await p.eval<number>(`(() => { const rows = [...document.querySelectorAll('aside a')].filter((a) => a.textContent === 'Feedback'); const f = [...document.querySelectorAll('aside button')].find((b) => b.textContent.includes('shadcn')); return Math.round(f.getBoundingClientRect().top - rows[0].getBoundingClientRect().bottom) })()`)
      assert.ok(gap >= 0 && gap <= 18, `secondary group at the bottom: ${gap}`)
      await click(p, `main > div > div > :nth-child(2) ${TRIGGER}`)
      await still(p, 700)
      const margin = await p.eval<number>(`Math.round(document.querySelector('main > div > div > :nth-child(2)').getBoundingClientRect().left)`)
      assert.equal(margin, 8, 'peer-data-[state=collapsed]:ml-2')
    })
  })

  test(`${style} shadcn.sidebar-04: the floating sidebar is 19rem wide and closes to nothing in 200 ms linear (part-way proved), its sub-menus have no rule, and the phone's sheet stays 288`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-04'), 1280, async (p) => {
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [304, 304])
      const sub = await p.eval<{ left: number; border: string }>(`(() => { const l = document.querySelector('aside ul ul'); return { left: Math.round(l.getBoundingClientRect().left - l.parentElement.getBoundingClientRect().left), border: getComputedStyle(l).borderLeftWidth } })()`)
      assert.equal(sub.border, '0px', 'border-l-0')
      assert.equal(sub.left, 1, 'ml-0 with translate-x-px')
      const closing = await frozen(p, `document.querySelector('${TRIGGER}').click()`, `[${WIDTH}, ${INSET_LEFT}]`)
      assert.ok(Math.abs(closing[0] - 152) <= 2, `half closed: ${closing}`)
      assert.equal(closing[0], closing[1], 'the inset is pushed by the sidebar')
      await still(p, 500)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${INSET_LEFT}]`), [0, 0])
    })
    await withPage(html('shadcn.sidebar-04'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 900)
      assert.equal(await p.eval(`Math.round(document.getElementById('w-x1.sheet').getBoundingClientRect().width)`), 288)
    })
  })

  test(`${style} shadcn.sidebar-14: the sidebar is on the right, the trigger is at the end of the header, the width closes in 200 ms linear (part-way proved) and the sheet comes from the right`, { timeout: 180_000 }, async () => {
    const RIGHT = `Math.round(document.querySelector('main > div > div > :nth-child(2)').getBoundingClientRect().right)`
    await withPage(html('shadcn.sidebar-14'), 1280, async (p) => {
      assert.deepEqual(await p.eval(`[${WIDTH}, ${RIGHT}, Math.round(document.querySelector('aside').getBoundingClientRect().left)]`), [256, 1024, 1024])
      const trig = await p.eval<{ right: number; header: number }>(`(() => { const b = document.querySelector('main > div > div > :nth-child(2) ${TRIGGER}').getBoundingClientRect(); const h = document.querySelector('main > div > div > :nth-child(2) > :first-child').getBoundingClientRect(); return { right: Math.round(b.right), header: Math.round(h.right) } })()`)
      assert.equal(trig.header - trig.right, 12, '-mr-1 in px-4: 12 px from the header end')
      const closing = await frozen(p, `document.querySelector('main > div > div > :nth-child(2) ${TRIGGER}').click()`, `[${WIDTH}, ${RIGHT}]`)
      assert.ok(Math.abs(closing[0] - 128) <= 2, `half closed: ${closing}`)
      assert.equal(closing[1], 1280 - closing[0], 'the inset is pushed by the sidebar')
      await still(p, 500)
      assert.deepEqual(await p.eval(`[${WIDTH}, ${RIGHT}, document.querySelector('aside').getBoundingClientRect().left >= 1280]`), [0, 1280, true])
    })
    await withPage(html('shadcn.sidebar-14'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 900)
      assert.deepEqual(await p.eval(`(() => { const r = document.getElementById('w-x1.sheet').getBoundingClientRect(); return [Math.round(r.right) === document.documentElement.clientWidth, Math.round(r.width)] })()`), [true, 288], 'the sheet is 288 wide and ends at the right edge')
      await p.key('Escape', 'Escape', 27)
      await still(p, 700)
      assert.equal(await p.eval(`document.getElementById('w-x1.sheet').open`), false)
      assert.equal(await p.eval(`document.activeElement.getAttribute('commandfor')`), 'w-x1.sheet', 'the focus returns to the button')
    })
  })

  /** A real mouse wheel over a point. */
  const wheel = (p: Page, x: number, y: number, deltaY: number) => p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY })
  const tab = async (p: Page, shift = false) => {
    await p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 })
    await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 })
  }

  test(`${style} shadcn.sidebar-13: the dialog opens on a click with the focus inside, Tab stays inside, the content scrolls and the page does not, Escape and the backdrop close it and return the focus`, { timeout: 240_000 }, async () => {
    const OPEN = 'main > div > :nth-child(1) > button'
    const DLG = `document.querySelector('dialog')`
    await withPage(html('shadcn.sidebar-13'), 1280, async (p) => {
      assert.equal(await p.eval(`${DLG}.open`), false, 'closed at first')
      await click(p, OPEN)
      await still(p, 700)
      assert.equal(await p.eval(`${DLG}.open`), true)
      assert.equal(await p.eval(`${DLG}.contains(document.activeElement)`), true, 'the focus moved into the dialog')
      assert.equal(await p.eval(`document.activeElement.textContent`), 'Notifications', 'the first link has it')
      // Tab cycles inside the modal dialog: 40 presses forward, 5 back, and the focus never leaves it
      // (a native modal dialog hands the focus to the browser's own controls after its last element and takes it back: the page's activeElement is then the body, never an element of the inert page)
      const inside = `(${DLG}.contains(document.activeElement) || document.activeElement === document.body)`
      for (let i = 0; i < 40; i++) { await tab(p); assert.equal(await p.eval(inside), true, `Tab ${i}`) }
      for (let i = 0; i < 5; i++) { await tab(p, true); assert.equal(await p.eval(inside), true, `Shift+Tab ${i}`) }
      // the placeholder boxes scroll in their own column (a real wheel), the page and the sidebar do not move
      const geo = await p.eval<{ x: number; y: number; sc: number }>(`(() => { const s = [...${DLG}.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY)).sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight))[0]; const b = s.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, sc: s.scrollHeight - s.clientHeight } })()`)
      assert.ok(geo.sc > 100, `the content column has room to scroll: ${geo.sc}`)
      await wheel(p, geo.x, geo.y, 300)
      await still(p, 300)
      const after = await p.eval<{ col: number; page: number; side: number }>(`(() => { const sc = [...${DLG}.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY)); return { col: Math.max(...sc.map((e) => e.scrollTop)), page: Math.round(window.scrollY), side: Math.round(document.querySelector('dialog aside, dialog > div > div')?.scrollTop ?? 0) } })()`)
      assert.ok(after.col >= 100, `the column scrolled: ${after.col}`)
      assert.equal(after.page, 0, 'the page did not scroll')
      await p.key('Escape', 'Escape', 27)
      await still(p, 600)
      assert.equal(await p.eval(`${DLG}.open`), false, 'Escape closes it')
      assert.equal(await p.eval(`document.activeElement.textContent`), 'Open Dialog', 'the focus is back on the trigger')
      // the backdrop closes it too; the close button as well
      await click(p, OPEN)
      await still(p, 700)
      await p.click(20, 20)
      await still(p, 600)
      assert.equal(await p.eval(`${DLG}.open`), false, 'a click on the backdrop closes it')
      await click(p, OPEN)
      await still(p, 700)
      await click(p, 'dialog button[commandfor="w-x1.panel"]')
      await still(p, 600)
      assert.equal(await p.eval(`${DLG}.open`), false, 'the close button closes it')
    })
    await withPage(html('shadcn.sidebar-13'), 390, async (p) => {
      await click(p, OPEN)
      await still(p, 700)
      const r = await p.eval<{ side: string; w: number; left: number }>(`(() => { const d = ${DLG}.getBoundingClientRect(); const a = document.querySelector('dialog [id$="side"], dialog > div > :first-child'); return { side: document.querySelector('dialog a').getClientRects().length === 0 ? 'none' : 'shown', w: Math.round(d.width), left: Math.round(d.left) } })()`)
      assert.equal(r.side, 'none', 'the sidebar is not drawn below 768 px')
      assert.equal(r.w, 358, '100% - 2rem')
      await p.key('Escape', 'Escape', 27)
      await still(p, 600)
      assert.equal(await p.eval(`${DLG}.open`), false)
    })
  })

  if (style === 'rhea')
    test(`rhea shadcn.sidebar-10: the team button is as wide as shadcn's (end padding 10, within 1 px)`, { timeout: 180_000 }, async () => {
      let want = 0
      await withPage(await refPage('sidebar-10'), 1280, async (p) => {
        want = await p.eval<number>(`[...document.querySelectorAll('[data-sidebar="menu-button"]')].find((e) => e.textContent.includes('Acme Inc')).getBoundingClientRect().width`)
      })
      await withPage(html('shadcn.sidebar-10'), 1280, async (p) => {
        const got = await p.eval<number>(`document.querySelector('aside button[commandfor$=".tmenu"]').getBoundingClientRect().width`)
        assert.ok(want > 0 && Math.abs(got - want) <= 1, `the team button is ${got} px wide, shadcn's ${want}`)
      })
    })

  test(`${style} shadcn.sidebar-10: the favourite's action is clear until it is hovered or focused and opens a menu beside the row; a workspace folds (chevron turning in 150 ms, part-way proved); the team menu and the page popover open at 4 px`, { timeout: 300_000 }, async () => {
    await withPage(html('shadcn.sidebar-10'), 1280, async (p) => {
      const ACT = 'aside button[commandfor$=".g0i1pm"]'
      assert.equal(await p.eval(`getComputedStyle(document.querySelector('${ACT}')).opacity`), '0', 'clear at rest')
      const c = await centre(p, ACT)
      await p.hover(c.x, c.y)
      await wait(200)
      assert.equal(await p.eval(`getComputedStyle(document.querySelector('${ACT}')).opacity`), '1', 'shown under the pointer')
      assert.equal(await p.eval(`getComputedStyle(document.querySelector('${ACT}').closest('li').querySelector('a, button').parentElement).backgroundColor`), 'rgba(0, 0, 0, 0)', 'no fill on the row under the hovered action')
      await p.click(c.x, c.y)
      await still(p, 700)
      const m = await p.eval<{ open: boolean; dx: number; w: number; rows: number }>(`(() => { const e = document.getElementById('w-x1.g0i1pm'); const b = document.querySelector('${ACT}'); const mr = e.getBoundingClientRect(); const row = b.parentElement.getBoundingClientRect(); return { open: e.matches(':popover-open'), dx: Math.round(mr.left - row.right), w: Math.round(mr.width), rows: e.querySelectorAll('a, button').length } })()`)
      assert.equal(m.open, true)
      // the menu is placed 4 px from the action (the opener), which ends 4 px inside the row: its left edge is the row's right edge
      assert.ok(Math.abs(m.dx) <= 1, `beside its row: ${m.dx}`)
      assert.equal(m.w, 224, 'w-56')
      assert.equal(m.rows, 4, 'Remove from Favorites, Copy Link, Open in New Tab, Delete')
      await p.key('Escape', 'Escape', 27)
      await still(p, 500)
      // a workspace: its chevron (at the row's start) folds the sub-menu
      const W = 'aside button[data-s-on="click:toggle:fg1i0"]'
      assert.equal(await p.eval(`document.querySelector('${W}').getAttribute('aria-expanded')`), 'false', 'folded at first')
      const sub = `getComputedStyle(document.querySelector('${W}').parentElement.querySelector('ul')).display`
      assert.equal(await p.eval(sub), 'none')
      const turning = await frozen(p, `document.querySelector('${W}').click()`, `new DOMMatrix(getComputedStyle(document.querySelector('${W}').querySelector('svg')).transform).a`, 75)
      assert.ok(turning > 0.01 && turning < 0.99, `the chevron is part-way round: cos ${turning}`)
      assert.equal(await p.eval(`getComputedStyle(document.querySelector('${W}').querySelector('svg')).transitionDuration`), '0.15s')
      await still(p, 500)
      assert.notEqual(await p.eval(sub), 'none', 'open')
      assert.equal(await p.eval(`document.querySelector('${W}').parentElement.querySelectorAll(':scope > ul a').length`), 3)
      // the team menu: under its button, 256 wide
      await click(p, 'aside button[commandfor$=".tmenu"]')
      await still(p, 700)
      const t = await p.eval<{ gap: number; w: number; rows: number }>(`(() => { const e = document.getElementById('w-x1.tmenu'); const b = document.querySelector('aside button[commandfor$=".tmenu"]'); const mr = e.getBoundingClientRect(), br = b.getBoundingClientRect(); return { gap: Math.round(mr.top - br.bottom), w: Math.round(mr.width), rows: e.querySelectorAll('button').length } })()`)
      assert.deepEqual([t.gap, t.w, t.rows], [4, 256, 4], 'under the button, w-64, three teams and Add team')
      await p.key('Escape', 'Escape', 27)
      await still(p, 500)
      // the page's popover: under its button, aligned to its end, 224 wide, 13 rows
      await click(p, 'button[commandfor$=".apop"]')
      await still(p, 700)
      const a = await p.eval<{ gap: number; end: number; w: number; rows: number }>(`(() => { const e = document.getElementById('w-x1.apop'); const b = document.querySelector('button[commandfor$=".apop"]'); const mr = e.getBoundingClientRect(), br = b.getBoundingClientRect(); return { gap: Math.round(mr.top - br.bottom), end: Math.round(mr.right - br.right), w: Math.round(mr.width), rows: e.querySelectorAll('button').length } })()`)
      assert.deepEqual([a.gap, a.end, a.w, a.rows], [4, 0, 224, 13])
      await p.key('Escape', 'Escape', 27)
      await still(p, 500)
      assert.equal(await p.eval(`document.getElementById('w-x1.apop').matches(':popover-open')`), false)
    })
    await withPage(html('shadcn.sidebar-10'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 900)
      const B = 'button[commandfor="w-x1.mg0i0pm"]'
      // a phone has no hover: shadcn's `md:opacity-0` leaves every action, chevron and plus drawn in the sheet
      const faded = await p.eval<string[]>(`[...document.querySelectorAll('dialog li button')].filter((b) => getComputedStyle(b).opacity !== '1').map((b) => b.id || b.textContent)`)
      assert.deepEqual(faded, [])
      await click(p, B)
      await still(p, 700)
      const g = await p.eval<{ gap: number; end: number }>(`(() => { const m = document.getElementById('w-x1.mg0i0pm').getBoundingClientRect(); const b = document.querySelector('${B}').getBoundingClientRect(); return { gap: Math.min(Math.abs(m.top - b.bottom), Math.abs(b.top - m.bottom)), end: Math.round(m.right - b.right) } })()`)
      assert.ok(Math.abs(g.gap - 4) <= 0.6, `gap ${g.gap}`)
      assert.ok(Math.abs(g.end) <= 1, `aligned to the button's end: ${g.end}`)
    })
  })

  test(`${style} the rows end a long name in an ellipsis; the button over the row keeps the click, the name (once as a link), the fills and the ring`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-10'), 1280, async (p) => {
      await p.setScheme('light')
      await still(p, 300)
      const NAME = 'Project Management & Task Tracking'
      const info = () => p.eval<{ ellipsis: boolean; room: number; hit: string; hitEnd: string; links: number; texts: number }>(`(() => {
        const t = [...document.querySelectorAll('aside li span')].find((e) => e.textContent === ${JSON.stringify(NAME)} && getComputedStyle(e).webkitLineClamp === '1')
        const li = t.closest('li'); const a = li.querySelector('a'); const lb = li.getBoundingClientRect(); const tb = t.getBoundingClientRect()
        const at = (x) => document.elementFromPoint(x, lb.top + lb.height / 2)
        return { ellipsis: t.scrollHeight > t.clientHeight, room: Math.round(lb.right - tb.right), hit: at(tb.left + 20) === a || a.contains(at(tb.left + 20)) ? 'a' : 'other', hitEnd: (at(lb.right - 2) === a || a.contains(at(lb.right - 2))) ? 'a' : at(lb.right - 2)?.tagName, links: [...document.querySelectorAll('aside a')].filter((x) => x.textContent === ${JSON.stringify(NAME)}).length, texts: [...document.querySelectorAll('aside span')].filter((x) => x.textContent === ${JSON.stringify(NAME)} && getComputedStyle(x).display !== 'none').length }
      })()`)
      const i = await info()
      assert.equal(i.ellipsis, true, 'the name is cut by clampLines (it does not fit)')
      assert.ok(i.room >= 32, `the name stops 32 px (pr-8) before the row's end: ${i.room}`)
      assert.equal(i.hit, 'a', 'a click on the name is a click on the link')
      assert.equal(i.links, 1, 'one link carries the name')
      // the accessibility tree: the link is named by its own text once (the visible text beside it is a second, plain text node: gap sidebar-name-twice)
      const ax = (await p.send('Accessibility.getFullAXTree')) as { nodes: { role?: { value?: string }; name?: { value?: string } }[] }
      assert.equal(ax.nodes.filter((n) => n.role?.value === 'link' && n.name?.value === NAME).length, 1, 'one link named by the row')
      // hover: the row's fill and the text's colour are the accent's
      const t = await p.eval<{ x: number; y: number }>(`(() => { const t = [...document.querySelectorAll('aside li span')].find((e) => e.textContent === ${JSON.stringify(NAME)} && getComputedStyle(e).webkitLineClamp === '1'); const b = t.closest('li').getBoundingClientRect(); return { x: b.left + 60, y: b.top + b.height / 2 } })()`)
      const rest = await p.eval<string[]>(`(() => { const t = [...document.querySelectorAll('aside li span')].find((e) => e.textContent === ${JSON.stringify(NAME)} && getComputedStyle(e).webkitLineClamp === '1'); return [getComputedStyle(t.parentElement).backgroundColor, getComputedStyle(t).color] })()`)
      await p.hover(t.x, t.y)
      await still(p, 400)
      const over = await p.eval<string[]>(`(() => { const t = [...document.querySelectorAll('aside li span')].find((e) => e.textContent === ${JSON.stringify(NAME)} && getComputedStyle(e).webkitLineClamp === '1'); return [getComputedStyle(t.parentElement).backgroundColor, getComputedStyle(t).color] })()`)
      assert.notEqual(over[0], rest[0], 'the row takes the fill under the pointer')
      // the text takes the accent's colour: the open page's row (Home) is drawn in it
      const cur = await p.eval<string>(`getComputedStyle([...document.querySelectorAll('aside li span')].find((e) => e.textContent === 'Home' && getComputedStyle(e).webkitLineClamp === '1')).color`)
      assert.equal(over[1], cur, 'the text takes the accent colour under the pointer')
      // the keyboard ring is on the button over the row, as wide as the row
      const ring = await p.eval<{ shadow: string; w: number; rw: number }>(`(() => { const a = document.querySelector('aside li a'); a.focus(); return { shadow: getComputedStyle(a).boxShadow, w: a.getBoundingClientRect().width, rw: a.closest('li').getBoundingClientRect().width } })()`)
      void ring
      await p.eval(`document.activeElement.blur(); document.querySelector('aside li a').focus()`)
      await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      const f = await p.eval<{ shadow: string; w: number; rw: number }>(`(() => { const a = document.activeElement; return { shadow: getComputedStyle(a).boxShadow, w: Math.round(a.getBoundingClientRect().width), rw: Math.round(a.closest('li').getBoundingClientRect().width) } })()`)
      assert.notEqual(f.shadow, 'none', 'the focused row has a ring')
      assert.equal(f.w, f.rw, 'the ring is as wide as the row')
    })
  })

  test(`${style} shadcn.sidebar-11: folders of the flat tree open and close; closing one and opening it again keeps the folders inside as they were; the chevron turns in 150 ms`, { timeout: 180_000 }, async () => {
    await withPage(html('shadcn.sidebar-11'), 1280, async (p) => {
      const B = (n: string) => `[...document.querySelectorAll('aside button, aside a')].find((b) => b.textContent.trim() === ${JSON.stringify(n)})`
      const shown = (n: string) => p.eval<boolean>(`(() => { const b = ${B(n)}; return !!b && getComputedStyle(b.closest('li')).display !== 'none' })()`)
      const expanded = (n: string) => p.eval<string>(`${B(n)}.getAttribute('aria-expanded')`)
      const click = async (n: string) => { const r = await p.eval<{ x: number; y: number }>(`(() => { const b = ${B(n)}.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`); await p.click(r.x, r.y); await still(p, 400) }
      assert.deepEqual([await expanded('app'), await expanded('components'), await expanded('ui')], ['false', 'true', 'true'])
      assert.deepEqual(await Promise.all(['api', 'button.tsx', 'card.tsx', 'header.tsx', 'footer.tsx'].map(shown)), [false, true, true, true, true])
      await click('ui')
      assert.deepEqual(await Promise.all(['button.tsx', 'card.tsx', 'header.tsx'].map(shown)), [false, false, true])
      assert.equal(await expanded('ui'), 'false')
      await click('components')
      assert.deepEqual(await Promise.all(['ui', 'header.tsx', 'footer.tsx', 'button.tsx'].map(shown)), [false, false, false, false])
      await click('components')
      // the folder inside stays closed: its own state, as each Collapsible has its own
      assert.deepEqual(await Promise.all(['ui', 'header.tsx', 'button.tsx'].map(shown)), [true, true, false])
      assert.equal(await expanded('ui'), 'false')
      await click('ui')
      assert.deepEqual(await Promise.all(['button.tsx', 'card.tsx'].map(shown)), [true, true])
      // a folder two levels down opens with its parents: app, api, hello
      await click('app')
      await click('api')
      await click('hello')
      assert.equal(await shown('route.ts'), true)
      await click('api')
      assert.equal(await shown('route.ts'), false)
      await click('api')
      assert.equal(await shown('route.ts'), true, 'hello was left open')
      // the chevron turns 90 degrees over 150 ms
      const t = await p.eval<string>(`(() => { const b = ${B('lib')}; const sv = b.closest('li').querySelector(':scope > svg'); const cs = getComputedStyle(sv); return cs.transitionDuration + ' ' + cs.transitionProperty })()`)
      assert.equal(t, '0.15s transform')
      const turned = await frozen(p, `(${B('lib')}).click()`, `new DOMMatrix(getComputedStyle((${B('lib')}).closest('li').querySelector(':scope > svg')).transform).a`)
      assert.ok(turned > 0.01 && turned < 0.99, `the chevron is part-way round: cos ${turned}`)
    })
  })

  test(`${style} shadcn.sidebar-16: the site header's trigger slides the sidebar out under the header in 200 ms (part-way proved) and the inset takes the width; the header stays on a scroll; a phone opens the sheet from it`, { timeout: 180_000 }, async () => {
    const PANEL = `document.querySelector('aside')`
    const GAP = `${PANEL}.previousElementSibling`
    const read = `[Math.round(${GAP}.getBoundingClientRect().width), Math.round(${PANEL}.getBoundingClientRect().left), Math.round(${PANEL}.nextElementSibling.getBoundingClientRect().left)]`
    await withPage(html('shadcn.sidebar-16'), 1280, async (p) => {
      assert.deepEqual(await p.eval(read), [256, 0, 256])
      assert.equal(await p.eval(`Math.round(${PANEL}.getBoundingClientRect().top)`), 56, 'under the site header (top-(--header-height))')
      const half = await frozen(p, `document.querySelector('main ${TRIGGER}').click()`, read)
      assert.ok(half[0] > 0 && half[0] < 256 && half[1] < 0 && half[1] > -256, `part-way: ${half}`)
      await still(p, 400)
      assert.deepEqual(await p.eval(read), [0, -256, 0])
      await click(p, `main ${TRIGGER}`)
      await still(p, 500)
      assert.deepEqual(await p.eval(read), [256, 0, 256])
      await p.eval('window.scrollTo(0, 300)')
      await wait(100)
      assert.deepEqual(await p.eval(`[Math.round(document.querySelector('main ${TRIGGER}').getBoundingClientRect().top) >= 0, Math.round(${PANEL}.getBoundingClientRect().top)]`), [true, 56])
    })
    await withPage(html('shadcn.sidebar-16'), 390, async (p) => {
      assert.equal(await p.eval(`getComputedStyle(${PANEL}).display`), 'none', 'no desktop sidebar on a phone')
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 800)
      assert.equal(await p.eval(`document.querySelector('dialog').open`), true)
      await p.key('Escape', 'Escape', 27)
      await still(p, 800)
      assert.equal(await p.eval(`document.querySelector('dialog').open`), false)
    })
  })

  test(`${style} shadcn.sidebar-09: a folder opens the closed sidebar, takes the fill and titles the list; its tooltip shows open or closed; the switch, the user menu, a mail's hover; a phone's sheet holds the rail only`, { timeout: 180_000 }, async () => {
    const F = (i: number) => `[...document.querySelectorAll('aside ul button')][${i}]`
    await withPage(html('shadcn.sidebar-09'), 1280, async (p) => {
      const rect = (e: string) => p.eval<{ x: number; y: number }>(`(() => { const b = (${e}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
      const title = () => p.eval<string[]>(`[...document.querySelectorAll('aside p')].filter((e) => ['Inbox', 'Drafts', 'Sent', 'Junk', 'Trash'].includes(e.textContent) && getComputedStyle(e).display !== 'none').map((e) => e.textContent)`)
      const fill = (i: number) => p.eval<string>(`getComputedStyle(${F(i)}).backgroundColor`)
      const mails = () => p.eval<string>(`[...document.querySelectorAll('aside a')].filter((a) => /AM|ago|Yesterday/.test(a.textContent)).map((a) => a.textContent).join('|')`)
      const before = await mails()
      assert.deepEqual(await title(), ['Inbox'])
      const rest = await fill(1)
      await click(p, `main ${TRIGGER}`)
      await still(p, 500)
      assert.equal(await p.eval(WIDTH), 48, 'closed to the rail (--sidebar-width-icon)')
      const { x, y } = await rect(F(1))
      await p.hover(x, y)
      await still(p, 700)
      const tip = () => p.eval<[boolean, string]>(`(() => { const t = [...document.querySelectorAll(':popover-open')]; return [t.length === 1, t[0] ? t[0].textContent.trim() : ''] })()`)
      assert.deepEqual(await tip(), [true, 'Drafts'], 'the tooltip, closed')
      await p.click(x, y)
      await still(p, 600)
      assert.equal(await p.eval(WIDTH), 350, 'a folder opens the sidebar')
      assert.deepEqual(await title(), ['Drafts'])
      assert.notEqual(await fill(1), rest)
      assert.equal(await fill(0), rest, 'Inbox is no longer filled')
      // gap sidebar-mail-order: shadcn shuffles and shortens the list here; this fails when the kit can
      assert.equal(await mails(), before)
      await p.hover(900, 700)
      await still(p, 600)
      const two = await rect(F(2))
      await p.hover(two.x, two.y)
      await still(p, 700)
      assert.deepEqual(await tip(), [true, 'Sent'], 'the tooltip, open')
      await p.hover(900, 700)
      await still(p, 600)
      const sw = `document.querySelector('aside input[type=checkbox]')`
      const { x: sx, y: sy } = await rect(sw)
      await p.click(sx, sy)
      await still(p, 400)
      assert.equal(await p.eval(`${sw}.checked`), true)
      const mail = `[...document.querySelectorAll('aside a')].find((a) => a.textContent.includes('Meeting Tomorrow'))`
      const bg = () => p.eval<string>(`getComputedStyle(${mail}).backgroundColor`)
      const off = await bg()
      const m = await rect(mail)
      await p.hover(m.x, m.y)
      await still(p, 400)
      assert.notEqual(await bg(), off, 'a mail fills under the pointer')
      await click(p, '[popovertarget="w-x1.umenu"], [commandfor="w-x1.umenu"]')
      await still(p, 500)
      assert.equal(await p.eval(`document.getElementById('w-x1.umenu').matches(':popover-open')`), true)
    })
    await withPage(html('shadcn.sidebar-09'), 390, async (p) => {
      await click(p, 'button[commandfor="w-x1.sheet"]')
      await still(p, 900)
      assert.deepEqual(await p.eval(`(() => { const d = document.querySelector('dialog'); return [d.open, d.querySelectorAll('input[type=checkbox]').length, /William Smith/.test(d.textContent)] })()`), [true, 0, false])
    })
  })
}
