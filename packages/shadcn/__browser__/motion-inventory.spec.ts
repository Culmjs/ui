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
// The reference pages are static markup: a motion that needs a class change to start (accordion-open-animation: tw-animate-css, which theme.css does not define) is not on a page and cannot be seen here; its todo is in exact-accordion.spec.ts.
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
const GAPS: Record<string, [name: string, missing: string]> = {
  attachment: shimmer,
  'attachment-sizes': shimmer,
  'attachment-vertical': shimmer,
  checkbox: control,
  field: control,
  input: control,
  'native-select': control,
  'radio-group': control,
  switch: ['field-control-transition', 'the control and the thumb move (shadcn: transition-all, the thumb transform 150 ms); the kit has a native tick box and a field writes transition to its label'],
  table: ['table-row-transition', 'a row fades its hover fill (transition-colors, 150 ms); core takes only paint and cursor on a table-row'],
  textarea: control,
  // pending: the progress block's grow-on-load lands in the next commit, which removes this entry (and the test then holds it)
  progress: ['progress-pending', 'the fill grows to its width (transition-all, 150 ms)'],
}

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
  try {
    for (const file of readdirSync(REF).filter((f) => f.endsWith('.html')).sort()) {
      const name = file.slice(0, -5)
      if (UNPAIRED.includes(name)) {
        rows.push(`${name} | not paired (no kit block)`)
        continue
      }
      const markup = readFileSync(new URL(file, REF), 'utf8')
      const ref = await probe(page, await buildReference(markup, theme), true)
      // keyframes the reference theme does not define (tw-animate-css): the class is there, the animation is not, so the gate cannot see it. Printed, not failed.
      const unseen = /\banimate-(in|out|accordion-\w+)\b/.test(markup) ? ' [markup only: animate-in/out, not drawn by the reference]' : ''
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
      const needed = noTransition || noAnimation.length > 0
      const gap = GAPS[name]
      // the same duration set on both sides, or a mismatch (printed, not failed: the transitions' properties differ by design)
      const dur = (m: Motion) => [...new Set(m.transitions.map((x) => x.split(' ').pop()))].join(',')
      const verdict = (needed ? (gap ? `gap ${gap[0]}` : 'FAIL') : 'ok') + (ref.transitions.length && mine.transitions.length && dur(ref) !== dur(mine) ? ` (durations ${dur(ref)} vs ${dur(mine)})` : '')
      rows.push(`${name} | ${show(ref)} | ${show(mine)} | ${verdict}${unseen}`)
      if (needed && !gap) bad.push(`${name}: ${[noTransition && 'shadcn has a transition and the kit page has no motion', noAnimation.length && `the kit page does not animate ${noAnimation.join(', ')}`].filter(Boolean).join('; ')}`)
      if (!needed && gap) bad.push(`${name}: the gap ${gap[0]} (${gap[1]}) is closed, remove its entry`)
    }
  } finally {
    await page.close()
  }
  t.diagnostic(`\npage | shadcn | kit | verdict\n${rows.join('\n')}`)
  console.log(`\npage | shadcn | kit | verdict\n${rows.join('\n')}`)
  assert.deepEqual(bad, [])
})


test.todo('gap field-control-transition: shadcn\'s controls (input, textarea, native select, checkbox, radio, switch) say transition-[color,box-shadow] (150 ms; the switch thumb transform), so the border and the focus ring fade. Core beta.9 writes a field\'s `transition` to its label (compile/styles.ts:468-476: a field\'s labelKeys hold every key but `input` and, for a text control, the paint) and its paint to the control (compile/styles.ts:1038-1047: ctlKeys are paint, nowrap, sizing and `input`; a tick box takes `input` alone, whose keys are bg, color, border and radius, document/types.ts:401), so no transition reaches the control. Needs a control `transition` in core beta.10')
