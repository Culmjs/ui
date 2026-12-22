import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { refPage } from './exact-style.ts'

// shadcn.sheet in a real Chrome: the geometry against shadcn's reference page at five widths and two short windows, what scrolls, focus in and back, Tab staying inside, two sheets, the page under the sheet and the accessibility tree.
type Side = 'right' | 'left' | 'top' | 'bottom'
const SIDES: Side[] = ['right', 'left', 'top', 'bottom']
const STYLES: StyleName[] = ['new-york', 'nova', 'rhea']
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const url = (html: string) => `data:text/html;base64,${Buffer.from(html).toString('base64')}`

function culmHtml(style: StyleName, sheets: { side: Side; id: string; settings?: [string, string][]; block?: string }[], extra: Node[] = [], centre = false): string {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.centreMaxWidth = centre
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = sheets.map(({ side, id, settings = [], block: kind = 'shadcn.sheet' }) => {
    const r = insertBlock(registry, kind, kind === 'shadcn.sheet' ? side : 'default', id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let block = r.root
    for (const [k, v] of settings) {
      const s = applySetting(registry, block, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      block = s.root
    }
    return block
  }).concat(extra)
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  return compiled.html
}
async function onPage(html: string, w: number, h: number, run: (page: Page) => Promise<void>) {
  const page = await openPage(url(html), w, h)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
  }
}
const click = async (page: Page, selector: string) => {
  const b = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
  await page.click(b.x, b.y)
}
const open = async (page: Page, trigger = 'main button') => {
  await click(page, trigger)
  await wait(900) // the slide takes up to 500 ms
}
const RECT = (sel: string) => `(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10) })()`
const near = (a: number[], b: number[], what: string) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) <= 0.6, `${what}: ${JSON.stringify(a)} against ${JSON.stringify(b)}`))
const key = (page: Page, k: string) => ({ Tab: () => page.key('Tab', 'Tab', 9), Escape: () => page.key('Escape', 'Escape', 27) })[k as 'Tab' | 'Escape']()
const REF = (side: Side, form = false) => (form ? 'sheet-form-open' : side === 'right' ? 'sheet-open' : `sheet-${side}-open`)

// ---------- geometry: the box of the open sheet against shadcn's, at 1280, 834, 390 and 320 px, and in short windows ----------
// `w-3/4` up to `sm:max-w-sm` (384 px) on the left and right sides (the kit's cap applies below 640 px too: 513 to 639 px differ: gap dialog-sm-breakpoint, measured below), full height; the top and bottom sides are full width and as tall as their content (`h-auto`).
for (const style of STYLES)
  for (const side of SIDES)
    test(`${style} sheet from the ${side}: the box is shadcn's at 1280, 834, 390 and 320 px wide and in windows 300 px tall`, { timeout: 240_000 }, async () => {
      const ref = await refPage(style, REF(side))
      const html = culmHtml(style, [{ side, id: 's1' }])
      for (const [w, h] of [[1280, 900], [834, 900], [390, 800], [320, 700], [1280, 300], [390, 300]]) {
        let want: number[] = []
        await onPage(ref, w, h, async (p) => { want = await p.eval<number[]>(RECT('[data-slot=sheet-content]')) })
        await onPage(html, w, h, async (p) => {
          await open(p)
          near(await p.eval<number[]>(RECT('dialog')), want, `${w} x ${h}`)
        })
      }
    })

// what scrolls: with the demo's fields shown the content is 400 px tall; in a window 300 px tall shadcn's content (fixed, `h-full`, overflow visible) runs out of the window, nothing scrolls and the footer is below the fold (its author adds `overflow-y-auto`). The kit's sheet is the same box and scrolls: the wheel moves it and the footer can be reached.
for (const style of STYLES)
  test(`${style} sheet: in a window 300 px tall the content is the window's height and scrolls, so the footer can be reached (shadcn's does not scroll)`, { timeout: 240_000 }, async () => {
    const ref = await refPage(style, REF('right', true))
    const html = culmHtml(style, [{ side: 'right', id: 's1', settings: [['fields', 'show']] }], [], true)
    const read = (sel: string, footer: string) => `(() => { const c = document.querySelector(${JSON.stringify(sel)}); const f = document.querySelector(${JSON.stringify(footer)}).getBoundingClientRect(); return { box: [c.offsetWidth, c.offsetHeight], overflowY: getComputedStyle(c).overflowY, scroll: [c.scrollHeight > c.clientHeight, c.scrollTop], footerBottom: Math.round(f.bottom), win: innerHeight } })()`
    let want: any, got: any, after: any, bottom: number | undefined
    await onPage(ref, 390, 300, async (p) => { want = await p.eval(read('[data-slot=sheet-content]', '[data-slot=sheet-footer]')) })
    await onPage(html, 390, 300, async (p) => {
      await open(p)
      got = await p.eval(read('dialog', 'dialog > :nth-last-child(2)'))
      // wheel over the sheet: the content scrolls
      await p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 150, y: 150, deltaX: 0, deltaY: 400 })
      await wait(400)
      after = await p.eval(read('dialog', 'dialog > :nth-last-child(2)'))
      bottom = after.footerBottom
    })
    assert.deepEqual(got.box, want.box, `shadcn: ${JSON.stringify(want)}`)
    assert.equal(want.overflowY, 'visible', 'shadcn\'s sheet has no overflow rule')
    assert.ok(got.overflowY === 'auto' || got.overflowY === 'scroll', `the kit's sheet scrolls: overflow-y ${got.overflowY}`)
    assert.ok(got.scroll[0] && got.footerBottom > got.win, 'the content is taller than the window and the footer starts below the fold')
    assert.ok(after.scroll[1] > 0, 'the wheel scrolled the sheet')
    assert.ok(bottom! <= after.win, 'the footer is in the window once scrolled to the end')
  })

// a top or bottom sheet taller than the window stops at the window's height (`maxHeight: 100vh`) and scrolls: it was at y -707 with its title above the window and no way to move it
for (const style of STYLES)
  for (const side of ['top', 'bottom'] as const)
    test(`${style} ${side} sheet: a long description does not leave the window and the footer can be reached`, { timeout: 240_000 }, async () => {
      const long = Array(40).fill('A long sentence that makes the sheet taller than the window.').join(' ')
      const html = culmHtml(style, [{ side, id: 's1', settings: [['description', long]] }], [], true)
      await onPage(html, 390, 500, async (p) => {
        await open(p)
        const box = await p.eval<{ top: number; bottom: number; tall: boolean }>(`(() => { const d = document.querySelector('dialog'); const r = d.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), tall: d.scrollHeight > d.clientHeight } })()`)
        assert.ok(box.top >= 0 && box.bottom <= 500, `inside the window: ${JSON.stringify(box)}`)
        assert.ok(box.tall, 'its content is taller than the sheet')
        await p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 150, y: side === 'top' ? 100 : 400, deltaX: 0, deltaY: 5000 })
        await wait(500)
        const footer = await p.eval<number>(`Math.round(document.querySelector('dialog > :nth-last-child(2)').getBoundingClientRect().bottom)`)
        assert.ok(footer <= 500, `the footer is in the window once scrolled: ${footer}`)
      })
    })

// the sm breakpoint (640 px in Tailwind, core's phone layer ends at 600): `w-3/4` has no cap below 640 px in shadcn; the kit caps at 384 px at every width
test('new-york sheet: between 513 and 639 px wide the side panel is 384 px where shadcn\'s is three quarters of the window (gap dialog-sm-breakpoint)', { timeout: 120_000 }, async () => {
  const ref = await refPage('new-york', REF('right'))
  const html = culmHtml('new-york', [{ side: 'right', id: 's1' }])
  for (const w of [512, 513, 600, 639, 640]) {
    let want = 0, got = 0
    await onPage(ref, w, 800, async (p) => { want = (await p.eval<number[]>(RECT('[data-slot=sheet-content]')))[2] })
    await onPage(html, w, 800, async (p) => { await open(p); got = (await p.eval<number[]>(RECT('dialog')))[2] })
    if (w <= 512 || w >= 640) assert.ok(Math.abs(got - want) < 0.6, `${w}: ${got} against ${want}`)
    else assert.ok(want > got + 0.5, `${w}: shadcn ${want}, kit ${got}`)
  }
})

// ---------- focus: in, back, Tab inside, the backdrop ----------
const ACTIVE = `(() => { const a = document.activeElement; return a ? { tag: a.tagName.toLowerCase(), inside: !!a.closest('dialog'), text: (a.textContent || a.getAttribute('aria-label') || '').trim(), isTrigger: a === document.querySelector('main button') } : null })()`
for (const style of STYLES)
  for (const side of SIDES)
    test(`${style} sheet from the ${side}: focus goes in, back to the button by Escape, by the backdrop and by Close, and Tab stays inside`, { timeout: 180_000 }, async () => {
      await onPage(culmHtml(style, [{ side, id: 's1', settings: [['fields', 'show']] }], [], true), 800, 600, async (p) => {
        const outside = side === 'right' ? [20, 300] : side === 'left' ? [780, 300] : side === 'top' ? [400, 580] : [400, 20]
        for (const how of ['Escape', 'backdrop', 'footer Close', 'close X']) {
          await open(p)
          const first = await p.eval<any>(ACTIVE)
          assert.ok(first?.inside, `${how}: focus moved into the sheet: ${JSON.stringify(first)}`)
          // Tab never reaches the page behind: it cycles through the sheet's own controls, and at the end of the cycle Chrome hands the focus to its own UI for one press (the document's body), where Radix's focus trap wraps at once (gap sheet-focus-wrap)
          for (let i = 0; i < 9; i++) {
            await key(p, 'Tab')
            const a = await p.eval<any>(ACTIVE)
            assert.ok(a?.inside || a?.tag === 'body', `${how}: Tab ${i + 1} stays out of the page: ${JSON.stringify(a)}`)
          }
          if (how === 'Escape') await key(p, 'Escape')
          else if (how === 'backdrop') await p.click(outside[0], outside[1])
          else await click(p, how === 'footer Close' ? 'dialog > :nth-last-child(2) > :nth-child(2)' : 'dialog > :last-child')
          await wait(900)
          assert.equal(await p.eval<boolean>('document.querySelector("dialog").open'), false, `${how}: closed`)
          const back = await p.eval<any>(ACTIVE)
          assert.ok(back?.isTrigger, `${how}: focus is back on the button: ${JSON.stringify(back)}`)
        }
      })
    })

// ---------- two sheets on a page; the page under the open sheet ----------
test('two sheets on one page: each opens at its own side, only one is open, and focus returns to the button that opened it', { timeout: 180_000 }, async () => {
  await onPage(culmHtml('new-york', [{ side: 'right', id: 's1' }, { side: 'left', id: 's2' }]), 800, 600, async (p) => {
    const TRIGGER = (n: number) => `document.querySelectorAll('button[command="show-modal"]')[${n}]`
    await click(p, 'button[command="show-modal"]')
    await wait(900)
    const rects = async () => p.eval<number[][]>(`[...document.querySelectorAll('dialog')].map((d) => d.open ? [Math.round(d.getBoundingClientRect().x), Math.round(d.getBoundingClientRect().width)] : [])`)
    assert.deepEqual(await rects(), [[416, 384], []], 'the first sheet is open at the right')
    // a click where the second button is lands on the backdrop of the first: it closes it and does not open the second
    const second = await p.eval<{ x: number; y: number }>(`(() => { const r = ${TRIGGER(1)}.getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
    await p.click(second.x, second.y)
    await wait(900)
    assert.deepEqual(await rects(), [[], []], 'the click outside only closes the first sheet')
    await click(p, 'button[command="show-modal"][commandfor$="s2.panel"]')
    await wait(900)
    assert.deepEqual(await rects(), [[], [0, 384]], 'the second sheet opens at the left')
    await key(p, 'Escape')
    await wait(900)
    assert.equal(await p.eval<boolean>(`document.activeElement === ${TRIGGER(1)}`), true, 'focus is back on the second button')
  })
})

test('the page under an open sheet is inert; it still scrolls under the wheel (gap sheet-scroll-lock)', { timeout: 120_000 }, async () => {
  const tall: Node = { id: 'tall', kind: 'box', name: 'Tall', slot: {}, style: { base: { height: { n: 2000, unit: 'px' } } } } as Node
  await onPage(culmHtml('new-york', [{ side: 'right', id: 's1' }], [tall]), 800, 600, async (p) => {
    await open(p)
    const under = await p.eval<{ hit: string }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { hit: document.elementFromPoint(r.left + 5, r.top + 5).tagName.toLowerCase() } })()`)
    assert.equal(under.hit, 'dialog', 'a point on the page lands on the dialog (the backdrop belongs to it), not on the button under it')
    // Tab never reaches the page
    for (let i = 0; i < 9; i++) {
      await key(p, 'Tab')
      assert.equal(await p.eval<boolean>(`!!document.activeElement.closest('dialog') || document.activeElement === document.body`), true, 'Tab never lands on the page')
    }
    // the wheel scrolls the page behind (shadcn's Radix dialog locks it with `data-scroll-locked`: the kit does not, gap sheet-scroll-lock)
    await p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 100, y: 300, deltaX: 0, deltaY: 300 })
    await wait(400)
    assert.ok((await p.eval<number>('scrollY')) > 0, 'scrollY moved with the sheet open: nothing locks the page')
  })
})

// ---------- names and roles from Chrome's accessibility tree ----------
for (const style of STYLES)
  test(`${style} sheet: Chrome's accessibility tree names the dialog by its title, and its buttons by their words`, { timeout: 120_000 }, async () => {
    await onPage(culmHtml(style, [{ side: 'right', id: 's1', settings: [['fields', 'show'], ['closeXLabel', 'Close sheet']] }], [], true), 800, 600, async (p) => {
      const closedTree = await tree(p)
      assert.ok(closedTree.some((n) => n.role === 'button' && n.name === 'Open' && !n.ignored), 'the trigger is a button named Open')
      await open(p)
      const nodes = await tree(p)
      const live = nodes.filter((n) => !n.ignored)
      const dialog = live.find((n) => n.role === 'dialog')
      assert.ok(dialog, 'a dialog role')
      assert.equal(dialog!.name, 'Edit profile', 'named by its title')
      const pick = (role: string) => live.filter((n) => n.role === role).map((n) => n.name)
      assert.deepEqual(pick('button').sort(), ['Close', 'Close sheet', 'Save changes'], 'the buttons: Save changes, Close and the X by its own name')
      // core's form carries a honeypot (a text field named "Leave this empty", off screen); it is the first field the dialog focuses (gap sheet-initial-focus)
      assert.deepEqual(pick('textbox').sort(), ['Leave this empty', 'Name', 'Username'], 'the fields are named by their labels')
      assert.equal(dialog!.description ?? '', '', 'the dialog has a name and no description: Radix points aria-describedby at the description (gap sheet-description)')
      assert.ok(live.some((n) => n.role === 'heading' && n.name === 'Edit profile'), 'the title is a heading')
      // the page under the sheet leaves the tree (the trigger button is not exposed while the sheet is modal)
      assert.ok(!live.some((n) => n.role === 'button' && n.name === 'Open'), 'the trigger is out of the tree while the sheet is open')
      if (process.env.CULM_TREE) console.log(style, JSON.stringify(live.map((n) => [n.role, n.name])))
    })
  })
async function tree(p: Page): Promise<{ role: string; name: string; description: string; ignored: boolean }[]> {
  await p.send('Accessibility.enable')
  const r = await p.send('Accessibility.getFullAXTree')
  return (r.nodes as any[]).map((n) => ({ role: n.role?.value ?? '', name: n.name?.value ?? '', description: n.description?.value ?? '', ignored: !!n.ignored }))
}

// ---------- the first focus with the fields shown (gap sheet-initial-focus) ----------
// Radix and Base UI focus the first tabbable control of the content: the Name input. A native modal dialog focuses the first focusable thing in the tree, and core's form puts its honeypot (an off-screen text field, tabindex -1) first. Fixed in the next core pack (the trap's label becomes inert): the kit builds no workaround. This test pins the defect for the sheet and the dialog: it FAILS the day the new pack comes, and then the gap (sheet-initial-focus) and this test go.
for (const block of ['shadcn.sheet', 'shadcn.dialog'])
  test(`${block}: with the fields shown the first focus lands on core's honeypot, not on Name (the defect core was told of)`, { timeout: 120_000 }, async () => {
    await onPage(culmHtml('new-york', [{ side: 'right', id: 's1', block, settings: [['fields', 'show']] }], [], true), 800, 600, async (p) => {
      await open(p)
      assert.equal(await p.eval<string>('document.activeElement.name'), 'website', 'the honeypot has the focus')
      await key(p, 'Tab')
      assert.notEqual(await p.eval<string>('document.activeElement.name'), 'website', 'one Tab leaves it for Name')
    })
  })
