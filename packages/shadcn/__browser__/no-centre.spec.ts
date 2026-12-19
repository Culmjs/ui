import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { openPage } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

function block(id: string, blockId: string, blockLook: string, settings: [string, string | boolean][] = []): Node {
  const r = insertBlock(registry, blockId, blockLook, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  // core refuses two fields of a form that post under one name, so each field posts under its own id
  const own = (n: Node): Node => ({ ...n, ...(n.kind === 'field' ? { props: { ...n.props, post: n.id.replace(/[^a-z0-9]/g, '') } } : {}), ...(n.children ? { children: n.children.map(own) } : {}) })
  return own(root)
}

// Every text control (and tick box) of the kit in one form, on a site with no `centreMaxWidth` (what emptySite and every surface without a document give). (Core before 25052801 put a field's height and padding on its <label> there and the control kept its own 44 px minimum; now the size keys reach the control either way.) No size key may leave the control outside its label, or one field on top of the next.
const CONTROLS = [
  ['shadcn.input', 'default', []],
  ['shadcn.input', 'default', [['type', 'number']]],
  ['shadcn.input', 'default', [['type', 'date']]],
  ['shadcn.native-select', 'default', []],
  ['shadcn.native-select', 'default', [['size', 'sm']]],
  ['shadcn.textarea', 'default', []],
  ['shadcn.field', 'text', []],
  ['shadcn.field', 'email', []],
  ['shadcn.field', 'message', []],
  ['shadcn.input-group', 'start', []],
  ['shadcn.input-group', 'end', []],
  ['shadcn.input-group', 'icon', []],
  ['shadcn.input-group', 'block-start', []],
  ['shadcn.input-group', 'block-end', []],
  ['shadcn.input-group', 'textarea', []],
  ['shadcn.checkbox', 'default', []],
  ['shadcn.radio-group', 'default', []],
  ['shadcn.switch', 'default', []],
] as const

test('on a site without centreMaxWidth every text control sits inside its field or group and no field overlaps the next', { timeout: 60_000 }, async () => {
  const site = emptySite('Ada', look)
  assert.ok(!site.centreMaxWidth)
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = CONTROLS.map(([b, l, s], i) => block(`c${i}`, b, l, [...s] as [string, string][]))
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const page = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 1280, 900)
  try {
    const boxes = await page.eval<{ top: number; bottom: number; inside: boolean; what: string }[]>(`[...document.querySelectorAll('form > :not(.s-trap):not([type=hidden])')].map((w) => {
      const r = w.getBoundingClientRect()
      // the controls and buttons of a field wrapper (a <label>) or of a group (a <div> of fields): none may leave its box
      const inner = [...w.querySelectorAll('input:not([type=hidden]),textarea,select,button')].map((c) => c.getBoundingClientRect())
      return { top: r.top, bottom: r.bottom, what: w.tagName + ' ' + (w.textContent || '').slice(0, 20), inside: inner.every((c) => c.top >= r.top - 0.5 && c.bottom <= r.bottom + 0.5) }
    })`)
    assert.equal(boxes.length, CONTROLS.length)
    const bad = boxes.flatMap((b, i) => [
      ...(b.inside ? [] : [`${i} ${b.what}: the control is outside its field or group`]),
      ...(i > 0 && boxes[i - 1].bottom > b.top + 0.5 ? [`${i - 1} and ${i} overlap by ${(boxes[i - 1].bottom - b.top).toFixed(1)} px`] : []),
    ])
    assert.deepEqual(bad, [])
  } finally {
    await page.close()
  }
})

// The kit's display blocks (no field in them) on the same site: nothing inside a block leaves its box (a hidden part, display:none, has no box and is left out; so is the answer of a closed details, which the browser does not lay out: its box is stale, checkVisibility() is false), and no block overlaps the next. Task 8a adds one block at a time.
const DISPLAY = [
  ['shadcn.aspect-ratio', '16-9', [['src', 'https://example.com/a.jpg']]],
  ['shadcn.aspect-ratio', '1-1', [['src', 'https://example.com/a.jpg']]],
  ['shadcn.avatar', 'image', [['src', 'https://example.com/a.jpg'], ['badge', 'show'], ['size', 'lg']]],
  ['shadcn.avatar', 'fallback', [['badge', 'show']]],
  ['shadcn.avatar-group', 'default', []],
  ['shadcn.table', 'simple', [['selected', '2']]],
  ['shadcn.table', 'full', []],
  ['shadcn.empty', 'default', []],
  ['shadcn.empty', 'icon', []],
  ['shadcn.item', 'default', []],
  ['shadcn.item', 'icon', [['variant', 'outline'], ['size', 'sm']]],
  ['shadcn.item', 'image', [['src', 'https://example.com/a.jpg'], ['variant', 'muted']]],
  ['shadcn.item', 'icon', [['showHeader', 'show'], ['showFooter', 'show'], ['descriptionShown', 'hide']]],
  ['shadcn.item', 'icon', [['linked', 'link']]],
  ['shadcn.progress', 'default', []],
  ['shadcn.progress', 'still', []],
  ['shadcn.progress', 'static', []],
  ['shadcn.progress', 'reading', []],
  ['shadcn.item-group', 'default', []],
  ['shadcn.item-group', 'separated', [['variant', 'outline']]],
  ...['h1', 'h2', 'h3', 'h4', 'p', 'blockquote', 'list', 'code', 'p-with-code', 'lead', 'large', 'small', 'muted', 'table'].map((l) => ['shadcn.typography', l, []] as const),
  // the reactions overhang their bubble by design (`translate-y-3/4`), so they are left out of the check below; the bubble itself, its link and its group stay inside
  ...['default', 'link', 'group', 'confirm'].map((l) => ['shadcn.bubble', l, []] as const),
  ...['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive'].map((v) => ['shadcn.bubble', 'default', [['variant', v], ['align', 'end'], ['reactions', 'show'], ['side', 'top']]] as const),
  ['shadcn.bubble', 'link', [['variant', 'outline'], ['align', 'end']]],
  ...['default', 'bubbles', 'header-footer', 'actions', 'group'].map((l) => ['shadcn.message', l, []] as const),
  ...['default', 'muted', 'ghost', 'destructive'].map((v) => ['shadcn.message', 'default', [['variant', v], ['align', 'end'], ['footer', 'show'], ['header', 'show']]] as const),
  ...['default', 'image'].map((l) => ['shadcn.attachment', l, []] as const),
  ...['group', 'gallery'].map((l) => ['shadcn.attachment-group', l, []] as const),
  ...['idle', 'uploading', 'processing', 'error', 'done'].map((st) => ['shadcn.attachment', 'default', [['state', st], ['width', 'fill'], ['trigger', 'show'], ['copy', 'show']]] as const),
  ...['sm', 'xs'].map((sz) => ['shadcn.attachment', 'image', [['size', sz], ['width', 'fill']]] as const),
  ['shadcn.attachment', 'image', [['orientation', 'vertical'], ['state', 'uploading'], ['trigger', 'show']]],
  ...['default', 'vertical', 'separated', 'vertical-separated', 'text', 'vertical-text'].map((l) => ['shadcn.button-group', l, []] as const),
  ['shadcn.button-group', 'default', [['variant', 'ghost']]],
  ...['default', 'ellipsis'].map((l) => ['shadcn.breadcrumb', l, []] as const),
  ['shadcn.breadcrumb', 'default', [['label2', 'A section with a rather long name'], ['page', 'A page whose name is long enough to wrap onto a second line']]],
  ...['default', 'numbers'].map((l) => ['shadcn.pagination', l, []] as const),
  ['shadcn.pagination', 'default', [['active', '3']]],
  ['shadcn.accordion', 'faq', []],
  ['shadcn.collapsible', 'default', []],
  ...['default', 'line', 'vertical', 'vertical-line', 'icons'].map((l) => ['shadcn.tabs', l, []] as const),
  ...['multiple', 'single', 'spaced', 'disabled'].map((l) => ['shadcn.toggle-group', l, []] as const),
  ['shadcn.toggle', 'default', []],
  ['shadcn.toggle', 'default', [['variant', 'outline'], ['size', 'sm']]],
  ['shadcn.dialog', 'default', []],
  ['shadcn.dialog', 'default', [['footerClose', 'show']]],
  ['shadcn.alert-dialog', 'default', []],
  ['shadcn.alert-dialog', 'default', [['size', 'sm']]],
  ['shadcn.alert-dialog', 'default', [['media', 'show']]],
  ['shadcn.alert-dialog', 'default', [['size', 'sm'], ['media', 'show']]],
] as const

test('on a site without centreMaxWidth the display blocks hold their parts inside their boxes and no block overlaps the next', { timeout: 60_000 }, async () => {
  const site = emptySite('Ada', look)
  assert.ok(!site.centreMaxWidth)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = DISPLAY.map(([b, l, s], i) => block(`d${i}`, b, l, [...s] as [string, string][]))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const page = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 390, 900)
  try {
    const boxes = await page.eval<{ top: number; bottom: number; inside: boolean; insideY: boolean; what: string }[]>(`[...document.querySelectorAll('main > div > *')].map((w) => {
      const r = w.getBoundingClientRect()
      const inner = [...w.querySelectorAll('img,button,a,svg,p,span')].filter((e) => e.checkVisibility()).filter((e) => { for (let n = e; n && n !== w; n = n.parentElement) { const st = getComputedStyle(n); if (st.position === 'absolute' && st.transform !== 'none') return false } return true }).map((c) => c.getBoundingClientRect()).filter((c) => c.width || c.height)
      return { top: r.top, bottom: r.bottom, what: w.tagName + ' ' + (w.textContent || '').slice(0, 20), insideY: inner.every((c) => c.top >= r.top - 0.5 && c.bottom <= r.bottom + 0.5), inside: inner.every((c) => c.top >= r.top - 0.5 && c.bottom <= r.bottom + 0.5 && c.left >= r.left - 0.5 && c.right <= r.right + 0.5) }
    })`)
    assert.equal(boxes.length, DISPLAY.length)
    const bad = boxes.flatMap((b, i) => [
      // a scrolling row (the attachment group) reaches its cards past the box by scrolling sideways: only top and bottom are held for it
      ...((DISPLAY[i][0] === 'shadcn.attachment-group' ? b.insideY : b.inside) ? [] : [`${i} ${b.what}: a part is outside its block`]),
      ...(i > 0 && boxes[i - 1].bottom > b.top + 0.5 ? [`${i - 1} and ${i} overlap by ${(boxes[i - 1].bottom - b.top).toFixed(1)} px`] : []),
    ])
    assert.deepEqual(bad, [])
  } finally {
    await page.close()
  }
})
