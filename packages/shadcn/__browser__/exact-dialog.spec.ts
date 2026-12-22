import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { openPage } from '@culmjs/ui-base'
import type { State } from '@culmjs/ui-base'
import { ALL, fails, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

let closed: string
let open: string
let page: string
before(async () => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  closed = await buildReference(readFileSync(new URL('dialog.html', REF), 'utf8'), theme)
  open = await buildReference(readFileSync(new URL('dialog-open.html', REF), 'utf8'), theme)
  page = culmPage()
})

// dialog.html: the trigger alone; dialog-open.html: the trigger under the overlay, and the content (R7: static markup with data-state="open", the reference of an open dialog)
export function culmPage(edit: (block: Node) => void = () => {}, centre = false): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = centre
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  const r = insertBlock(registry, 'shadcn.dialog', 'default', 'd1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  edit(r.root as Node)
  root.children = [r.root as Node]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
const TRIGGER = 'main button'
const OPEN = ['main button'] // a real click on the trigger: the browser opens the modal dialog
// the reference selector, then the Culm one (the Culm dialog IS the content: header, body (hidden at first), footer, close X)
const SEL = {
  content: '[data-slot=dialog-content], dialog',
  header: '[data-slot=dialog-header], dialog > :nth-child(1)',
  title: '[data-slot=dialog-title], dialog h2',
  description: '[data-slot=dialog-description], dialog h2 + p',
  footer: '[data-slot=dialog-footer], dialog > :nth-last-child(2)',
  cancel: '[data-slot=dialog-footer] > :nth-child(1), dialog > :nth-last-child(2) > :nth-child(1)',
  save: '[data-slot=dialog-footer] > :nth-child(2), dialog > :nth-last-child(2) > :nth-child(2)',
  close: '[data-slot=dialog-content] > [data-slot=dialog-close], dialog > :nth-last-child(1)',
}
const run = (reference: string, culm: string, selector: string, states: State[], opts: { click?: string[]; focus?: string } = {}) => gate({ reference, culm, selector, states, ...opts })

const REST: State[] = ['rest']
const STATES: State[] = ['rest', 'hover', 'focus-visible']
const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const nodeOf = (n: Node, id: string): Node => {
  const found = flat(n).find((x) => x.id.endsWith(`.${id}`))
  assert.ok(found, id)
  return found
}

// An open dialog: the content and each part of it, in every cell.
const ZERO = [0, 0, 0, 0, 0, 0]
for (const [name, figs] of [['content', ZERO], ['header', ZERO], ['title', ZERO], ['description', ZERO], ['footer', ZERO], ['cancel', ZERO], ['save', ZERO]] as const)
  test(`open dialog: ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(open, page, SEL[name], REST, { click: OPEN })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, [...figs])
  })

// The close X: rest and hover are exact; focus-visible keeps the browser's outline over the ring (gap outline-none: the button's `focus:outline-hidden` has no equivalent), and is exact with the outline removed on both pages.
const OUTLINE = (c: { state: string }) => c.state === 'focus-visible'
test('open dialog: the close X at rest, hover and focus-visible, as rendered (the outline gap)', { timeout: 180_000 }, async (t) => {
  const cells = await run(open, page, SEL.close, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, OUTLINE)
  figures(cells, Array(6).fill(184), OUTLINE)
  figures(cells, Array(12).fill(0), (c) => !OUTLINE(c))
})
test('open dialog: the close X is exact in every cell with the outline removed on both pages', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(open), withCss(page), SEL.close, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})

// Closed: the trigger is the outline button. Dark hover is the dark-after-state gap and focus-visible the outline gap (692 px over at the trigger's size); each is exact otherwise.
test('closed dialog: the trigger as rendered (dark hover and the outline over the ring are the gaps)', { timeout: 180_000 }, async (t) => {
  const cells = await run(closed, page, TRIGGER, STATES)
  t.diagnostic(line(cells))
  pinned(cells, OUTLINE)
  figures(cells, [692, 692, 692, 692, 692, 692], OUTLINE)
  figures(cells, Array(12).fill(0), (c) => !OUTLINE(c))
})
test('closed dialog: with the outline removed on both pages only the dark hover is over', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(closed), withCss(page), TRIGGER, STATES)
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})

// A probe of nothing: a fixed transparent box at the top left corner, so the gate's clip reads the first pixels of the viewport, where the layer-and-overlay design left an 18 px band (task 10). It draws nothing and sits under the overlay (shadcn's) and the ::backdrop (the kit's) on its page.
const withCorner = (html: string) => html.replace('</body>', '<div id="corner" style="position:fixed;top:0;left:0;width:40px;height:30px;pointer-events:none"></div></body>')
test('the backdrop reaches the corner of the viewport: the strip the old layer left (18 px, max-height) is the same grey as the rest', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCorner(open), withCorner(page), '#corner', REST, { click: OPEN })
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
  figures(cells, ZERO)
})
test('the dialog is the content, and its ::backdrop is core\'s bg-black/50 over the whole viewport at 1280 and 390 px', { timeout: 120_000 }, async () => {
  for (const [w, x, width] of [[1280, 384, 512], [390, 16, 358]]) {
    const p = await openPage(`data:text/html;base64,${Buffer.from(page).toString('base64')}`, w, 900)
    try {
      const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
      await p.click(b.x, b.y)
      await new Promise((r) => setTimeout(r, 400))
      const got = await p.eval<[number, number, string]>(`(() => { const d = document.querySelector('dialog'); const r = d.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.width), getComputedStyle(d, '::backdrop').backgroundColor] })()`)
      assert.deepEqual(got, [x, width, 'rgba(0, 0, 0, 0.5)'], `at ${w}`)
    } finally {
      await p.close()
    }
  }
})

// `sm:max-w-lg`, `sm:text-left` and `sm:flex-row` begin at 640 px (Tailwind's sm); core's phone layer ends at 600 px. Read from layout at widths between the gate's: the content's width, the header's alignment and the footer's arrangement.
test('the content is 512 px at most and the header and footer change at 600 px here and at 640 px in shadcn: between them Culm differs (gap dialog-sm-breakpoint)', { timeout: 120_000 }, async () => {
  const read = async (html: string, w: number, culm: boolean) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      if (culm) {
        const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
        await p.click(b.x, b.y)
        await new Promise((r) => setTimeout(r, 400)) // the dialog zooms from 95% for 200 ms: read it settled
      }
      return await p.eval<string>(`(() => { const c = document.querySelector(${culm ? "'dialog'" : "'[data-slot=dialog-content]'"}); const h = c.children[0]; const f = c.children[1]; /* the footer follows the header (the body is an optional part, absent here) */ const a = f.children[0].getBoundingClientRect(), b = f.children[1].getBoundingClientRect(); return [Math.round(c.getBoundingClientRect().width), getComputedStyle(h).textAlign.replace('start', 'left'), a.top < b.top - 1 ? 'a above b' : b.top < a.top - 1 ? 'b above a' : 'row'].join(' ') })()`)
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

test.todo('gap outline-none: the close X of the dialog (`focus:outline-hidden`) and the trigger draw the browser\'s own focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected)): 184 px over at the X and 692 at the trigger; the cells above are measured with the outline removed on both pages')
test.todo('gap dialog-sm-breakpoint: shadcn\'s content is calc(100% - 2rem) wide to 639 px and sm:max-w-lg (512 px) from 640; its header is centred and its footer stacked (Save first) below 640 px, left aligned and a row from it; core\'s layers end at 600 px (phone) and 1024 px (tablet), so the content is 512 px at most from 545 px: 568 px in shadcn and 512 here at 600 px, 607 and 512 at 639 px, and from 601 to 639 px the header is left aligned and the footer a row; the gate\'s widths 1280, 834 and 390 px are exact')
test.todo('gap dialog-close-link: Cancel and Save changes have a label setting and no link setting. Core allows a link on a button that closes a dialog since pack 25052801 (the button is written as the link and shuts the dialog on the click), so a link setting can be added; the kit has not. A click outside closes the dialog (`closedBy: any`). Not a pixel gap.')
test.todo('gap tap-floor: the close X is a 16 px square button (shadcn\'s `[&_svg]:size-4` over no padding), under the 24 px floor of a tap-target allow, so culm check would report it; it does not while the dialog is closed (kit.spec.ts, the overlays page measures the trigger only), and an open dialog is not a page state check reaches')

// DialogFooter's showCloseButton (setting `footerClose`: dialog-footer-close-open.html) and DialogContent's (setting `showClose`: dialog-no-x-open.html). On a phone the footer's third button is first (`flex-col-reverse`).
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
const referenceOf = async (file: string) => buildReference(readFileSync(new URL(file, REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
const FIGS_DISMISS = [516, 516, 516, 516, 1464, 1464]
const DISMISS = '[data-slot=dialog-footer] > :nth-child(3), dialog > :nth-last-child(2) > :nth-child(3)'
for (const name of ['content', 'footer', 'cancel', 'save'] as const)
  test(`open dialog with the footer close button: ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(await referenceOf('dialog-footer-close-open.html'), settingsPage({ footerClose: 'show' }), SEL[name], REST, { click: OPEN })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, ZERO)
  })
test('open dialog with the footer close button: the Close button as rendered (the outline over the ring and the dark hover are the gaps)', { timeout: 180_000 }, async (t) => {
  const cells = await run(await referenceOf('dialog-footer-close-open.html'), settingsPage({ footerClose: 'show' }), DISMISS, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  pinned(cells, OUTLINE)
  figures(cells, FIGS_DISMISS, OUTLINE)
  figures(cells, Array(12).fill(0), (c) => !OUTLINE(c))
})
test('open dialog with the footer close button: the Close button with the outline removed on both pages: only the dark hover is over', { timeout: 180_000 }, async (t) => {
  const cells = await run(withCss(await referenceOf('dialog-footer-close-open.html')), withCss(settingsPage({ footerClose: 'show' })), DISMISS, STATES, { click: OPEN })
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})
for (const name of ['content', 'header', 'footer'] as const)
  test(`open dialog without the close X: ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await run(await referenceOf('dialog-no-x-open.html'), settingsPage({ showClose: '' }), SEL[name], REST, { click: OPEN })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, ZERO)
  })

// The demo's body (setting `fields`: dialog-form-open.html): two rows of a Label and an Input in a `grid gap-4`. `centreMaxWidth` is on, as on every `culm init` site, so a field's height and padding reach its control; the controls carry a blank placeholder and the focus outline and caret are removed (outline-none), as exact-field.spec.ts does.
// shadcn's rows are `grid gap-3`; a core field's `gap` is set to the style's own, 12 px, so the cells are measured as rendered.
const FORM_REF = 'dialog-form-open.html'
const formPage = (): string => withCss(culmPage((block) => {
  const r = applySetting(registry, block, 'fields', 'show')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  Object.assign(block, r.root)
}, true))
// the rows' label gap is core's `gap` on each field, 12 px as shadcn's `grid gap-3`: nothing is changed on the reference
const formReference = async () => withCss(await referenceOf(FORM_REF), TEST_CSS_NOCARET)
const TEST_CSS_NOCARET = 'input{caret-color:transparent!important}*:focus-visible{outline:none!important}'
const FORM_SEL = {
  content: SEL.content,
  header: SEL.header,
  body: '[data-slot=dialog-content] > .gap-4, dialog > form',
  name: '[data-slot=dialog-content] > .gap-4 > :nth-child(1), dialog > form > label:nth-last-child(2)',
  username: '[data-slot=dialog-content] > .gap-4 > :nth-child(2), dialog > form > label:nth-last-child(1)',
  nameInput: '[data-slot=dialog-content] > .gap-4 > :nth-child(1) > input, dialog > form > label:nth-last-child(2) > input',
  usernameInput: '[data-slot=dialog-content] > .gap-4 > :nth-child(2) > input, dialog > form > label:nth-last-child(1) > input',
  footer: '[data-slot=dialog-footer], dialog > :nth-last-child(2)',
}
// The demo's values "Pedro Duarte" and "@peduarte" are in the reference and in the kit: the kit's are weight 500 on a line of 19.25 or 22 px where shadcn's are 400 on 20 or 24 (gap field-control-weight: a core field's control takes its label's type), so the cells that hold the fields are over the gate, as rendered. On focus the browser selects the typed text, which is wider at weight 500: the focus cells are more.
const BODY = { content: [1078, 1050, 1078, 1050, 1296, 1241], body: [1078, 1050, 1078, 1050, 1296, 1241], name: [584, 579, 584, 579, 703, 677], username: [494, 471, 494, 471, 593, 564] }
const CONTROLS = {
  nameInput: [584, 584, 1479, 579, 579, 1479, 584, 584, 1479, 579, 579, 1479, 703, 703, 1764, 677, 677, 1764],
  usernameInput: [494, 494, 1241, 471, 471, 1241, 494, 494, 1241, 471, 471, 1241, 593, 593, 1476, 564, 564, 1476],
}
for (const name of ['content', 'header', 'body', 'name', 'username', 'footer'] as const)
  test(`open dialog with the demo's body: ${name} ${name in BODY ? 'is over the gate by field-control-weight, as rendered' : 'matches shadcn at rest in every cell'} `, { timeout: 180_000 }, async (t) => {
    const cells = await run(await formReference(), formPage(), FORM_SEL[name], REST, { click: OPEN })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    if (name in BODY) {
      pinned(cells, ALL)
      figures(cells, BODY[name as keyof typeof BODY])
    } else {
      assert.deepEqual(fails(cells), [])
      figures(cells, ZERO)
    }
  })
for (const name of ['nameInput', 'usernameInput'] as const)
  test(`open dialog with the demo's body: the ${name === 'nameInput' ? 'Name' : 'Username'} control at rest, hover and focus-visible`, { timeout: 180_000 }, async (t) => {
    const cells = await run(await formReference(), formPage(), FORM_SEL[name], STATES, { click: OPEN })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, CONTROLS[name])
  })

// On a `centreMaxWidth` site (every `culm init` site), core gives a block with a max width and no slot align of its own `align-self:center;width:100%` (compile/styles.ts:433-439): the fixed content was then the viewport wide from 16 px, 16 px off the right edge of a phone. A slot align of `start` is a choice of its own, so the content keeps its inset (the content is `fixed`, so the align draws nothing else).
test('on a centreMaxWidth site the content is 16 px in from each side of a phone, as without it', { timeout: 120_000 }, async () => {
  for (const html of [culmPage(() => {}, true), culmPage(() => {}, false)]) {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, 390, 900)
    try {
      const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
      await p.click(b.x, b.y)
      await new Promise((r) => setTimeout(r, 400))
      assert.deepEqual(await p.eval<number[]>(`(() => { const r = document.querySelector('dialog').getBoundingClientRect(); return [r.x, r.width] })()`), [16, 358])
    } finally {
      await p.close()
    }
  }
})
test.todo('gap dialog-width-font-size: shadcn\'s `max-w-[calc(100%-2rem)]` has no form in core (a width is fit, fill or a size, style/decl.ts:146-165; inset has no auto), so the dialog and the alert dialog take the browser\'s own `max-width: calc(100% - 6px - 2em)` on a modal dialog at the panel\'s font size of 13 px (2em at 13 px plus 6 is shadcn\'s 32); exact at 1280, 834 and 390 px, but two costs: (a) a site whose styles.textRange starts above 13 refuses both blocks at panel, style.base.size (core validate/required.ts:220-227), a regression against 93ebc64, where both validated on a site with a minimum of 14, as it already refuses the six blocks that draw 12 px text (attachment, attachment-group, badge, bubble confirm, kbd, message); (b) a text, a heading or a link button a site adds inside the panel with no size inherits the 13 (measured: 13, 15.21 and 13 px); the lever goes when core has a width form (asked of core, with the owner; no ruling yet); not a pixel gap')
test.todo('gap dialog-ease-curve: shadcn\'s content animates 200 ms (duration-200, dialog.tsx:64) and its overlay the default 150 ms (dialog.tsx:42), both on tw-animate-css 1.4.0\'s default `ease`, cubic-bezier(0.25,0.1,0.25,1), as no ease-* class is set; the kit runs the panel and the backdrop at 200 ms on core\'s `out`, cubic-bezier(0,0,0.2,1), because core has no `ease` curve (EASES, style/decl.ts:269-277 at 952ca886) and the backdrop takes the dialog\'s timing (compile/opening.ts:79-90); the largest gap in progress is 0.225, 28 ms in (smooth would be 0.173); not a pixel gap')
test.todo('gap field-control-weight (dialog): the demo fields hold "Pedro Duarte" and "@peduarte" at the label\'s weight 500 and line (19.25 px at 1280, 22 below 768) where shadcn\'s are 400 and 20 / 24: a core field has one type for its label and its control; the body cells are over the gate as rendered (BODY, CONTROLS)')
test.todo('gap dialog-form-save: the demo\'s Save changes submits its form; Save changes here is a command button that closes the dialog (a button with a command cannot also be a form\'s submit, core validate/tree.ts:2013), and the footer is outside the body\'s form, so the two fields post nowhere: the form is the only container core allows a field in (validate/tree.ts:1688-1692); not a pixel gap')

// The dialog as the content is a modal <dialog>, which the browser clamps to the viewport less 6 px and 2em (`max-height: calc(100% - 6px - 2em)`); shadcn's content has no max-height. `maxHeight: 2000px` replaces the clamp (core has no `none`): with the demo's body at 390 px, a viewport 20 px taller than shadcn's content shows the whole content, as shadcn's. Other design: no maxHeight, the browser's clamp cuts it.
test('the dialog is as tall as shadcn\'s content in a viewport 20 px taller than it (maxHeight lifts the browser clamp; without it the dialog is 12 px short)', { timeout: 120_000 }, async () => {
  const height = async (html: string, w: number, h: number, culm: boolean) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, h)
    try {
      if (culm) {
        const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
        await p.click(b.x, b.y)
        await new Promise((r) => setTimeout(r, 400))
      }
      return await p.eval<number>(`Math.round(document.querySelector(${culm ? "'dialog'" : "'[data-slot=dialog-content]'"}).getBoundingClientRect().height)`)
    } finally {
      await p.close()
    }
  }
  const ref = await formReference()
  const noMax = withCss(culmPage((block) => {
    const r = applySetting(registry, block, 'fields', 'show')
    assert.ok(r.ok)
    Object.assign(block, r.root)
    delete nodeOf(block, 'panel').style!.base!.maxHeight
  }, true))
  const h = await height(ref, 390, 900, false)
  assert.equal(await height(formPage(), 390, h + 20, true), h, 'with maxHeight')
  assert.equal(await height(noMax, 390, h + 20, true), h - 12, 'other design, no maxHeight: the browser clamp (calc(100% - 6px - 2em) at the 13 px font)')
})

// A viewport shorter than the open dialog (shadcn's fixed content, 50% down and lifted half its height, is cut at both ends and nothing scrolls; the browser's centring of a modal dialog does the same, with a negative auto margin). The kit's box is shadcn's to the pixel at 390 x 300 and 1280 x 300, the demo's body included (the reference rows at 4 px). A `top: 50%` with the over-constrained `bottom: 0` pushed a dialog taller than half the screen up by 62 px here.
test('in a viewport shorter than the open dialog (390 x 300, 1280 x 300) the box is shadcn\'s: centred and cut at both ends', { timeout: 180_000 }, async () => {
  const rect = async (html: string, w: number, h: number, culm: boolean) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, h)
    try {
      if (culm) {
        const b = await p.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main button').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 } })()`)
        await p.click(b.x, b.y)
        await new Promise((r) => setTimeout(r, 400))
      }
      return await p.eval<number[]>(`(() => { const r = document.querySelector(${culm ? "'dialog'" : "'[data-slot=dialog-content]'"}).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })()`)
    } finally {
      await p.close()
    }
  }
  const ref = await formReference()
  for (const [w, h] of [[390, 300], [1280, 300]]) {
    assert.deepEqual(await rect(formPage(), w, h, true), await rect(ref, w, h, false), `the demo's body at ${w} x ${h}`)
    assert.deepEqual(await rect(page, w, h, true), await rect(open, w, h, false), `the default dialog at ${w} x ${h}`)
  }
})
