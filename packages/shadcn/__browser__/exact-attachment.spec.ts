import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, type Cell } from '@culmjs/ui-base'
import { ALL, fails, figures, line, pinned, withCss } from './pins.ts'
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

type Part = { look?: string; set: Record<string, string> }
function block(id: string, p: Part): Node {
  const r = insertBlock(registry, 'shadcn.attachment', p.look ?? 'default', id)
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

suite('attachment', [
  ['idle', { set: { state: 'idle', ...fill, title: 'selected-file.pdf', description: 'Ready to upload', ...remove('selected-file.pdf') } }],
  ['uploading', { set: { state: 'uploading', ...fill, title: 'design-system.zip', description: 'Uploading · 64%', a2Label: 'Cancel upload' } }, { cells: ALL, over: [26, 12, 26, 12, 26, 12] }],
  ['processing', { set: { state: 'processing', ...fill, title: 'market-research.pdf', description: 'Processing document', ...remove('market-research.pdf') } }, { cells: LIGHT, over: [14, 14, 14] }],
  ['error', { set: { state: 'error', ...fill, title: 'financial-model.xlsx', description: 'Upload failed. Try again.', copy: 'show', a1Label: 'Copy link', ...remove('financial-model.xlsx') } }],
  ['done', { set: { state: 'done', ...fill, title: 'uploaded-report.pdf', description: 'Uploaded · 1.8 MB', ...remove('uploaded-report.pdf') } }],
])

const none = { actions: '' }
suite('attachment-sizes', [
  ['default', { set: { ...fill, ...none, title: 'Default attachment', description: 'PDF \u00b7 2.4 MB' } }],
  ['sm', { set: { size: 'sm', ...fill, ...none, title: 'Small attachment', description: 'PDF \u00b7 2.4 MB' } }],
  ['xs without a description', { set: { size: 'xs', ...fill, ...none, descriptionShown: '', title: 'Extra small attachment' } }],
  ['xs with an action', { set: { size: 'xs', ...fill, title: 'Extra small attachment', description: 'PDF \u00b7 2.4 MB', a2Label: 'Remove' } }],
  ['default w-fit with an action', { set: { title: 'sales-dashboard.pdf', description: 'PDF \u00b7 2.4 MB', a2Label: 'Download' } }],
  ['image media, done', { look: 'image', set: { src: PLACEHOLDER, ...fill, ...none, title: 'Workspace', description: 'JPEG \u00b7 1.2 MB' } }],
  ['image media, uploading (opacity 0.6)', { look: 'image', set: { src: PLACEHOLDER, state: 'uploading', ...fill, ...none, title: 'Workspace', description: 'Uploading \u00b7 64%' } }, { cells: LIGHT, over: [12, 12, 12] }],
])

suite('attachment-vertical', [
  ['vertical image', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB' } }],
  ['vertical image with an action', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB', a2Label: 'Remove workspace.jpg' } }],
  ['vertical icon', { set: { orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF \u00b7 2.4 MB' } }],
  ['vertical error', { set: { state: 'error', orientation: 'vertical', actions: '', title: 'model.xlsx', description: 'Failed' } }],
  ['vertical uploading', { set: { state: 'uploading', orientation: 'vertical', actions: '', title: 'archive.zip', description: '64%' } }, { cells: ALL, over: [24, 15, 24, 15, 24, 15] }],
  ['vertical sm image', { look: 'image', set: { src: PLACEHOLDER, size: 'sm', orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB' } }],
  ['vertical xs icon', { set: { size: 'xs', orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF' } }],
], true, ['rest'], '', true)

suite('attachment-trigger', [
  ['with a trigger: rest, hover and focus-visible', { set: { ...fill, trigger: 'show', copy: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a1Label: 'Copy link', a2Label: 'Remove research-summary.pdf' } }, { cells: FOCUS, over: [136, 71, 136, 71, 136, 71] }],
  ['vertical image with a trigger: rest, hover and focus-visible', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', trigger: 'show', title: 'workspace.jpg', description: 'JPEG \u00b7 1.2 MB', a2Label: 'Remove workspace.jpg' } }, { cells: FOCUS, over: [138, 75, 138, 75, 138, 75] }],
], true, ['rest', 'hover', 'focus-visible'], ' > :last-child')

suite('attachment-group', [
  ['group of three w-64 cards', { look: 'group', set: { src: PLACEHOLDER } }, { cells: (c) => c.width < 1280, over: [74214, 74214, 32922, 32922] }],
  ['gallery of five vertical pictures', { look: 'gallery', set: { src: PLACEHOLDER } }, { cells: (c) => c.width === 390, over: [70446, 70446] }],
], false, ['rest'], '', false, false) // no pause: pausing sets currentTime on shadcn's scroll-timeline mask animation, which throws

// Gaps (R1: each also has a SOURCE.md Gaps bullet, a README mark and a stable-plan bullet). The figures are pixels over the gate, measured on this page; a clip of a different size counts every pixel.
test.todo('gap animate-shimmer: the title of an uploading or processing attachment shimmers in shadcn (`animate-shimmer`, a 2 s gradient sweep clipped to the text) and Culm draws it still. Even at t=0 the gradient is not the same: the reference letters at the left edge of the title are the highlight colour, Culm\'s are the plain text colour. Over at t=0: uploading 26 (light) and 12 (dark), processing 14 and 0, image uploading 12 and 0, vertical uploading 24 and 15, at 1280, 834 and 390 px')
test.todo('gap attachment-group-scroll: shadcn\'s AttachmentGroup has `scroll-fade-x` (a mask that fades the overflowing end, scroll-driven), `scrollbar-none`, `scroll-px-1` and `overscroll-x-contain`; core has none of the four. Culm\'s group scrolls with `overflow: scroll-x` and `snap`, so a group wider than its box shows the browser\'s 15 px scrollbar and no fade (a clip of another height: every pixel over). Over: the group of three at 834 px 74,214 and at 390 px 32,922 (light and dark); the gallery at 390 px 70,446; at 1280 px, where nothing overflows, 2 and 9')
test.todo('gap attachment-focus-ring: shadcn draws `focus-within:ring-1 ring-ring/50` on the card when anything inside it is focused. Culm draws the trigger\'s ring from the trigger (a child: three shadow layers) so its focus-visible corner arcs differ by up to 18 levels: 136 (light) and 71 (dark) px over on a horizontal card, 138 and 75 vertical, at every width. A focused action (the copy or remove button) draws no card ring at all in Culm (a focus layer is `:focus-visible` on the node itself, core has no `:focus-within` on a card): probed on the five-state page, 2,642 (light) and 2,635 (dark) px over at 1280, 1,750 and 1,742 at 834, 862 and 854 at 390; the gate cannot shoot it because it clips the element it focuses, the action')
