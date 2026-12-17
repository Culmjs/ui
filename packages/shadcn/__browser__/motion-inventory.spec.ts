import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { buildReference, openPage, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'

// The static pixel gate cannot see motion that is missing. For every shadcn reference page that moves (a transition with a duration, or a keyframe animation), the kit page that stands for it must move too. Two checks per page:
// - T: shadcn has a transition and the kit page has no transition and no animation at all;
// - A: shadcn animates a property (the keyframes of a running animation, with transform, rotate and scale as one) that no animation of the kit page animates.
// A page that fails either is in GAPS, with the gap's name (R1) and what is missing. An entry for a page that passes fails the test, so a gap that closes is noticed. The inventory (shadcn's motion, the kit's, the verdict) prints as a diagnostic.
// What it cannot see. (1) The reference pages are static markup and theme.css defines no tw-animate-css, so `animate-in`/`animate-out` (the dialog and the alert dialog open and close: overlay fade, content fade and zoom, 200 ms) and `animate-accordion-down/up` never run on a page; their gaps are named in UNSEEN below, and a page whose markup has those classes and no named gap fails. (2) Rule T is per page: a page with any transition passes, so form-error, input-group and input-group-blocks read ok on their buttons while their controls have no transition (field-control-transition), and a transition on a tick box lands on its wrapping row (compile/styles.ts:471-476) where nothing visible moves. A beta.10 task that adopts a control transition must look at the control element itself, not at the page. (3) `progress` passes on the fill's transition alone: its grow-on-load is guarded by motion.spec.ts, not here.
const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

// reference page -> the kit page: a block, and the settings of its default look (none: every look of the block in one column). A block of fields goes in a shadcn.form (a field has to be in a form).
type Kit = [block: string, set?: Record<string, string | boolean>]
const attachment: Kit = ['shadcn.attachment', { state: 'uploading' }]
const KIT: Record<string, Kit> = {
  accordion: ['shadcn.accordion'],
  alert: ['shadcn.alert'],
  'alert-dialog': ['shadcn.alert-dialog'],
  attachment,
  'attachment-group': ['shadcn.attachment-group'],
  'attachment-sizes': attachment,
  'attachment-trigger': ['shadcn.attachment'],
  'attachment-vertical': attachment,
  badge: ['shadcn.badge'],
  'badge-icon': ['shadcn.badge'],
  breadcrumb: ['shadcn.breadcrumb'],
  'bubble-group': ['shadcn.bubble'],
  'bubble-link': ['shadcn.bubble'],
  button: ['shadcn.button'],
  'button-group': ['shadcn.button-group'],
  card: ['shadcn.card'],
  checkbox: ['shadcn.checkbox'],
  collapsible: ['shadcn.collapsible'],
  dialog: ['shadcn.dialog'],
  // the -open pages (dialog-open, alert-dialog-sm-media-open ...) are the open markup of a dialog: the kit dialog keeps its content in the page, closed
  empty: ['shadcn.empty'],
  field: ['shadcn.field'],
  'field-orientations': ['shadcn.field-layout'],
  'form-error': ['shadcn.form'],
  input: ['shadcn.input'],
  'input-group': ['shadcn.input-group'],
  'input-group-blocks': ['shadcn.input-group'],
  item: ['shadcn.item'],
  'item-group': ['shadcn.item-group'],
  'item-parts': ['shadcn.item'],
  'message-more': ['shadcn.message'],
  'native-select': ['shadcn.native-select'],
  pagination: ['shadcn.pagination'],
  progress: ['shadcn.progress'],
  'radio-group': ['shadcn.radio-group'],
  skeleton: ['shadcn.skeleton'],
  spinner: ['shadcn.spinner'],
  switch: ['shadcn.switch'],
  table: ['shadcn.table'],
  textarea: ['shadcn.textarea'],
}
// no kit block, so no kit page: the page is not paired (gap range-input, __tests__/slider.spec.ts)
const UNPAIRED = ['slider']
const FORM_BLOCKS = ['shadcn.checkbox', 'shadcn.field', 'shadcn.input', 'shadcn.input-group', 'shadcn.native-select', 'shadcn.radio-group', 'shadcn.switch', 'shadcn.textarea']

// page -> [gap name, what is missing]. A gap has its todo (here or in the spec that names it), a SOURCE.md bullet, a README mark and a bullet in the stable plan (R1).
const shimmer: [string, string] = ['animate-shimmer', 'the uploading title sweeps a gradient (background-position); the kit draws it still']
const control: [string, string] = ['field-control-transition', 'the control changes its border and ring at once (shadcn: transition-[color,box-shadow], 150 ms); a field writes transition to its label and paint to its control']
// the tick boxes are the browser's own boxes: there is no border or ring of shadcn's to fade, and the switch has no thumb to slide
const tick: [string, string] = ['native-appearance', 'the native box has no drawn border or ring to fade (shadcn: checkbox transition-shadow, radio transition-[color,box-shadow])']
const GAPS: Record<string, [name: string, missing: string]> = {
  attachment: shimmer,
  'attachment-sizes': shimmer,
  'attachment-vertical': shimmer,
  checkbox: tick,
  field: control,
  input: control,
  'native-select': control,
  'radio-group': tick,
  switch: ['native-appearance', 'the thumb slides (shadcn: transition-transform on the thumb, transition-all on the track); the kit has a native tick box with no thumb'],
  table: ['table-row-transition', 'a row fades its hover fill (transition-colors, 150 ms); core takes only paint and cursor on a table-row'],
  textarea: control,
}

// pages whose markup has animate-in/out or animate-accordion-*: the reference never plays them (theme.css has no tw-animate-css), so the gap is named here, and a page of that kind with no name fails
// the accordion's slide is drawn (core beta10's opening transition, opening.spec.ts), so its page has no unseen gap left
const DRAWN = ['accordion']
const unseenGap = (name: string) => (/^(alert-)?dialog/.test(name) ? 'dialog-open-animation' : undefined)

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
type Motion = { transitions: string[]; animated: string[]; names: string[] }
// what moves: every distinct "property duration" of a transition, the properties animated by a running animation (CSS or script), and the CSS animation names
const PROBE = `(async () => {
  await document.fonts.ready
  const t = new Set(), names = new Set(), animated = new Set()
  for (const e of document.body.querySelectorAll('*')) {
    const c = getComputedStyle(e), d = c.transitionDuration.split(', ')
    c.transitionProperty.split(', ').forEach((p, i) => { if (parseFloat(d[i % d.length]) > 0) t.add(p + ' ' + Math.round(parseFloat(d[i % d.length]) * 1000) + 'ms') })
    if (c.animationName !== 'none') c.animationName.split(', ').forEach((n) => names.add(n))
  }
  for (const a of document.getAnimations())
    if (!(a instanceof CSSTransition)) for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) animated.add(/^(transform|rotate|scale|translate)$/.test(p) ? 'transform' : p)
  return { transitions: [...t].sort(), animated: [...animated].sort(), names: [...names].sort() }
})()`

async function probe(page: Page, html: string, expectAnimation: boolean): Promise<Motion> {
  const dir = await mkdtemp(join(tmpdir(), 'culm-inventory-'))
  try {
    await writeFile(join(dir, 'page.html'), html)
    const url = pathToFileURL(join(dir, 'page.html')).href
    await page.send('Page.navigate', { url })
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)); i++) await wait(25)
    await page.eval('document.fonts.ready.then(() => true)')
    // core's motion runtime mounts after the fonts are ready: wait for its animation when one is expected
    if (expectAnimation) for (let i = 0; i < 100 && !(await page.eval<number>('document.getAnimations().length')); i++) await wait(50)
    else await wait(300)
    return await page.eval<Motion>(PROBE)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function kitPage([block, set]: Kit): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const def = ui.blocks!.find((b) => b.id === block)!
  const nodes = (set ? [def.looks[0]] : def.looks).map((l, i) => {
    const r = insertBlock(registry, block, l.id, `k${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of Object.entries(set ?? {})) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : `${k}: ${JSON.stringify(s.problems)}`)
      root = s.root
    }
    return root
  })
  if (FORM_BLOCKS.includes(block)) {
    // a form posts each field under its own name
    const post = (n: Node, id: string) => (n.kind === 'field' && (n.props = { ...n.props, post: id }), n.children?.forEach((c, i) => post(c, `${id}${i}`)))
    nodes.forEach((n, i) => post(n, `p${i}`))
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok)
    f.root.children = nodes
    site.pages[0].root.children = [f.root]
  } else site.pages[0].root.children = nodes
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  return compiled.html
}

const show = (m: Motion) => [...m.transitions.map((t) => `T ${t}`), ...m.animated.map((a) => `A ${a}`)].join('; ') || '-'

test('every shadcn reference page that moves has a kit page that moves, or its gap named', { timeout: 900_000 }, async (t) => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8') + '\n' + readFileSync(new URL('attachment-utilities.css', REF), 'utf8')
  const page = await openPage('about:blank', 1280, 900)
  const rows: string[] = []
  const bad: string[] = []
  const needed = new Set<string>()
  try {
    for (const file of readdirSync(REF).filter((f) => f.endsWith('.html')).sort()) {
      const name = file.slice(0, -5)
      if (UNPAIRED.includes(name)) {
        rows.push(`${name} | not paired (no kit block)`)
        continue
      }
      const markup = readFileSync(new URL(file, REF), 'utf8')
      // a reference page needs no wait: its CSS animations exist once the style is resolved
      const ref = await probe(page, await buildReference(markup, theme), false)
      // keyframes the reference theme does not define (tw-animate-css): the class is there, the animation is not, so the gate cannot see it. Printed, not failed.
      const hidden = !DRAWN.includes(name) && /\banimate-(in|out|accordion-\w+)\b/.test(markup)
      const unseen = hidden ? ` [markup only, not drawn by the reference: gap ${unseenGap(name)}]` : ''
      if (hidden && !unseenGap(name)) bad.push(`${name}: the markup has animate-in/out or animate-accordion and no gap is named for it in unseenGap`)
      if (!ref.transitions.length && !ref.animated.length) {
        rows.push(`${name} | - | | no motion${unseen}`)
        continue
      }
      const kit = KIT[name] ?? KIT[name.match(/^((?:alert-)?dialog)(-.*)?-open$/)?.[1] ?? '']
      if (!kit) {
        bad.push(`${name}: shadcn moves and no kit page is named in KIT`)
        continue
      }
      const mine = await probe(page, kitPage(kit), ref.animated.length > 0)
      const noTransition = ref.transitions.length > 0 && !mine.transitions.length && !mine.animated.length
      const noAnimation = ref.animated.filter((p) => !mine.animated.includes(p))
      const need = noTransition || noAnimation.length > 0
      if (need) needed.add(name)
      const gap = GAPS[name]
      // the same duration set on both sides, or a mismatch (printed, not failed: the transitions' properties differ by design)
      const dur = (m: Motion) => [...new Set(m.transitions.map((x) => x.split(' ').pop()))].join(',')
      const verdict = (need ? (gap ? `gap ${gap[0]}` : 'FAIL') : 'ok') + (ref.transitions.length && mine.transitions.length && dur(ref) !== dur(mine) ? ` (durations ${dur(ref)} vs ${dur(mine)})` : '')
      rows.push(`${name} | ${show(ref)} | ${show(mine)} | ${verdict}${unseen}`)
      if (need && !gap) bad.push(`${name}: ${[noTransition && 'shadcn has a transition and the kit page has no motion', noAnimation.length && `the kit page does not animate ${noAnimation.join(', ')}`].filter(Boolean).join('; ')}`)
      if (!need && gap) bad.push(`${name}: the gap ${gap[0]} (${gap[1]}) is closed, remove its entry`)
    }
  } finally {
    await page.close()
  }
  // an entry for a page that was not visited or does not need it (a typo, a page that stopped moving) is stale too
  for (const k of Object.keys(GAPS)) if (!needed.has(k)) bad.push(`${k}: a GAPS entry for a page that was not checked as missing motion`)
  t.diagnostic(`\npage | shadcn | kit | verdict\n${rows.join('\n')}`)
  console.log(`\npage | shadcn | kit | verdict\n${rows.join('\n')}`)
  assert.deepEqual(bad, [])
})


test.todo('gap field-control-transition: shadcn\'s input, textarea, native select and field say transition-[color,box-shadow] (150 ms), so the border and the focus ring fade. Core beta.9 writes a field\'s `transition` to its label (compile/styles.ts:468-476: a field\'s labelKeys hold every key but `input` and, for a text control, the paint) and its paint to the control (compile/styles.ts:1038-1047: ctlKeys are paint, nowrap, sizing and `input`), so no transition reaches the control. The input group, the form and the field layout draw such controls too. The checkbox, radio and switch are native boxes (gap native-appearance). Needs a control `transition` in core beta.10')
test.todo('gap dialog-open-animation: shadcn\'s DialogContent and AlertDialogContent also zoom from 95% on open and to 95% on close (zoom-in-95 / zoom-out-95, 200 ms), and the browser\'s own ::backdrop (rgba(0,0,0,.1)) does not fade; the kit fades the layer, which holds the overlay and the content, in and out over 200 ms (fade-in-0 / fade-out-0, closed by task M2 with core beta10 b7ead7bc compile/opening.ts). The zoom is not drawn: `opening` is accepted on a block with a layer, a details or a state-shown block only (the sentence "Its transition opening plays only on a layer, a details or a block a state shows and hides" refuses it on the content node, measured), so a scale can only go on the layer, and a transform on the layer makes it the containing block of the fixed overlay and content: the overlay then follows the layer\'s box, 18 px short of the screen\'s edge at top and bottom (the layer is 36 px short of the viewport, the browser\'s max-height of a modal dialog), settled as well as mid-zoom (rects at 1280 and 390 px, shots in the M2 report folder, m2-shots). Core would have to offer `opening` on a node inside a layer (the content), shown and hidden with the layer, or a layer scale that does not become a containing block (`scale` on the layer\'s content only).')
