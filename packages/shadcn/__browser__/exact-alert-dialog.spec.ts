import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
import type { State } from '@culmjs/ui-base'
import { fails, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

let closed: string
let open: string
let page: string
before(async () => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  closed = await buildReference(readFileSync(new URL('alert-dialog.html', REF), 'utf8'), theme)
  open = await buildReference(readFileSync(new URL('alert-dialog-open.html', REF), 'utf8'), theme)
  page = culmPage()
})

// alert-dialog.html: the trigger alone; alert-dialog-open.html: the trigger under the overlay, and the content (R7: static markup with data-state="open")
export function culmPage(edit: (block: Node) => void = () => {}): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  const r = insertBlock(registry, 'shadcn.alert-dialog', 'default', 'ad1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  edit(r.root as Node)
  root.children = [r.root as Node]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
const TRIGGER = 'main button'
const OPEN = ['main button']
const SEL = {
  content: '[data-slot=alert-dialog-content], dialog',
  header: '[data-slot=alert-dialog-header], dialog > :nth-child(1)',
  title: '[data-slot=alert-dialog-title], dialog h2',
  description: '[data-slot=alert-dialog-description], dialog h2 + p',
  footer: '[data-slot=alert-dialog-footer], dialog > :nth-child(2)',
  cancel: '[data-slot=alert-dialog-cancel], dialog > :nth-child(2) > :nth-child(1)',
  action: '[data-slot=alert-dialog-action], dialog > :nth-child(2) > :nth-child(2)',
}
const run = (reference: string, culm: string, selector: string, states: State[], opts: { click?: string[]; focus?: string } = {}) => gate({ reference, culm, selector, states, ...opts })
const REST: State[] = ['rest']
const STATES: State[] = ['rest', 'hover', 'focus-visible']

const ZERO = [0, 0, 0, 0, 0, 0]
const OUTLINE = (c: { state: string }) => c.state === 'focus-visible'
const DARK_HOVER = (c: { scheme: string; state: string }) => c.scheme === 'dark' && c.state === 'hover'

// Closed: the trigger is the outline button (the same cells as the dialog's trigger: 696 px over in focus-visible, 3,759 in dark hover).
test('closed alert dialog: the trigger as rendered (dark hover and the outline over the ring are the gaps)', { timeout: 180_000 }, async (t) => {
  const cells = await run(closed, page, TRIGGER, STATES)
  t.diagnostic(line(cells))
  pinned(cells, (c) => OUTLINE(c) || DARK_HOVER(c))
  figures(cells, [696, 3759, 696, 696, 3759, 696, 696, 3759, 696], (c) => OUTLINE(c) || DARK_HOVER(c))
  figures(cells, Array(9).fill(0), (c) => !OUTLINE(c) && !DARK_HOVER(c))
})
test('closed alert dialog: with the outline removed on both pages only the dark hover is over', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(closed), withCss(page), TRIGGER, STATES)
  t.diagnostic(line(cells))
  pinned(cells, DARK_HOVER)
  figures(cells, [3759, 3759, 3759], DARK_HOVER)
})

// Open: the content and its parts at rest, every cell exact. (The title alone is not shot: shadcn's grid items are as wide as their text from 640 px, place-items-start, and a block here, so the clips differ; the header holds it and is exact.)
for (const name of ['content', 'header', 'description', 'footer'] as const)
  test(`open alert dialog: ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(open, page, SEL[name], REST, { click: OPEN })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, ZERO)
  })

// Cancel is the exact outline button, Continue the exact default button: rest, hover and focus-visible. As rendered the gaps are the outline over the ring (outline-none) and, for the outline button, the dark hover (dark-after-state).
test('open alert dialog: Cancel as rendered (the outline over the ring and the dark hover are the gaps)', { timeout: 180_000 }, async (t) => {
  const cells = await run(open, page, SEL.cancel, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, (c) => OUTLINE(c) || DARK_HOVER(c))
  figures(cells, [548, 2618, 548, 548, 2618, 548, 1464, 10844, 1464], (c) => OUTLINE(c) || DARK_HOVER(c))
  figures(cells, Array(9).fill(0), (c) => !OUTLINE(c) && !DARK_HOVER(c))
})
test('open alert dialog: Cancel with the outline removed on both pages: only the dark hover is over', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(open), withCss(page), SEL.cancel, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, DARK_HOVER)
  figures(cells, [2618, 2618, 10844], DARK_HOVER)
})
test('open alert dialog: Continue as rendered (the outline over the ring is the gap)', { timeout: 180_000 }, async (t) => {
  const cells = await run(open, page, SEL.action, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, OUTLINE)
  figures(cells, [800, 797, 800, 797, 2096, 2093], OUTLINE)
  figures(cells, Array(12).fill(0), (c) => !OUTLINE(c))
})
test('open alert dialog: Continue is exact in every cell with the outline removed on both pages', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(open), withCss(page), SEL.action, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
  figures(cells, Array(18).fill(0))
})

// Size sm, the media, and both together (settings `size` and `media`): alert-dialog-sm-open.html, alert-dialog-media-open.html, alert-dialog-sm-media-open.html. Every rest cell of the content, the header, the description, the footer and the media is exact.
const settingsPage = (settings: Record<string, string>): string =>
  culmPage((block) => {
    let root = block
    for (const [key, value] of Object.entries(settings)) {
      const r = applySetting(registry, root, key, value)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      root = r.root as Node
    }
    Object.assign(block, root)
  })
const MEDIA_SEL = '[data-slot=alert-dialog-media], dialog > :nth-child(1) > :nth-child(1)'
for (const [file, settings, parts] of [
  ['alert-dialog-sm-open.html', { size: 'sm' }, ['content', 'header', 'description', 'footer']],
  ['alert-dialog-media-open.html', { media: 'show' }, ['content', 'header', 'description', 'footer', 'media']],
  ['alert-dialog-sm-media-open.html', { size: 'sm', media: 'show' }, ['content', 'header', 'description', 'footer', 'media']],
] as const)
  for (const name of parts)
    test(`open alert dialog ${file.replace('alert-dialog-', '').replace('-open.html', '')} (${JSON.stringify(settings)}): ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
      const theme = readFileSync(new URL('theme.css', REF), 'utf8')
      const reference = await buildReference(readFileSync(new URL(file, REF), 'utf8'), theme)
      const cells = await run(reference, settingsPage(settings), name === 'media' ? MEDIA_SEL : SEL[name], REST, { click: OPEN })
      assert.equal(cells.length, 6)
      t.diagnostic(line(cells))
      assert.deepEqual(fails(cells), [])
      figures(cells, ZERO)
    })

// Size sm's buttons fill a column each (a grid's `1fr`): rest, hover and focus-visible, with the outline removed on both pages. Only the outline button's dark hover is over (dark-after-state).
const SM_REF = 'alert-dialog-sm-open.html'
test('open alert dialog size sm: Cancel with the outline removed on both pages: only the dark hover is over', { timeout: 180_000 }, async (t) => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  const reference = await buildReference(readFileSync(new URL(SM_REF, REF), 'utf8'), theme)
  const cells = await run(withCss(reference), withCss(settingsPage({ size: 'sm' })), SEL.cancel, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, DARK_HOVER)
  figures(cells, SM_CANCEL_DARK, DARK_HOVER)
})
test('open alert dialog size sm: Continue is exact in every cell with the outline removed on both pages', { timeout: 180_000 }, async (t) => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  const reference = await buildReference(readFileSync(new URL(SM_REF, REF), 'utf8'), theme)
  const cells = await run(withCss(reference), withCss(settingsPage({ size: 'sm' })), SEL.action, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
  figures(cells, Array(18).fill(0))
})
const SM_CANCEL_DARK = [4473, 4473, 4473]

// `sm:max-w-lg`, `sm:place-items-start sm:text-left` and `sm:flex-row` begin at 640 px (Tailwind's sm); core's phone layer ends at 600 px: the content's width, the header's alignment and the footer's arrangement, read from layout.
test('the content is 512 px at most and the header and footer change at 600 px here and at 640 px in shadcn: between them Culm differs (gap alert-dialog-sm-breakpoint)', { timeout: 120_000 }, async () => {
  const read = async (html: string, w: number, culm: boolean) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      if (culm) {
        const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
        await p.click(b.x, b.y)
        await new Promise((r) => setTimeout(r, 400)) // the dialog zooms from 95% for 200 ms: read it settled
      }
      return await p.eval<string>(`(() => { const c = document.querySelector(${culm ? "'dialog'" : "'[data-slot=alert-dialog-content]'"}); const h = c.children[0]; const f = c.children[1]; const a = f.children[0].getBoundingClientRect(), b = f.children[1].getBoundingClientRect(); return [Math.round(c.getBoundingClientRect().width), getComputedStyle(h).textAlign.replace('start', 'left'), a.top < b.top - 1 ? 'a above b' : b.top < a.top - 1 ? 'b above a' : 'row'].join(' ') })()`)
    } finally {
      await p.close()
    }
  }
  const rows: [number, string, string][] = [[390, '358 center b above a', '358 center b above a'], [545, '513 center b above a', '512 center b above a'], [600, '568 center b above a', '512 center b above a'], [601, '569 center b above a', '512 left row'], [620, '588 center b above a', '512 left row'], [639, '607 center b above a', '512 left row'], [640, '512 left row', '512 left row'], [834, '512 left row', '512 left row']]
  for (const [w, shadcn, here] of rows) {
    assert.equal(await read(open, w, false), shadcn, `shadcn ${w}`)
    assert.equal(await read(page, w, true), here, `Culm ${w}`)
  }
})

// Size sm is `w-full max-w-xs` from `left-[50%] translate-x-[-50%]`: the screen wide up to 320 px, so 320 px on a 320 px screen and the screen's width below that; the default size leaves 16 px each side (`max-w-[calc(100%-2rem)]`) and has no such rule. Content rect, left and width, read on both pages.
test('size sm is 320 px wide down to a 320 px screen and the screen wide below it, as shadcn\'s is', { timeout: 120_000 }, async () => {
  const smPage = settingsPage({ size: 'sm' })
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  const smRef = await buildReference(readFileSync(new URL('alert-dialog-sm-open.html', REF), 'utf8'), theme)
  const read = async (html: string, w: number, culm: boolean) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      if (culm) {
        const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
        await p.click(b.x, b.y)
        await new Promise((r) => setTimeout(r, 400)) // the dialog zooms from 95% for 200 ms: read it settled
      }
      return await p.eval<string>(`(() => { const r = document.querySelector(${culm ? "'dialog'" : "'[data-slot=alert-dialog-content]'"}).getBoundingClientRect(); return Math.round(r.left) + ' ' + Math.round(r.width) })()`)
    } finally {
      await p.close()
    }
  }
  for (const [w, expected] of [[280, '0 280'], [320, '0 320'], [340, '10 320'], [390, '35 320'], [1280, '480 320']] as const) {
    assert.equal(await read(smRef, w, false), expected, `shadcn ${w}`)
    assert.equal(await read(smPage, w, true), expected, `Culm ${w}`)
  }
})

// actionVariant `destructive` (alert-dialog-destructive-open.html: Continue is button.html's destructive string): the open dialog, in every rest cell, and Continue in each state with the outline removed on both pages.
const DESTRUCTIVE = (block: Node) => {
  const r = applySetting(registry, block, 'actionVariant', 'destructive')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  Object.assign(block, r.root)
}
const destructiveRef = async () => buildReference(readFileSync(new URL('alert-dialog-destructive-open.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
for (const name of ['content', 'header', 'footer', 'cancel', 'action'] as const)
  test(`open alert dialog with a destructive Continue: ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(await destructiveRef(), culmPage(DESTRUCTIVE), SEL[name], REST, { click: OPEN })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, ZERO)
  })
// dark focus-visible is the dark-after-state gap: dark:focus-visible:ring-destructive/40 over the light ring (exact-button.spec.ts: the same cell of the destructive button); the dark hover is exact, as the button's is.
const DARK_RING = (c: { scheme: string; state: string }) => c.scheme === 'dark' && c.state === 'focus-visible'
test('open alert dialog with a destructive Continue: hover and focus-visible with the outline removed on both pages (the dark ring is the gap)', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(await destructiveRef()), withCss(culmPage(DESTRUCTIVE)), SEL.action, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, DARK_RING)
  figures(cells, [817, 817, 2113], DARK_RING)
  figures(cells, Array(15).fill(0), (c) => !DARK_RING(c))
})

// Size sm with another variant pair: Continue's 17 px padding (sm: the `grid-cols-2` columns the outline Cancel's border shares) matches only the default Continue beside the outline Cancel. Continue as destructive has no border either, so it is the same width as the default one; Continue as outline has its own 1 px border on top of the 17 px, so its column and its text are 2 px wider than shadcn's `1fr` tracks give (gap alert-dialog-sm-variant-padding).
const SM = (variant: string) => (block: Node) => {
  for (const [key, value] of [['size', 'sm'], ['actionVariant', variant]]) {
    const r = applySetting(registry, block, key, value)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    Object.assign(block, r.root)
  }
}
const smRef = async (v: string) => buildReference(readFileSync(new URL(`alert-dialog-sm-${v}-open.html`, REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
test('open alert dialog size sm with a destructive Continue: the footer, Cancel and Continue are exact at rest in every cell', { timeout: 180_000 }, async (t) => {
  for (const name of ['footer', 'cancel', 'action'] as const) {
    const cells = await run(await smRef('destructive'), culmPage(SM('destructive')), SEL[name], REST, { click: OPEN })
    t.diagnostic(`${name}: ${line(cells)}`)
    assert.deepEqual(fails(cells), [], name)
    figures(cells, ZERO)
  }
})
test('open alert dialog size sm with an outline Continue: the footer, Cancel and Continue are over the gate (gap alert-dialog-sm-variant-padding)', { timeout: 180_000 }, async (t) => {
  for (const [name, figs] of [['footer', FIG_SM_FOOTER], ['cancel', FIG_SM_CANCEL], ['action', FIG_SM_ACTION]] as const) {
    const cells = await run(await smRef('outline'), culmPage(SM('outline')), SEL[name], REST, { click: OPEN })
    t.diagnostic(`${name}: ${line(cells)}`)
    pinned(cells, ALLC)
    figures(cells, [...figs])
  }
})
const ALLC = () => true
const FIG_SM_FOOTER = [899, 815, 899, 815, 899, 815]
const FIG_SM_CANCEL = [6864, 6864, 6864, 6864, 6864, 6864]
const FIG_SM_ACTION = [6912, 6912, 6912, 6912, 6912, 6912]

test.todo('gap outline-none: Cancel, Continue and the trigger draw the browser\'s own focus outline over the ring (a node has no outline decl): 548 px over at Cancel, 800 / 797 (light / dark) at Continue, a link (the UA outline) and 696 at the trigger, at 1280 and 834 px, 1,464 and 2,096 / 2,093 at 390 px; the cells above are measured with the outline removed on both pages')
test.todo('gap dark-after-state: Cancel and the trigger are the outline button, whose dark hover (dark:hover:bg-input/50, dark:bg-input/30) is written after the hover layer: 2,618 px over at Cancel at 1280 and 834 px, 10,844 at 390 px (the button is full width), and 3,759 at the trigger; and the destructive Continue (actionVariant) in dark focus-visible, the light ring over dark:focus-visible:ring-destructive/40: 817 px over at 1280 and 834 px, 2,113 at 390 px')
test.todo('gap alert-dialog-sm-breakpoint: shadcn\'s content is calc(100% - 2rem) wide to 639 px and sm:max-w-lg (512 px) from 640, its header is centred and its footer stacked (Continue first) below 640 px, left aligned and a row from it; core\'s layers end at 600 px (phone) and 1024 px (tablet), so the content is 512 px at most from 545 px: 568 px in shadcn and 512 here at 600 px, 607 and 512 at 639 px, and from 601 to 639 px the header is left aligned and the footer a row; the gate\'s widths 1280, 834 and 390 px are exact')
test.todo('gap alert-dialog-cancel-link: a button that has a command cannot also have a link (core validate/tree.ts:2013), so Cancel has a label setting and no link setting; Continue is a link (the home page at first) and does not close the dialog by itself, where shadcn\'s AlertDialogAction does; not a pixel gap, the cells above are exact')
test.todo('gap alert-dialog-sm-variant-padding: in size sm Continue has 17 px side padding so its column matches the outline Cancel\'s (16 px and a 1 px border) under `flex: 1 1 0%`; that is exact for the default and the destructive Continue (a variant with no border), and with an outline Continue (a border on top of the 17 px) the footer is 899 (light) and 815 (dark) px over, Cancel 6,864 and Continue 6,912, at 1280, 834 and 390 px; the same holds for any bordered Continue, or a Cancel that is not the outline button; the padding is data and cannot depend on the variant, so it is a footer that does not depend on the variants (`grid-cols-2` tracks) that closes it, the owner\'s to decide')

// A viewport shorter than half the open dialog's height: shadcn's fixed content is centred (50% down, lifted half its height); the browser's centring of a modal dialog is the same box. A `top: 50%` with the over-constrained `bottom: 0` pushed the alert dialog 90 px up at 390 x 300.
test('in a viewport 300 px tall the alert dialog is centred as shadcn\'s is (390 x 300, 1280 x 300)', { timeout: 120_000 }, async () => {
  const rect = async (html: string, w: number, culm: boolean) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 300)
    try {
      if (culm) {
        const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
        await p.click(b.x, b.y)
        await new Promise((r) => setTimeout(r, 400))
      }
      return await p.eval<number[]>(`(() => { const r = document.querySelector(${culm ? "'dialog'" : "'[data-slot=alert-dialog-content]'"}).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })()`)
    } finally {
      await p.close()
    }
  }
  for (const w of [390, 1280]) assert.deepEqual(await rect(page, w, true), await rect(open, w, false), `at ${w} x 300`)
})
