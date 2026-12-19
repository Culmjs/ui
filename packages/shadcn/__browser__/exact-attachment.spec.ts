import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage, type Cell } from '@culmjs/ui-base'
import { fails, figures, line, pinned, RING_OF, withCss } from './pins.ts'
import { PHOTO, PLACEHOLDER } from './photo.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const theme = readFileSync(new URL('theme.css', REF), 'utf8') + '\n' + readFileSync(new URL('attachment-utilities.css', REF), 'utf8')
const refs: Record<string, string> = {}
before(async () => {
  for (const n of ['attachment', 'attachment-sizes', 'attachment-vertical', 'attachment-group', 'attachment-trigger']) refs[n] = await buildReference(readFileSync(new URL(`${n}.html`, REF), 'utf8'), theme)
})

type Part = { block?: string; look?: string; set: Record<string, string> }
function block(id: string, p: Part): Node {
  const r = insertBlock(registry, p.block ?? 'shadcn.attachment', p.look ?? 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(p.set)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : `${k}=${v} ${JSON.stringify(s.problems)}`)
    root = s.root
  }
  return root
}
/** The reference page's column: padding 24, gap 16; `start` aligns the items to the start (the pages whose attachments are not w-full). */
function culmPage(parts: Part[], start = false, row = false): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = row ? { base: { padding: 24, gap: 16, direction: 'row', wrap: true, align: 'start' }, phone: { direction: 'row' } } : { base: { padding: 24, gap: 16, ...(start ? { align: 'start' } : {}) } }
  root.children = parts.map((p, i) => block(`b${i + 1}`, p))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html.replaceAll(PLACEHOLDER, PHOTO)
}
const LIGHT = (c: Cell) => c.scheme === 'light'
const DARK = (c: Cell) => c.scheme === 'dark'
const nth = (n: number) => `main > div > :nth-child(${n})`
const fill = { width: 'fill' }
const remove = (title: string) => ({ a2Label: `Remove ${title}` })

/** A recorded gap: the cells it covers and the pixels over the gate each had when it was measured (width, then light and dark, then state). */
type Gap = { cells: (c: Cell) => boolean; over: number[] }
type Item = [string, Part, Gap?]
function suite(file: string, items: Item[], start = false, states: ('rest' | 'hover' | 'focus-visible')[] = ['rest'], inner = '', row = false, pause = true) {
  for (const [i, [name, , gap]] of items.entries()) {
    test(`shadcn.attachment ${name} (${file}.html) matches shadcn in every cell`, { timeout: 240_000 }, async (t) => {
      const cells = await gate({ reference: withCss(refs[file]), culm: withCss(culmPage(items.map(([, p]) => p), start, row)), selector: nth(i + 1) + inner, states, pause: pause ? 0 : undefined })
      assert.equal(cells.length, 6 * states.length)
      t.diagnostic(line(cells))
      if (!gap) return assert.deepEqual(fails(cells), [])
      pinned(cells, gap.cells)
      figures(cells, gap.over, gap.cells)
    })
  }
}

const STATE_CARDS: Item[] = [
  ['idle', { set: { state: 'idle', ...fill, title: 'selected-file.pdf', description: 'Ready to upload', ...remove('selected-file.pdf') } }],
  ['uploading', { set: { state: 'uploading', ...fill, title: 'design-system.zip', description: 'Uploading · 64%', a2Label: 'Cancel upload' } }, { cells: DARK, over: [16, 16, 16] }],
  ['processing', { set: { state: 'processing', ...fill, title: 'market-research.pdf', description: 'Processing document', ...remove('market-research.pdf') } }, { cells: DARK, over: [11, 11, 11] }],
  ['error', { set: { state: 'error', ...fill, title: 'financial-model.xlsx', description: 'Upload failed. Try again.', copy: 'show', a1Label: 'Copy link', ...remove('financial-model.xlsx') } }],
  ['done', { set: { state: 'done', ...fill, title: 'uploaded-report.pdf', description: 'Uploaded · 1.8 MB', ...remove('uploaded-report.pdf') } }],
]
suite('attachment', STATE_CARDS)

const none = { actions: '' }
suite('attachment-sizes', [
  ['default', { set: { ...fill, ...none, title: 'Default attachment', description: 'PDF \u00b7 2.4 MB' } }],
  ['sm', { set: { size: 'sm', ...fill, ...none, title: 'Small attachment', description: 'PDF \u00b7 2.4 MB' } }],
  ['xs without a description', { set: { size: 'xs', ...fill, ...none, descriptionShown: '', title: 'Extra small attachment' } }],
  ['xs with an action', { set: { size: 'xs', ...fill, title: 'Extra small attachment', description: 'PDF \u00b7 2.4 MB', a2Label: 'Remove' } }],
  ['default w-fit with an action', { set: { title: 'sales-dashboard.pdf', description: 'PDF \u00b7 2.4 MB', a2Label: 'Download' } }],
  ['image media, done', { look: 'image', set: { src: PLACEHOLDER, ...fill, ...none, title: 'Workspace', description: 'JPEG \u00b7 1.2 MB' } }],
  ['image media, uploading (opacity 0.6)', { look: 'image', set: { src: PLACEHOLDER, state: 'uploading', ...fill, ...none, title: 'Workspace', description: 'Uploading \u00b7 64%' } }, { cells: DARK, over: [12, 12, 12] }],
  ['sm uploading', { set: { state: 'uploading', size: 'sm', ...fill, ...none, title: 'Small upload', description: 'Uploading \u00b7 64%' } }, { cells: DARK, over: [17, 17, 17] }],
  ['xs uploading', { set: { state: 'uploading', size: 'xs', ...fill, ...none, title: 'Extra small upload', description: 'Uploading \u00b7 64%' } }, { cells: DARK, over: [21, 21, 21] }],
])

suite('attachment-vertical', [
  ['vertical image', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB' } }],
  ['vertical image with an action', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB', a2Label: 'Remove workspace.jpg' } }],
  ['vertical icon', { set: { orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF \u00b7 2.4 MB' } }],
  ['vertical error', { set: { state: 'error', orientation: 'vertical', actions: '', title: 'model.xlsx', description: 'Failed' } }],
  ['vertical uploading', { set: { state: 'uploading', orientation: 'vertical', actions: '', title: 'archive.zip', description: '64%' } }, { cells: DARK, over: [15, 15, 15] }],
  ['vertical sm image', { look: 'image', set: { src: PLACEHOLDER, size: 'sm', orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB' } }],
  ['vertical xs icon', { set: { size: 'xs', orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF' } }],
  ['vertical processing', { set: { state: 'processing', orientation: 'vertical', actions: '', title: 'archive.zip', description: 'Processing' } }],
], true, ['rest'], '', true)

suite('attachment-trigger', [
  ['with a trigger: rest, hover and focus-visible', { set: { ...fill, trigger: 'show', copy: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a1Label: 'Copy link', a2Label: 'Remove research-summary.pdf' } }],
  ['vertical image with a trigger: rest, hover and focus-visible', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', trigger: 'show', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB', a2Label: 'Remove workspace.jpg' } }],
  ['sm with a trigger', { set: { size: 'sm', ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }],
  ['xs with a trigger', { set: { size: 'xs', ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }],
  ['idle with a trigger', { set: { state: 'idle', ...fill, trigger: 'show', title: 'selected-file.pdf', description: 'Ready to upload', a2Label: 'Remove selected-file.pdf' } }],
  ['error with a trigger', { set: { state: 'error', ...fill, trigger: 'show', title: 'financial-model.xlsx', description: 'Upload failed. Try again.', a2Label: 'Remove financial-model.xlsx' } }],
], true, ['rest', 'hover', 'focus-visible'], ' > :last-child')

suite('attachment-group', [
  ['group of three w-64 cards', { block: 'shadcn.attachment-group', look: 'group', set: { src: PLACEHOLDER } }],
  ['gallery of five vertical pictures', { block: 'shadcn.attachment-group', look: 'gallery', set: { src: PLACEHOLDER } }],
], false, ['rest'], '', false, false) // no pause: pausing sets currentTime on shadcn's scroll-timeline mask animation, which throws

// The title's shimmer mid-cycle: core's `animate: 'shimmer'` and shadcn's `shimmer` are both a 2 s linear sweep, and the gate's pauseAnimations seeks the css loop of each page (the first frame is the suites above).
// the dark cells (1280, 834, 390 px) of the uploading and the processing card: the highlight is over the letters at 500 ms on the narrower pages, which shadcn's brighter dark highlight and core's single dim one draw differently (gap shimmer-dark-highlight)
const MID: Record<number, number[][]> = { 500: [[5, 317, 603], [0, 419, 565]], 1000: [[5, 5, 428], [0, 0, 517]], 1500: [[5, 5, 5], [0, 0, 0]] }
for (const pause of [500, 1000, 1500]) {
  test(`shadcn.attachment uploading and processing ${pause} ms into the shimmer match shadcn in the light scheme; the dark figures are pinned (gap shimmer-dark-highlight)`, { timeout: 240_000 }, async (t) => {
    for (const i of [1, 2]) { // attachment.html's uploading and processing cards (items 2 and 3)
      const name = STATE_CARDS[i][0]
      const cells = await gate({ reference: withCss(refs.attachment), culm: withCss(culmPage(STATE_CARDS.map(([, p]) => p))), selector: nth(i + 1), states: ['rest'], pause })
      t.diagnostic(`${name} ${pause}: ${line(cells)}`)
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells.filter(LIGHT)), [], `${name} light`)
      figures(cells, MID[pause][i - 1], (c) => !LIGHT(c))
    }
  })
}

// The card's ring is `focus-within:ring-1 ring-ring/50`: it shows when the trigger or an action has focus. The gate clips the focused element, which is inside the ring, so it cannot see it: read the card's box-shadow from both pages with each part focused.
for (const [what, find] of [['the trigger', `[...card.querySelectorAll('a, button')].at(-1)`], ['an action', `[...card.querySelectorAll('a, button')].find((e) => (e.getAttribute('aria-label') ?? e.textContent).includes('Remove'))`]] as const)
  for (const scheme of ['light', 'dark'] as const)
    test(`shadcn.attachment with a trigger: the card rings when ${what} has focus (${scheme}), as shadcn's does`, { timeout: 120_000 }, async () => {
      const read = async (html: string) => {
        const page = await openPage('about:blank', 1280, 800)
        try {
          // the scheme first: the reference's script sets its `dark` class once, at load
          await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
          await page.send('Page.navigate', { url: `data:text/html;charset=utf-8,${encodeURIComponent(withCss(html))}` })
          for (let i = 0; i < 100 && !(await page.eval<boolean>(`document.readyState === 'complete' && !!document.querySelector('main')`)); i++) await new Promise((r) => setTimeout(r, 50))
          await page.eval('document.fonts.ready.then(() => true)')
          return await page.eval<{ rest: string; focused: string }>(`(() => { const card = document.querySelector('main > div > :nth-child(1)'); const ring = ${RING_OF}; const rest = ring(getComputedStyle(card).boxShadow); ${find}.focus(); return { rest, focused: ring(getComputedStyle(card).boxShadow) } })()`)
        } finally {
          await page.close()
        }
      }
      const parts = { set: { ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }
      const ref = await read(refs['attachment-trigger'])
      const mine = await read(culmPage([parts], true))
      assert.equal(ref.rest, 'none')
      assert.notEqual(ref.focused, 'none')
      assert.equal(mine.rest, 'none')
      assert.equal(mine.focused, ref.focused)
    })

// gap attachment-trigger-outline: shadcn's trigger is `outline-none`; core refuses `outline: 'none'` on a node that draws no mark of its own (the card's ring is the ancestor's focusWithin), so the trigger keeps the browser's outline. Shot as rendered, the way outline-none was measured: no stylesheet takes the outline off either page.
// pixels over: 1280, 834 and 390 px, light then dark (the same two runs agreed)
const TRIGGER_OUTLINE = [5193, 7740, 3409, 5064, 1633, 2400]
test('shadcn.attachment trigger, focus-visible as rendered: the browser outline is the whole difference (gap attachment-trigger-outline)', { timeout: 240_000 }, async (t) => {
  const items = [{ set: { ...fill, trigger: 'show', copy: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a1Label: 'Copy link', a2Label: 'Remove research-summary.pdf' } }]
  const cells = await gate({ reference: refs['attachment-trigger'], culm: culmPage(items, true), selector: nth(1) + ' > :last-child', states: ['focus-visible'], pause: 0 })
  t.diagnostic(line(cells))
  pinned(cells, () => true)
  figures(cells, TRIGGER_OUTLINE)
})

test.todo(`gap attachment-trigger-outline: shadcn's AttachmentTrigger is outline-none and the card rings by focus-within; core refuses outline 'none' on a node that draws no mark of its own (validate/focusMark.js reads only the node's layers), so the trigger keeps the browser's focus outline. Shot as rendered (nothing removes the outline), trigger focus-visible, pixels over, light then dark at 1280, 834, 390 px: ${TRIGGER_OUTLINE.join(', ')}. Core ask: count an ancestor's focusWithin ring as the mark only for a node that covers that ancestor (position absolute, inset 0).`)

// Gaps (R1: each also has a SOURCE.md Gaps bullet, a README mark and a stable-plan bullet). The figures are pixels over the gate, measured on this page; a clip of a different size counts every pixel.
test.todo('gap shimmer-dark-highlight: the title of an uploading or processing attachment shimmers with core\'s `animate: \'shimmer\'` (2 s, linear, one five-stop highlight sweeping the letters, `background-position` 100% to 0%, a 3ch + 40 px spread: the same size, angle (110deg) and position as shadcn\'s `shimmer` utility at every time measured, and the light colours too: currentColor at 20% alpha in the middle, 60% on the two inner stops), but core has one highlight for both schemes (owner ruling) and shadcn\'s is brighter in dark (`oklch(from currentColor max(0.8, l + 0.4) c h / alpha + 0.4)`, white at full opacity over a near-white title) where core\'s is the dimmer 20% alpha one. Light is inside the gate at every time (6 px over at the uploading cards: the spinner\'s round caps, 0 at processing). Dark, at t=0 (the highlight is over the left letters), pixels over at 1280, 834 and 390 px: uploading 16, sm uploading 17, xs uploading 21, processing 11, image uploading 12, vertical uploading 15; vertical processing is inside the gate (8, 9 and 9). Mid-cycle (the highlight crosses the letters on the narrower pages), dark at 1280, 834 and 390 px: uploading 5, 317 and 603 at 500 ms, 5, 5 and 428 at 1,000, 5, 5 and 5 at 1,500; processing 0, 419 and 565 at 500, 0, 0 and 517 at 1,000, 0 at 1,500. The 5 is the spinner, not the title. What a person sees (dark, 500 ms): shadcn\'s title looks plain white (a white highlight over near-white letters) and the kit\'s shows a dim grey band sweeping the letters. Right to left: shadcn\'s shimmer reverses (animation-direction: reverse, attachment-utilities.css:488-490), core\'s has no rtl rule and stays normal')
