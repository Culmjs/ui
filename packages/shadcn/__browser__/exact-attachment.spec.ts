import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage, type Cell } from '@culmjs/ui-base'
import { fails, figures, line, pinned, withCss } from './pins.ts'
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
const FOCUS = (c: Cell) => c.state === 'focus-visible'
const LIGHT = (c: Cell) => c.scheme === 'light'
const DARK = (c: Cell) => c.scheme === 'dark'
const nth = (n: number) => `main > div > :nth-child(${n})`
const fill = { width: 'fill' }
const remove = (title: string) => ({ a2Label: `Remove ${title}` })

/** A recorded gap: the cells it covers and the pixels over the gate each had when it was measured (width, then light and dark, then state). */
type Gap = { cells: (c: Cell) => boolean; over: number[] }
type Item = [string, Part, Gap?]
/** The browser's scrollbar height: 15 with classic scrollbars, 0 with overlay ones (macOS draws overlay scrollbars when no mouse is connected, so it can change between runs). */
const SCROLLBAR = await (async () => {
  const page = await openPage(`data:text/html,${encodeURIComponent('<div id=a style="overflow-x:auto;width:50px"><div style="width:200px;height:1px"></div></div>')}`, 800, 600)
  try {
    return await page.eval<number>('a.offsetHeight - a.clientHeight')
  } finally {
    await page.close()
  }
})()
assert.ok(SCROLLBAR === 15 || SCROLLBAR === 0, `the scrollbar is ${SCROLLBAR} px tall: only 15 (classic) and 0 (overlay) are recorded for attachment-group-scroll`)
/** attachment-group-scroll: the figures of a scrolling group depend on the scrollbar style (a classic bar makes the clip 15 px taller than shadcn's). */
const scrollGap = (classic: Gap, overlay: Gap): Gap => (SCROLLBAR === 15 ? classic : overlay)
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
  ['with a trigger: rest, hover and focus-visible', { set: { ...fill, trigger: 'show', copy: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a1Label: 'Copy link', a2Label: 'Remove research-summary.pdf' } }, { cells: FOCUS, over: [136, 71, 136, 71, 136, 71] }],
  ['vertical image with a trigger: rest, hover and focus-visible', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', trigger: 'show', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB', a2Label: 'Remove workspace.jpg' } }, { cells: FOCUS, over: [138, 75, 138, 75, 138, 75] }],
  ['sm with a trigger', { set: { size: 'sm', ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }, { cells: FOCUS, over: [136, 71, 136, 71, 136, 71] }],
  ['xs with a trigger', { set: { size: 'xs', ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }, { cells: FOCUS, over: [100, 51, 100, 51, 100, 51] }],
  ['idle with a trigger', { set: { state: 'idle', ...fill, trigger: 'show', title: 'selected-file.pdf', description: 'Ready to upload', a2Label: 'Remove selected-file.pdf' } }, { cells: FOCUS, over: [1381, 1356, 1029, 979, 491, 466] }],
  ['error with a trigger', { set: { state: 'error', ...fill, trigger: 'show', title: 'financial-model.xlsx', description: 'Upload failed. Try again.', a2Label: 'Remove financial-model.xlsx' } }, { cells: FOCUS, over: [145, 2630, 145, 1738, 145, 850] }],
], true, ['rest', 'hover', 'focus-visible'], ' > :last-child')

suite('attachment-group', [
  ['group of three w-64 cards', { block: 'shadcn.attachment-group', look: 'group', set: { src: PLACEHOLDER } }, scrollGap({ cells: (c) => c.width < 1280, over: [74214, 74214, 32922, 32922] }, { cells: (c) => c.width === 390, over: [731, 2186] })],
  ['gallery of five vertical pictures', { block: 'shadcn.attachment-group', look: 'gallery', set: { src: PLACEHOLDER } }, scrollGap({ cells: (c) => c.width === 390, over: [70446, 70446] }, { cells: (c) => c.width === 390, over: [2294, 6088] })],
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

// Gaps (R1: each also has a SOURCE.md Gaps bullet, a README mark and a stable-plan bullet). The figures are pixels over the gate, measured on this page; a clip of a different size counts every pixel.
test.todo('gap shimmer-dark-highlight: the title of an uploading or processing attachment shimmers with core\'s `animate: \'shimmer\'` (2 s, linear, one five-stop highlight sweeping the letters, `background-position` 100% to 0%, a 3ch + 40 px spread: the same size, angle (110deg) and position as shadcn\'s `shimmer` utility at every time measured, and the light colours too: currentColor at 20% alpha in the middle, 60% on the two inner stops), but core has one highlight for both schemes (owner ruling) and shadcn\'s is brighter in dark (`oklch(from currentColor max(0.8, l + 0.4) c h / alpha + 0.4)`, white at full opacity over a near-white title) where core\'s is the dimmer 20% alpha one. Light is inside the gate at every time (6 px over at the uploading cards: the spinner\'s round caps, 0 at processing). Dark, at t=0 (the highlight is over the left letters), pixels over at 1280, 834 and 390 px: uploading 16, sm uploading 17, xs uploading 21, processing 11, image uploading 12, vertical uploading 15; vertical processing is inside the gate (8, 9 and 9). Mid-cycle (the highlight crosses the letters on the narrower pages), dark at 1280, 834 and 390 px: uploading 5, 317 and 603 at 500 ms, 5, 5 and 428 at 1,000, 5, 5 and 5 at 1,500; processing 0, 419 and 565 at 500, 0, 0 and 517 at 1,000, 0 at 1,500. The 5 is the spinner, not the title. What a person sees (dark, 500 ms): shadcn\'s title looks plain white (a white highlight over near-white letters) and the kit\'s shows a dim grey band sweeping the letters. Right to left: shadcn\'s shimmer reverses (animation-direction: reverse, attachment-utilities.css:488-490), core\'s has no rtl rule and stays normal')
test.todo('gap attachment-group-scroll: shadcn\'s AttachmentGroup has `scroll-fade-x` (a mask that fades the overflowing end, scroll-driven), `scrollbar-none`, `scroll-px-1` and `overscroll-x-contain`; core has none of the four. Culm\'s group scrolls with `overflow: scroll-x` and `snap`, so a group wider than its box shows the browser\'s scrollbar and no fade. With a classic 15 px scrollbar the clip is another height (every pixel over): the group of three at 834 px 74,214 and at 390 px 32,922 (light and dark), the gallery at 390 px 70,446. With overlay scrollbars (0 px, no mouse connected) the clips match and only the fade differs: the group of three 0 at 834 px (inside the gate), 731 (light) and 2,186 (dark) at 390 px, the gallery 2,294 (light) and 6,088 (dark) at 390 px and 9 at 834. At 1280 px, where nothing overflows, 2 and 9 in both styles. The spec measures the scrollbar and pins the matching figures')
test.todo('gap attachment-focus-ring: shadcn draws `focus-within:ring-1 ring-ring/50` on the card when anything inside it is focused. Culm draws the trigger\'s ring from the trigger (a child: three shadow layers whose first redraws the border), so its focus-visible corner arcs differ by up to 18 levels. Over at the focus-visible cell, light and dark, at every width: default 136 and 71, vertical 138 and 75, sm 136 and 71, xs 100 and 51 (the trigger\'s radius follows the card: 13, 13, 9). Idle: the solid redrawn border over the dashed one, 1,381 and 1,356 at 1280, 1,029 and 979 at 834, 491 and 466 at 390 px. Error: light 145; dark 2,630, 1,738 and 850 (the border colour is the light destructive/30 in dark too: a focus layer has no dark twin, and a dark layer would draw the ring unfocused; a per-scheme destructive-30 palette colour would fix it but the palette is capped at 32 colours and core has no opacity modifier on a palette colour). A focused action (the copy or remove button) draws no card ring at all in Culm (a focus layer is `:focus-visible` on the node itself, core has no `:focus-within` on a card): probed on the five-state page, 2,642 (light) and 2,635 (dark) px over at 1280, 1,750 and 1,742 at 834, 862 and 854 at 390; the gate cannot shoot it because it clips the element it focuses, the action')
