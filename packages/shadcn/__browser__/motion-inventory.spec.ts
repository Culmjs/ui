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
// What it cannot see. (1) The reference pages are static markup and theme.css defines no tw-animate-css, so `animate-in`/`animate-out` (the dialog and the alert dialog open and close: overlay fade, content fade and zoom, 200 ms) and `animate-accordion-down/up` never run on a page; the accordion's slide and the dialogs' fade, zoom and backdrop fade are drawn, so they are in DRAWN (`opening.spec.ts` measures them), and a page whose markup has those classes and is neither drawn nor named in `unseenGap` fails. (2) Rule T is per page: a page with any transition passes, so a page reads ok on its buttons while its controls have none (the text controls' transition is measured on the control element itself, `opening.spec.ts`), and a transition on a tick box lands on its wrapping row where nothing visible moves. (3) `progress` passes on the fill's transition alone: its grow-on-load is guarded by motion.spec.ts, not here.
const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

// reference page -> the kit page: a block, and the settings of its default look (none: every look of the block in one column). A block of fields goes in a shadcn.form (a field has to be in a form).
type Kit = [block: string, set?: Record<string, string | boolean>]
const attachment: Kit = ['shadcn.attachment', { state: 'uploading' }]
const KIT: Record<string, Kit> = {
  accordion: ['shadcn.accordion'],
  combobox: ['shadcn.combobox'],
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
  calendar: ['shadcn.calendar', {}], // the first look alone: all looks on one page are past core's 2,000 nodes
  'button-group': ['shadcn.button-group'],
  card: ['shadcn.card'],
  carousel: ['shadcn.carousel'],
  checkbox: ['shadcn.checkbox'],
  collapsible: ['shadcn.collapsible'],
  'data-table': ['shadcn.data-table'],
  dialog: ['shadcn.dialog'],
  'message-scroller': ['shadcn.message-scroller'],
  drawer: ['shadcn.drawer'],
  // the sidebar and its screens: the width, the label and the button transitions (the -collapsed pages are the same markup closed)
  sidebar: ['shadcn.sidebar'],
  'sidebar-collapsed': ['shadcn.sidebar'],
  'sidebar-01': ['shadcn.sidebar-01'],
  'sidebar-01-collapsed': ['shadcn.sidebar-01'],
  'sidebar-02': ['shadcn.sidebar-02'],
  'sidebar-02-collapsed': ['shadcn.sidebar-02'],
  'sidebar-05': ['shadcn.sidebar-05'],
  'sidebar-05-collapsed': ['shadcn.sidebar-05'],
  'sidebar-06': ['shadcn.sidebar-06'],
  'sidebar-06-collapsed': ['shadcn.sidebar-06'],
  'sidebar-08': ['shadcn.sidebar-08'],
  'sidebar-08-collapsed': ['shadcn.sidebar-08'],
  'sidebar-04': ['shadcn.sidebar-04'],
  'sidebar-04-collapsed': ['shadcn.sidebar-04'],
  'sidebar-14': ['shadcn.sidebar-14'],
  'sidebar-14-collapsed': ['shadcn.sidebar-14'],
  'sidebar-13': ['shadcn.sidebar-13'],
  'sidebar-13-open': ['shadcn.sidebar-13'],
  'sidebar-03': ['shadcn.sidebar-03'],
  'sidebar-03-collapsed': ['shadcn.sidebar-03'],
  'sidebar-07': ['shadcn.sidebar-07'],
  'sidebar-07-collapsed': ['shadcn.sidebar-07'],
  'sidebar-09': ['shadcn.sidebar-09'],
  'sidebar-09-collapsed': ['shadcn.sidebar-09'],
  'sidebar-10': ['shadcn.sidebar-10'],
  'sidebar-10-collapsed': ['shadcn.sidebar-10'],
  'sidebar-11': ['shadcn.sidebar-11'],
  'sidebar-11-collapsed': ['shadcn.sidebar-11'],
  'sidebar-16': ['shadcn.sidebar-16'],
  'sidebar-16-collapsed': ['shadcn.sidebar-16'],
  'sidebar-10-popover': ['shadcn.sidebar-10'],
  'sidebar-floating': ['shadcn.sidebar'],
  'sidebar-floating-collapsed': ['shadcn.sidebar'],
  'sidebar-inset': ['shadcn.sidebar'],
  'sidebar-inset-collapsed': ['shadcn.sidebar'],
  'sidebar-none': ['shadcn.sidebar'],
  'sidebar-right': ['shadcn.sidebar'],
  'sidebar-right-collapsed': ['shadcn.sidebar'],
  sheet: ['shadcn.sheet'],
  menubar: ['shadcn.menubar'],
  'navigation-menu': ['shadcn.navigation-menu'],
  // the -open pages (dialog-open, alert-dialog-sm-media-open ...) are the open markup of a dialog: the kit dialog keeps its content in the page, closed
  'context-menu': ['shadcn.context-menu'],
  'input-otp': ['shadcn.input-otp'],
  'dropdown-menu': ['shadcn.dropdown-menu'],
  'dropdown-menu-sets': ['shadcn.dropdown-menu'],
  empty: ['shadcn.empty'],
  field: ['shadcn.field'],
  'field-orientations': ['shadcn.field-layout'],
  'form-error': ['shadcn.form'],
  input: ['shadcn.input'],
  'hover-card': ['shadcn.hover-card'],
  'input-group': ['shadcn.input-group'],
  'input-group-blocks': ['shadcn.input-group'],
  item: ['shadcn.item'],
  'item-group': ['shadcn.item-group'],
  'item-parts': ['shadcn.item'],
  // the screens (the screens lane): the motion of their controls, links and buttons
  'login-01': ['shadcn.login-01'],
  'login-02': ['shadcn.login-02'],
  'login-03': ['shadcn.login-03'],
  'login-04': ['shadcn.login-04'],
  'login-05': ['shadcn.login-05'],
  'message-more': ['shadcn.message'],
  'native-select': ['shadcn.native-select'],
  'scroll-area': ['shadcn.scroll-area'], 'scroll-area-rtl': ['shadcn.scroll-area'],
  select: ['shadcn.select'],
  'select-open': ['shadcn.select'],
  'select-lists': ['shadcn.select'],
  pagination: ['shadcn.pagination'],
  popover: ['shadcn.popover'],
  'date-picker': ['shadcn.date-picker', {}], // the first look alone, as the calendar's
  progress: ['shadcn.progress'],
  'radio-group': ['shadcn.radio-group'],
  skeleton: ['shadcn.skeleton'],
  slider: ['shadcn.slider'],
  'signup-01': ['shadcn.signup-01'],
  'signup-02': ['shadcn.signup-02'],
  'signup-03': ['shadcn.signup-03'],
  'signup-04': ['shadcn.signup-04'],
  'signup-05': ['shadcn.signup-05'],
  sonner: ['shadcn.sonner'],
  spinner: ['shadcn.spinner'],
  switch: ['shadcn.switch'],
  table: ['shadcn.table'],
  tabs: ['shadcn.tabs'],
  textarea: ['shadcn.textarea'],
  tooltip: ['shadcn.tooltip'],
  toggle: ['shadcn.toggle'],
  'toggle-group': ['shadcn.toggle-group'],
  // the loading toast, open at load: its spinner turns (the reference's animate-spin)
  toast: ['shadcn.toast', { type: 'loading', open: true }],
}
// a reference page with no kit block: none since the slider (W2 t1)
const UNPAIRED: string[] = []
const FORM_BLOCKS = ['shadcn.combobox', 'shadcn.slider', 'shadcn.checkbox', 'shadcn.field', 'shadcn.input', 'shadcn.input-group', 'shadcn.input-otp', 'shadcn.native-select', 'shadcn.radio-group', 'shadcn.switch', 'shadcn.textarea']

// page -> [gap name, what is missing]. A gap has its todo (here or in the spec that names it), a SOURCE.md bullet, a README mark and a bullet in the stable plan (R1).
// the tick controls are drawn since W2 t1 (core 1.5): their fade and the switch's slide are measured, so no gap is left here
const GLIDE: [string, string] = ['chart-tooltip-glide', "the tooltip slides from column to column (transform 400ms); the kit has a panel a column, so it jumps (core ask: one shared panel, as chart-hover-long)"]
const GAPS: Record<string, [name: string, missing: string]> = {
  ...Object.fromEntries(['advanced', 'default', 'formatter', 'icons', 'indicator-line', 'indicator-none', 'label-custom', 'label-formatter', 'label-none'].map((n) => [`chart-tooltip-${n}`, GLIDE])),
  slider: ['slider-thumb', "the thumb's ring fades in on hover and focus (transition-[color,box-shadow]); core's range thumb has a fixed ring and no hover or focus layer"],
}

// pages whose markup has animate-in/out or animate-accordion-*: the reference never plays them (theme.css has no tw-animate-css), so the gap is named here, and a page of that kind with no name fails
// the accordion's slide and the dialogs' fade, zoom and backdrop fade are drawn (core beta10's opening transition, a dialog's backdrop, opening.spec.ts), so those pages have no unseen gap left; a new page of this kind is named in unseenGap until it is drawn
// the charts (round 3): each demo's reference page is the live site's card, and its kit page the block of the same name
import { ROWS } from '../src/blocks/chart.ts'
for (const r of ROWS) KIT[r.name] = [`shadcn.${r.name}`]
// the sidebar screens' menus and popover, and sidebar-13's dialog, open with core's opening transition too
const DRAWN = (name: string) => name === 'accordion' || /^sidebar-(\d\d-(version|nav|project|team|user)-menu|10-popover|13-open)$/.test(name) || /^(alert-)?dialog/.test(name) || /^(drawer|sheet|menubar|navigation-menu|popover|hover-card|tooltip|dropdown-menu|context-menu|select)/.test(name) // the drawer and the sheet slide, the menus and panels fade, zoom and slide 8 px (style-opening.spec.ts and anchored-motion.spec.ts measure duration and curve part-way)
const unseenGap = (_name: string): string | undefined => undefined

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
    // a look that is a form itself (input OTP's) stands beside the others: a form cannot hold a form
    f.root.children = nodes.filter((n) => n.kind !== 'form')
    site.pages[0].root.children = [f.root, ...nodes.filter((n) => n.kind === 'form')]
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
      // a chart demo the kit has not built yet: its reference page is there (the live capture), the block is not
      if (name.startsWith('chart-') && !ROWS.some((r) => r.name === name)) {
        rows.push(`${name} | not built yet`)
        continue
      }
      if (UNPAIRED.includes(name)) {
        rows.push(`${name} | not paired (no kit block)`)
        continue
      }
      const markup = readFileSync(new URL(file, REF), 'utf8')
      // a reference page needs no wait: its CSS animations exist once the style is resolved
      const ref = await probe(page, await buildReference(markup, theme), false)
      // keyframes the reference theme does not define (tw-animate-css): the class is there, the animation is not, so the gate cannot see it. Printed, not failed.
      const hidden = !DRAWN(name) && /\banimate-(in|out|accordion-\w+)\b/.test(markup)
      const unseen = hidden ? ` [markup only, not drawn by the reference: gap ${unseenGap(name)}]` : ''
      if (hidden && !unseenGap(name)) bad.push(`${name}: the markup has animate-in/out or animate-accordion and no gap is named for it in unseenGap`)
      if (!ref.transitions.length && !ref.animated.length) {
        rows.push(`${name} | - | | no motion${unseen}`)
        continue
      }
      const kit = KIT[name] ?? KIT[name.match(/^((?:alert-)?dialog|drawer|sheet|menubar|navigation-menu)(-.*)?-open$/)?.[1] ?? '']
      if (!kit) {
        bad.push(`${name}: shadcn moves and no kit page is named in KIT`)
        continue
      }
      const mine = await probe(page, kitPage(kit), ref.animated.length > 0)
      const noTransition = ref.transitions.length > 0 && !mine.transitions.length && !mine.animated.length
      const noAnimation = ref.animated.filter((p) => !mine.animated.includes(p))
      // a slide is a transition: an entrance animation of `transform` (the bars') does not stand in for it.
      // shortcut: any `all` on the kit's page counts, also on an element that does not move, so an unrelated one would hide a missing slide; the probe keeps no element to pair with shadcn's. Pair them by a selector per page when a slide is lost this way.
      const noSlide = ref.transitions.some((x) => x.startsWith('transform ')) && !mine.transitions.some((x) => /^(all|transform|translate) /.test(x))
      const need = noTransition || noSlide || noAnimation.length > 0
      if (need) needed.add(name)
      const gap = GAPS[name]
      // the same duration set on both sides, or a mismatch (printed, not failed: the transitions' properties differ by design)
      const dur = (m: Motion) => [...new Set(m.transitions.map((x) => x.split(' ').pop()))].join(',')
      const verdict = (need ? (gap ? `gap ${gap[0]}` : 'FAIL') : 'ok') + (ref.transitions.length && mine.transitions.length && dur(ref) !== dur(mine) ? ` (durations ${dur(ref)} vs ${dur(mine)})` : '')
      rows.push(`${name} | ${show(ref)} | ${show(mine)} | ${verdict}${unseen}`)
      if (need && !gap) bad.push(`${name}: ${[noTransition && 'shadcn has a transition and the kit page has no motion', noSlide && 'shadcn slides (a transform transition) and the kit page has none', noAnimation.length && `the kit page does not animate ${noAnimation.join(', ')}`].filter(Boolean).join('; ')}`)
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
