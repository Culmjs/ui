// Task 0.6, unknown 5: CSS bytes per page, by the method of card.spec.ts (compilePage css length on a
// blank site; the CSS is ASCII, so length = bytes). The numbers are diagnostics; the assertion is the
// default per-page ceiling of 16,000 B.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Look, Node } from '@culmjs/core'
import { buildSite, openProject } from '@culmjs/tools'
import ui, { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { ROWS } from '../src/blocks/chart.ts'
import { kitSite, removeSite } from './fixture.ts'

const LOOK: Look = {
  id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff',
  headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto',
}
const CEILING = 16_000

let registry = createRegistry()
registry.use(ui)
/** The pair test measures every style: the registry is the style's plug-in while it runs. */
const useStyle = (style: StyleName) => {
  registry = createRegistry()
  registry.use(makePlugin(style))
}

// An explicit post name must be unique in its form (the four role names may repeat, as they always could), so a control that needs a name of its own gets one, outside the four.
const posted = (n: Node, name: string): Node => {
  const f = n.kind === 'field' ? n : n.children!.find((k) => k.id.endsWith('input'))!
  f.props = { ...f.props, post: name }
  return n
}

const block = (id: string, look: string, root: string, settings: Record<string, string | boolean> = {}): Node => {
  const r = insertBlock(registry, id, look, root)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let node = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, node, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    node = s.root
  }
  return node
}

// a form holding one field of each look, and a number and a date input
const fieldsForm = (): Node => {
  const f = block('shadcn.form', 'signup', 'f1')
  f.children = [...['text', 'email', 'message'].map((l, i) => block('shadcn.field', l, `fl${i}`)), posted(block('shadcn.input', 'default', 'in3', { type: 'number' }), 'pin3'), posted(block('shadcn.input', 'default', 'in4', { type: 'date' }), 'pin4'), block('shadcn.textarea', 'default', 'ta1')]
  return f
}

// a select, a checkbox and a radio group, each under its own posted name
const choicesForm = (): Node => {
  const f = block('shadcn.form', 'signup', 'f1')
  f.children = [block('shadcn.native-select', 'default', 'ch0'), block('shadcn.checkbox', 'default', 'ch1', { posts: 'name' }), block('shadcn.radio-group', 'default', 'ch2', { posts: 'email' })]
  return f
}

const cssBytes = (...nodes: Node[]): number => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = nodes
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.css.length
}

test('css bytes per page: each block alone, a few mixed pages, and every button variant', (t) => {
  const empty = cssBytes()
  const pages: [string, Node[]][] = [
    ['shadcn.button (default, default)', [block('shadcn.button', 'default', 'b1')]],
    ['shadcn.card plain', [block('shadcn.card', 'plain', 'c1')]],
    ['shadcn.card with-footer', [block('shadcn.card', 'with-footer', 'c1')]],
    ['shadcn.card with-action', [block('shadcn.card', 'with-action', 'c1')]],
    ['shadcn.card with-card-action', [block('shadcn.card', 'with-card-action', 'c1')]],
    ...['default', 'ellipsis'].map((l, i): [string, Node[]] => [`shadcn.breadcrumb ${l}`, [block('shadcn.breadcrumb', l, `bc${i}`)]]),
    ...['default', 'numbers'].map((l, i): [string, Node[]] => [`shadcn.pagination ${l}`, [block('shadcn.pagination', l, `pgn${i}`)]]),
    ...['default', 'vertical', 'separated', 'vertical-separated', 'text', 'vertical-text'].map((l, i): [string, Node[]] => [`shadcn.button-group ${l}`, [block('shadcn.button-group', l, `bg${i}`)]]),
    ['shadcn.button-group, every look', ['default', 'vertical', 'separated', 'vertical-separated', 'text', 'vertical-text'].map((l, i) => block('shadcn.button-group', l, `bg${i}`))],
    ['shadcn.dialog', [block('shadcn.dialog', 'default', 'd1')]],
    ['shadcn.alert-dialog', [block('shadcn.alert-dialog', 'default', 'ad1')]],
    ['shadcn.badge, one per variant', ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'].map((v, i) => block('shadcn.badge', 'default', `bg${i}`, { variant: v }))],
    ['shadcn.badge link look, one per variant', ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'].map((v, i) => block('shadcn.badge', 'link', `bl${i}`, { variant: v }))],
    ['shadcn.alert, one per variant', ['default', 'destructive'].map((v, i) => block('shadcn.alert', 'default', `al${i}`, { variant: v }))],
    ['shadcn.alert with-icon, destructive', [block('shadcn.alert', 'with-icon', 'al1', { variant: 'destructive' })]],
    ['shadcn.kbd, both looks', [block('shadcn.kbd', 'key', 'kb1'), block('shadcn.kbd', 'group', 'kb2')]],
    ['shadcn.label, enabled and disabled', [block('shadcn.label', 'default', 'lb1'), block('shadcn.label', 'default', 'lb2', { disabled: true })]],
    ['shadcn.marker, every look', ['default', 'with-icon', 'separator', 'border', 'link'].map((l, i) => block('shadcn.marker', l, `mk${i}`))],
    ['shadcn.separator, both orientations', [block('shadcn.separator', 'default', 'sp1'), block('shadcn.separator', 'default', 'sp2', { orientation: 'vertical' })]],
    ['shadcn.skeleton, three looks', ['line', 'circle', 'card'].map((l, i) => block('shadcn.skeleton', l, `sk${i}`))],
    ['shadcn.spinner, both looks', ['default', 'muted'].map((l, i) => block('shadcn.spinner', l, `sn${i}`))],
    ['shadcn.aspect-ratio, both looks with a picture', ['16-9', '1-1'].map((l, i) => block('shadcn.aspect-ratio', l, `ar${i}`, { src: 'https://example.com/a.jpg' }))],
    ['shadcn.avatar, image and fallback with a badge, and the group', [block('shadcn.avatar', 'image', 'av1', { src: 'https://example.com/a.jpg', badge: 'show' }), block('shadcn.avatar', 'fallback', 'av2', { badge: 'show' }), block('shadcn.avatar-group', 'default', 'av3')]],
    ['shadcn.accordion faq', [block('shadcn.accordion', 'faq', 'ac1')]],
    ['shadcn.collapsible', [block('shadcn.collapsible', 'default', 'co1')]],
    ['shadcn.drawer', [block('shadcn.drawer', 'default', 'dr1')]],
    ['shadcn.menubar', [block('shadcn.menubar', 'default', 'mb1')]],
    ['shadcn.navigation-menu', [block('shadcn.navigation-menu', 'default', 'nm1')]],
    ['shadcn.empty, default and icon', [block('shadcn.empty', 'default', 'em1'), block('shadcn.empty', 'icon', 'em2')]],
    ['shadcn.item-group, both looks', [block('shadcn.item-group', 'default', 'itg1'), block('shadcn.item-group', 'separated', 'itg2')]],
    ['shadcn.item, default, icon and image', [block('shadcn.item', 'default', 'im1'), block('shadcn.item', 'icon', 'im2'), block('shadcn.item', 'image', 'im3', { src: 'https://example.com/a.jpg' })]],
    ['shadcn.table simple', [block('shadcn.table', 'simple', 'tb1')]],
    ['shadcn.table full', [block('shadcn.table', 'full', 'tb1')]],
    ...['h1', 'h2', 'h3', 'h4', 'p', 'blockquote', 'list', 'code', 'p-with-code', 'lead', 'large', 'small', 'muted', 'table'].map((l, i): [string, Node[]] => [`shadcn.typography ${l}`, [block('shadcn.typography', l, `ty${i}`)]]),
    ['shadcn.typography, every look', ['h1', 'h2', 'h3', 'h4', 'p', 'blockquote', 'list', 'code', 'p-with-code', 'lead', 'large', 'small', 'muted', 'table'].map((l, i) => block('shadcn.typography', l, `ty${i}`))],
    ...['default', 'link', 'group', 'confirm'].map((l, i): [string, Node[]] => [`shadcn.bubble ${l}`, [block('shadcn.bubble', l, `bu${i}`)]]),
    ['shadcn.bubble, every look and every variant', ['default', 'link', 'group', 'confirm'].flatMap((l, i) => ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive'].map((v, j) => block('shadcn.bubble', l, `bu${i}${j}`, { variant: v })))],
    ...['default', 'bubbles', 'header-footer', 'actions', 'group'].map((l, i): [string, Node[]] => [`shadcn.message ${l}`, [block('shadcn.message', l, `me${i}`)]]),
    ['shadcn.message, every look and every variant', ['default', 'bubbles', 'header-footer', 'actions', 'group'].flatMap((l, i) => ['default', 'muted', 'ghost', 'destructive'].map((v, j) => block('shadcn.message', l, `me${i}${j}`, { variant: v })))],
    ...['default', 'image'].map((l, i): [string, Node[]] => [`shadcn.attachment ${l}`, [block('shadcn.attachment', l, `at${i}`)]]),
    ...['group', 'gallery'].map((l, i): [string, Node[]] => [`shadcn.attachment-group ${l}`, [block('shadcn.attachment-group', l, `ag${i}`)]]),
    ...[['idle', 'uploading', 'processing'], ['error', 'done']].map((sts, n): [string, Node[]] => [`shadcn.attachment, ${sts.join(', ')} by size and orientation, with the trigger and the copy action`, sts.flatMap((st, i) => [['default', 'horizontal'], ['sm', 'horizontal'], ['xs', 'horizontal'], ['default', 'vertical']].map(([sz, o], j) => block('shadcn.attachment', 'image', `at${i}${j}`, { state: st, size: sz, orientation: o, trigger: 'show', copy: 'show' })))]),
    ['shadcn.progress default', [block('shadcn.progress', 'default', 'pg0')]],
    ['shadcn.progress, static and reading', [block('shadcn.progress', 'static', 'pg1'), block('shadcn.progress', 'reading', 'pg2')]],
    ['shadcn.form contact', [block('shadcn.form', 'contact', 'f1')]],
    ['shadcn.form with-error', [block('shadcn.form', 'with-error', 'f1')]],
    ['shadcn.form signup', [block('shadcn.form', 'signup', 'f1')]],
    ['shadcn.field x3, shadcn.input x2 and shadcn.textarea (in a form)', [fieldsForm()]],
    ['shadcn.native-select, shadcn.checkbox, shadcn.radio-group (in a form)', [choicesForm()]],
    ['button + card with-footer + dialog + form', [block('shadcn.button', 'default', 'b1'), block('shadcn.card', 'with-footer', 'c1'), block('shadcn.dialog', 'default', 'd1'), block('shadcn.form', 'contact', 'f1')]],
    ['5 identical buttons (default, default)', [0, 1, 2, 3, 4].map((i) => block('shadcn.button', 'default', `b${i}`))],
    ['5 buttons, one per variant (default size)', ['default', 'secondary', 'outline', 'ghost', 'destructive'].map((v, i) => block('shadcn.button', 'default', `b${i}`, { variant: v }))],
    ['15 buttons, 5 variants x 3 sizes', ['default', 'secondary', 'outline', 'ghost', 'destructive'].flatMap((v, i) =>
      ['sm', 'default', 'lg'].map((s, j) => block('shadcn.button', 'default', `b${i}${j}`, { variant: v, size: s })))],
  ]
  t.diagnostic(`empty page ${empty} B`)
  for (const [label, nodes] of pages) {
    const bytes = cssBytes(...nodes)
    t.diagnostic(`${label}: ${bytes} B (+${bytes - empty} over empty; ${(100 * bytes / CEILING).toFixed(1)}% of ${CEILING})`)
    assert.ok(bytes < CEILING, `${label} is ${bytes} B`)
  }
})

// A card, the dialog, the contact form and 15 buttons on one compiled page: 21,553 B after the button's transition-all (+2,441: `transition-property`, duration and timing on every distinct button rule), 19,112 B after Task 10's fix round 1 (+944: the dialog's footer Close button, hidden at first, and its phone order), 16,006 B once the input-style fields were in the form, 16,549 B with the fields of the contact form on the full control style (Task 7a), 16,538 B once the controls take a minimum height and a clear fill (Fix round 1), 18,168 B with Task 10's dialog (+1,621: a fixed overlay node, three buttons as the exact shadcn buttons, and the close X). Over the ceiling, so core refuses to build it; pinned so growth shows.
// 22,248 after the dialog's fade (+348 over 21,900: the layer's opacity, the opening transition and the open layer, on the one dialog).
// 22,744 after the text controls' transition (+496 over 22,248: the contact form's three fields, +248, and the dialog's two demo fields, +248).
// 23,127 B on core beta10 952ca886 (+383 over 22,744: a dialog layer's ::backdrop now follows the layer's opacity transition, five rules).
// 22,988 B after task M3 (-139: the dialog is the panel itself, so the transparent full-screen layer and the overlay node are gone, and the panel's own rule takes the backdrop, the zoom and the 13 px size).
// 19,829 B on core beta10 25052801 (-3,159: rules of one body share a selector list).
// 18,701 B with the palette's opacity entries as alpha refs (-135 over 18,836); 18,836 B with the dialog's fields and third footer button optional parts (-993 over 19,829 on core 25052801 and the b10 release: the dialog's hidden demo parts are no longer in the page).
const FOUR_AND_BUTTONS = 19276
test('css bytes per page: a card, the dialog, the contact form and 15 buttons is over the ceiling, pinned at its measured size', () => {
  const bytes = cssBytes(block('shadcn.card', 'with-footer', 'c1'), block('shadcn.dialog', 'default', 'd1'), block('shadcn.form', 'contact', 'f1'), ...['default', 'secondary', 'outline', 'ghost', 'destructive'].flatMap((v, i) =>
    ['sm', 'default', 'lg'].map((sz, j) => block('shadcn.button', 'default', `b${i}${j}`, { variant: v, size: sz }))))
  assert.equal(bytes, FOUR_AND_BUTTONS)
  assert.ok(bytes > CEILING)
})
test.todo('gap page-css-ceiling: a card, the dialog, the contact form and 15 buttons on one page is 19276 B, 3276 over core\'s 16,000 B per-page css ceiling')

// Posted names that no other control in the table shares (a tick box and an explicit post name may not share one), so any pair of controls validates.
const CONTROLS: Record<string, () => Node> = {
  'shadcn.field': () => block('shadcn.field', 'message', 'fl'),
  'shadcn.textarea': () => block('shadcn.textarea', 'default', 'ta1'),
  'shadcn.input-group': () => posted(block('shadcn.input-group', 'start', 'ig1'), 'pig1'),
  'shadcn.input': () => posted(block('shadcn.input', 'default', 'in1'), 'pin1'),
  'shadcn.native-select': () => block('shadcn.native-select', 'default', 'sl'),
  'shadcn.checkbox': () => posted(block('shadcn.checkbox', 'default', 'cb'), 'pcb'),
  'shadcn.radio-group': () => posted(block('shadcn.radio-group', 'default', 'rg'), 'prg'),
  'shadcn.slider': () => posted(block('shadcn.slider', 'default', 'sl2'), 'psl'),
  'shadcn.switch': () => block('shadcn.switch', 'default', 'sw'), // its name is chosen in pageOf: the four names are each some other control's
}
const PLAIN: Record<string, () => Node> = {
  'shadcn.button': () => block('shadcn.button', 'default', 'b1'),
  'shadcn.card': () => block('shadcn.card', 'with-footer', 'c1'),
  'shadcn.dialog': () => block('shadcn.dialog', 'default', 'd1'),
  'shadcn.alert-dialog': () => block('shadcn.alert-dialog', 'default', 'ad1'),
  'shadcn.badge': () => block('shadcn.badge', 'default', 'bg1'),
  'shadcn.alert': () => block('shadcn.alert', 'default', 'al1'),
  'shadcn.button-group': () => block('shadcn.button-group', 'default', 'bgr1'),
  'shadcn.breadcrumb': () => block('shadcn.breadcrumb', 'ellipsis', 'bc1'),
  'shadcn.pagination': () => block('shadcn.pagination', 'default', 'pgn1'),
  'shadcn.accordion': () => block('shadcn.accordion', 'faq', 'ac1'),
  'shadcn.collapsible': () => block('shadcn.collapsible', 'default', 'co1'),
  'shadcn.drawer': () => block('shadcn.drawer', 'default', 'dr1'),
  'shadcn.menubar': () => block('shadcn.menubar', 'default', 'mb1'),
  'shadcn.navigation-menu': () => block('shadcn.navigation-menu', 'default', 'nm1'),
  'shadcn.table': () => block('shadcn.table', 'simple', 'tb1'),
  'shadcn.item': () => block('shadcn.item', 'icon', 'im1'),
  'shadcn.item-group': () => block('shadcn.item-group', 'separated', 'itg1'),
  'shadcn.empty': () => block('shadcn.empty', 'icon', 'em1'),
  'shadcn.avatar': () => block('shadcn.avatar', 'fallback', 'av1', { badge: 'show' }),
  'shadcn.avatar-group': () => block('shadcn.avatar-group', 'default', 'av2'),
  'shadcn.aspect-ratio': () => block('shadcn.aspect-ratio', '16-9', 'ar1', { src: 'https://example.com/a.jpg' }),
  'shadcn.progress': () => block('shadcn.progress', 'static', 'pg1'),
  'shadcn.typography': () => block('shadcn.typography', 'table', 'ty1'),
  'shadcn.bubble': () => block('shadcn.bubble', 'link', 'bu1', { variant: 'tinted' }),
  'shadcn.kbd': () => block('shadcn.kbd', 'group', 'kb1'),
  'shadcn.message': () => block('shadcn.message', 'actions', 'me1'),
  'shadcn.attachment': () => block('shadcn.attachment', 'image', 'at1', { state: 'error', trigger: 'show', copy: 'show' }),
  'shadcn.attachment-group': () => block('shadcn.attachment-group', 'group', 'ag1'),
  'shadcn.label': () => block('shadcn.label', 'default', 'lb1'),
  'shadcn.marker': () => block('shadcn.marker', 'separator', 'mk1'),
  'shadcn.separator': () => block('shadcn.separator', 'default', 'sp1'),
  'shadcn.skeleton': () => block('shadcn.skeleton', 'card', 'sk1'),
  'shadcn.spinner': () => block('shadcn.spinner', 'default', 'sn1'),
  'shadcn.field-layout': () => block('shadcn.field-layout', 'responsive', 'fl1'),
  'shadcn.field-text': () => block('shadcn.field-text', 'error', 'ft1'),
  'shadcn.field-separator': () => block('shadcn.field-separator', 'with-content', 'fs1'),
  'shadcn.popover': () => block('shadcn.popover', 'default', 'po1'),
  'shadcn.hover-card': () => block('shadcn.hover-card', 'default', 'hc1'),
  'shadcn.tooltip': () => block('shadcn.tooltip', 'default', 'tt1'),
  'shadcn.dropdown-menu': () => block('shadcn.dropdown-menu', 'default', 'dm1'),
  'shadcn.trace': () => block('shadcn.trace', 'collapsible', 'tr1'),
  'shadcn.code-block': () => block('shadcn.code-block', 'header', 'cb1'),
  'shadcn.questionnaire': () => block('shadcn.questionnaire', 'steps', 'qn1'),
  'shadcn.carousel': () => block('shadcn.carousel', 'default', 'cr1'),
  'shadcn.toast': () => block('shadcn.toast', 'default', 'ts1'),
  'shadcn.sonner': () => block('shadcn.sonner', 'default', 'sr1'),
  'shadcn.tabs': () => block('shadcn.tabs', 'default', 'tbs1'),
  'shadcn.toggle': () => block('shadcn.toggle', 'default', 'tg1'),
  'shadcn.toggle-group': () => block('shadcn.toggle-group', 'multiple', 'tgg1'),
}
// The charts (round 3, sizes of round 3b): one block per demo (ROWS). Each is pinned alone below (CHART_BYTES, css bytes of its page). The pair test (IDS, 2,145 pairs, pinned OVER_PAIRS and HEAVIEST_PAIR) stays as it was: charts are not in it (19 charts in it would be 8,000 pairs, 29 s instead of 7.5 s). Only the HEAVIEST chart of each type is paired (below, `CHART_FITS`): it bounds the other charts of its type, and the test says which blocks fit beside it. A chart's page alone is 4.9 to 8.7 KB of css (round 3: 5.6 to 12.5); the tests at the end of the file price whole pages of charts (three fit, six do not).
for (const [i, r] of ROWS.entries()) PLAIN[`shadcn.${r.name}`] = () => block(`shadcn.${r.name}`, 'default', `ch${i}`)
const CHART_BYTES: Record<string, number> = {
  'shadcn.chart-area-default': 8678,
  'shadcn.chart-bar-multiple': 8146,
  'shadcn.chart-line-dots': 8950,
  'shadcn.chart-pie-donut-text': 7019,
  'shadcn.chart-radar-default': 4905,
  'shadcn.chart-radial-simple': 7214,
  'shadcn.chart-tooltip-default': 7646,
  'shadcn.chart-bar-default': 7888,
  'shadcn.chart-line-default': 8750,
  'shadcn.chart-pie-donut': 7091,
  'shadcn.chart-pie-simple': 7091,
  'shadcn.chart-pie-separator-none': 7091,
  'shadcn.chart-bar-label': 8330,
  'shadcn.chart-line-label': 9228,
  'shadcn.chart-tooltip-indicator-line': 7621,
  'shadcn.chart-tooltip-indicator-none': 7419,
  'shadcn.chart-tooltip-label-none': 7315,
  'shadcn.chart-tooltip-label-custom': 7621,
  'shadcn.chart-tooltip-label-formatter': 7646,
  'shadcn.chart-pie-legend': 7715,
  'shadcn.chart-pie-label': 7091,
  'shadcn.chart-pie-label-custom': 7091,
  'shadcn.chart-pie-label-list': 7187,
  'shadcn.chart-bar-stacked': 8489,
  'shadcn.chart-line-label-custom': 9245,
  'shadcn.chart-area-linear': 8684,
  'shadcn.chart-area-step': 8684,
  'shadcn.chart-line-linear': 8750,
  'shadcn.chart-line-step': 8750,
  'shadcn.chart-line-multiple': 8928,
  'shadcn.chart-area-stacked': 8937,
  'shadcn.chart-area-stacked-expand': 8769,
  'shadcn.chart-area-gradient': 8937,
  'shadcn.chart-area-legend': 9370,
  'shadcn.chart-bar-active': 8466,
  'shadcn.chart-bar-negative': 8127,
  'shadcn.chart-line-dots-colors': 9286,
  'shadcn.chart-bar-horizontal': 5643,
  'shadcn.chart-bar-mixed': 5759,
  'shadcn.chart-bar-label-custom': 6726,
  'shadcn.chart-area-axes': 8922,
  'shadcn.chart-bar-interactive': 13240,
  'shadcn.chart-line-interactive': 13213,
  'shadcn.chart-area-icons': 9056,
  'shadcn.chart-line-dots-custom': 8897,
  'shadcn.chart-pie-donut-active': 7091,
  'shadcn.chart-pie-stacked': 8616,
  'shadcn.chart-tooltip-icons': 7371,
  'shadcn.chart-tooltip-formatter': 7693,
  'shadcn.chart-tooltip-advanced': 8132,
  'shadcn.chart-radar-grid-none': 4905,
  'shadcn.chart-radar-grid-circle': 4905,
  'shadcn.chart-radar-grid-circle-fill': 4905,
  'shadcn.chart-radar-grid-circle-no-lines': 4905,
  'shadcn.chart-radar-grid-custom': 4905,
  'shadcn.chart-radar-grid-fill': 4905,
  'shadcn.chart-radar-dots': 4884,
  'shadcn.chart-radar-lines-only': 4934,
  'shadcn.chart-radar-multiple': 4934,
  'shadcn.chart-radar-legend': 5508,
  'shadcn.chart-radar-icons': 5362,
  'shadcn.chart-radar-label-custom': 7655,
  'shadcn.chart-radar-radius': 4934,
  'shadcn.chart-radial-grid': 7133,
  'shadcn.chart-radial-label': 7572,
  'shadcn.chart-radial-text': 5913,
  'shadcn.chart-radial-shape': 5671,
  'shadcn.chart-radial-stacked': 5853,
}
const HEAVIEST = Object.values(
  ROWS.reduce<Record<string, [string, number]>>((acc, r) => { const b = CHART_BYTES[`shadcn.${r.name}`] ?? 0; if (!acc[r.type] || b > acc[r.type][1]) acc[r.type] = [`shadcn.${r.name}`, b]; return acc }, {}),
).map(([id]) => id)
const IDS = ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', ...Object.keys(CONTROLS), 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.questionnaire', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu']

// The page for a set of blocks: a control sits in a form (core refuses it elsewhere), so the form's own children give way to the controls.
const pageOf = (ids: string[]): Node[] => {
  const controls = ids.filter((i) => i in CONTROLS).map((i) => CONTROLS[i]())
  const sw = controls.find((n) => n.id === 'sw')
  if (sw) sw.props = { ...sw.props, name: ['name', 'email', 'subject', 'message'].find((m) => !controls.some((n) => n !== sw && n.props?.name === m)) ?? 'name' }
  const nodes = ids.filter((i) => i in PLAIN).map((i) => PLAIN[i]())
  if (!controls.length && !ids.includes('shadcn.form')) return nodes
  const f = block('shadcn.form', 'signup', 'f1')
  if (controls.length) f.children = controls
  return [...nodes, f]
}

test('css bytes per page: every pair of blocks, in each of the three styles, stays under the ceiling but the pinned ones', (t) => {
  const over = {} as Record<StyleName, Record<string, number>>
  const worst = {} as Record<StyleName, [string, number]>
  try {
    for (const style of STYLES) {
      useStyle(style)
      const empty = cssBytes()
      over[style] = {}
      worst[style] = ['', 0]
      for (let i = 0; i < IDS.length; i++)
        for (let j = i + 1; j < IDS.length; j++) {
          const label = `${IDS[i]} + ${IDS[j]}`
          const bytes = cssBytes(...pageOf([IDS[i], IDS[j]]))
          if (bytes >= CEILING) over[style][label] = bytes
          else if (bytes > worst[style][1]) worst[style] = [label, bytes]
        }
      t.diagnostic(`${style}: ${IDS.length * (IDS.length - 1) / 2} pairs; the heaviest under the ceiling is ${worst[style][0]} at ${worst[style][1]} B (+${worst[style][1] - empty} over empty; ${(100 * worst[style][1] / CEILING).toFixed(1)}% of ${CEILING}); over it: ${JSON.stringify(over[style])}`)
    }
  } finally {
    useStyle('new-york')
  }
  assert.deepEqual(over, OVER_PAIRS)
  assert.deepEqual(worst, HEAVIEST_PAIR)
})

// every pair of blocks that core refuses, per style (the pair test measures the three styles): a todo each

test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.questionnaire on one page is 16868 B, 868 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.questionnaire on one page is 16567 B, 567 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.questionnaire on one page is 16001 B, 1 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.questionnaire on one page is 17119 B, 1119 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.questionnaire on one page is 17391 B, 1391 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.questionnaire on one page is 18464 B, 2464 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.drawer on one page is 16140 B, 140 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.questionnaire on one page is 19570 B, 3570 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.questionnaire on one page is 19141 B, 3141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.questionnaire on one page is 16302 B, 302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.questionnaire on one page is 18347 B, 2347 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.questionnaire on one page is 16146 B, 146 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.questionnaire on one page is 17714 B, 1714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.questionnaire on one page is 17043 B, 1043 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.questionnaire on one page is 16520 B, 520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.questionnaire on one page is 17601 B, 1601 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.questionnaire on one page is 16161 B, 161 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.questionnaire on one page is 17048 B, 1048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.dropdown-menu on one page is 19047 B, 3047 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.questionnaire on one page is 17497 B, 1497 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.questionnaire on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.questionnaire on one page is 18798 B, 2798 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.dropdown-menu on one page is 16313 B, 313 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.questionnaire on one page is 17271 B, 1271 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.questionnaire on one page is 18292 B, 2292 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.drawer on one page is 16142 B, 142 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.questionnaire on one page is 19559 B, 3559 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.questionnaire on one page is 19468 B, 3468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.dropdown-menu on one page is 16637 B, 637 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.questionnaire on one page is 16010 B, 10 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.questionnaire on one page is 16659 B, 659 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.questionnaire on one page is 18804 B, 2804 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.dropdown-menu on one page is 16027 B, 27 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.questionnaire on one page is 16303 B, 303 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.questionnaire on one page is 17565 B, 1565 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.questionnaire on one page is 17262 B, 1262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.questionnaire on one page is 16474 B, 474 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.questionnaire on one page is 17616 B, 1616 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.questionnaire on one page is 16747 B, 747 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.hover-card on one page is 16003 B, 3 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.dropdown-menu on one page is 19466 B, 3466 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.questionnaire on one page is 17948 B, 1948 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.questionnaire on one page is 17318 B, 1318 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.questionnaire on one page is 16036 B, 36 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.menubar on one page is 16055 B, 55 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.questionnaire on one page is 18838 B, 2838 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.dropdown-menu on one page is 16479 B, 479 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.questionnaire on one page is 17303 B, 1303 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.questionnaire on one page is 16039 B, 39 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.questionnaire on one page is 18648 B, 2648 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.drawer on one page is 16696 B, 696 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.questionnaire on one page is 20048 B, 4048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.questionnaire on one page is 19774 B, 3774 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.dropdown-menu on one page is 17082 B, 1082 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.questionnaire on one page is 16051 B, 51 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.questionnaire on one page is 16779 B, 779 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.questionnaire on one page is 18846 B, 2846 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.dropdown-menu on one page is 16195 B, 195 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.questionnaire on one page is 18020 B, 2020 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.questionnaire on one page is 17305 B, 1305 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.questionnaire on one page is 16516 B, 516 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.questionnaire on one page is 17218 B, 1218 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.questionnaire on one page is 16095 B, 95 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.questionnaire on one page is 17191 B, 1191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.popover on one page is 16020 B, 20 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.hover-card on one page is 16358 B, 358 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.dropdown-menu on one page is 19852 B, 3852 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is core rule dedupe (core beta.10 Task 1.33) and a lighter questionnaire')

// Task 12 pins, re-measured on beta.9: the three over-ceiling pages above did not move since Task 10's fix round 1 (19,112, 43,327 and 21,115 B). The empty page, the heaviest pair and each block alone are pinned here for the first time. The README quotes only the pins of this file.
const EMPTY_PAGE = 2_430
// Two pairs are over the ceiling since the dialog's fade and its demo fields' transition (task M2): core refuses a page that holds them together. Pinned as the over-ceiling pages are, with a todo each; the heaviest pair under it is below.
const OVER_PAIRS: Record<StyleName, Record<string, number>> = {
  'new-york': { 'shadcn.dialog + shadcn.questionnaire': 16868, 'shadcn.alert-dialog + shadcn.questionnaire': 16567, 'shadcn.button-group + shadcn.questionnaire': 16001, 'shadcn.pagination + shadcn.questionnaire': 17119, 'shadcn.accordion + shadcn.questionnaire': 17391, 'shadcn.navigation-menu + shadcn.questionnaire': 18464, 'shadcn.menubar + shadcn.drawer': 16140, 'shadcn.menubar + shadcn.questionnaire': 19570, 'shadcn.drawer + shadcn.questionnaire': 19141, 'shadcn.attachment + shadcn.questionnaire': 16302, 'shadcn.attachment-group + shadcn.questionnaire': 18347, 'shadcn.checkbox + shadcn.questionnaire': 16146, 'shadcn.carousel + shadcn.questionnaire': 17714, 'shadcn.toast + shadcn.questionnaire': 17043, 'shadcn.sonner + shadcn.questionnaire': 16520, 'shadcn.tabs + shadcn.questionnaire': 17601, 'shadcn.toggle-group + shadcn.questionnaire': 16161, 'shadcn.code-block + shadcn.questionnaire': 17048, 'shadcn.questionnaire + shadcn.dropdown-menu': 19047 },
  'nova': { 'shadcn.dialog + shadcn.questionnaire': 17497, 'shadcn.alert-dialog + shadcn.questionnaire': 17030, 'shadcn.pagination + shadcn.questionnaire': 18798, 'shadcn.pagination + shadcn.dropdown-menu': 16313, 'shadcn.accordion + shadcn.questionnaire': 17271, 'shadcn.navigation-menu + shadcn.questionnaire': 18292, 'shadcn.menubar + shadcn.drawer': 16142, 'shadcn.menubar + shadcn.questionnaire': 19559, 'shadcn.drawer + shadcn.questionnaire': 19468, 'shadcn.drawer + shadcn.dropdown-menu': 16637, 'shadcn.message + shadcn.questionnaire': 16010, 'shadcn.attachment + shadcn.questionnaire': 16659, 'shadcn.attachment-group + shadcn.questionnaire': 18804, 'shadcn.attachment-group + shadcn.dropdown-menu': 16027, 'shadcn.checkbox + shadcn.questionnaire': 16303, 'shadcn.carousel + shadcn.questionnaire': 17565, 'shadcn.toast + shadcn.questionnaire': 17262, 'shadcn.sonner + shadcn.questionnaire': 16474, 'shadcn.tabs + shadcn.questionnaire': 17616, 'shadcn.code-block + shadcn.questionnaire': 16747, 'shadcn.questionnaire + shadcn.hover-card': 16003, 'shadcn.questionnaire + shadcn.dropdown-menu': 19466 },
  'rhea': { 'shadcn.dialog + shadcn.questionnaire': 17948, 'shadcn.alert-dialog + shadcn.questionnaire': 17318, 'shadcn.button-group + shadcn.questionnaire': 16036, 'shadcn.pagination + shadcn.menubar': 16055, 'shadcn.pagination + shadcn.questionnaire': 18838, 'shadcn.pagination + shadcn.dropdown-menu': 16479, 'shadcn.accordion + shadcn.questionnaire': 17303, 'shadcn.collapsible + shadcn.questionnaire': 16039, 'shadcn.navigation-menu + shadcn.questionnaire': 18648, 'shadcn.menubar + shadcn.drawer': 16696, 'shadcn.menubar + shadcn.questionnaire': 20048, 'shadcn.drawer + shadcn.questionnaire': 19774, 'shadcn.drawer + shadcn.dropdown-menu': 17082, 'shadcn.message + shadcn.questionnaire': 16051, 'shadcn.attachment + shadcn.questionnaire': 16779, 'shadcn.attachment-group + shadcn.questionnaire': 18846, 'shadcn.attachment-group + shadcn.dropdown-menu': 16195, 'shadcn.carousel + shadcn.questionnaire': 18020, 'shadcn.toast + shadcn.questionnaire': 17305, 'shadcn.sonner + shadcn.questionnaire': 16516, 'shadcn.tabs + shadcn.questionnaire': 17218, 'shadcn.toggle-group + shadcn.questionnaire': 16095, 'shadcn.code-block + shadcn.questionnaire': 17191, 'shadcn.questionnaire + shadcn.popover': 16020, 'shadcn.questionnaire + shadcn.hover-card': 16358, 'shadcn.questionnaire + shadcn.dropdown-menu': 19852 },
}
const HEAVIEST_PAIR: Record<StyleName, [string, number]> = {
  'new-york': ['shadcn.questionnaire + shadcn.hover-card', 15945],
  'nova': ['shadcn.collapsible + shadcn.questionnaire', 15997],
  'rhea': ['shadcn.checkbox + shadcn.questionnaire', 15892],
}
// each block's page from `pageOf([id])`: its plain look, or the look `PLAIN` and `CONTROLS` name (a control in the form `pageOf` builds), css bytes
// task M3: the dialog 12,000 to 11,871 and the alert dialog 9,278 to 9,149 (-129 each: the dialog is the panel itself, no full-screen layer and no overlay node)
const BLOCK_BYTES: Record<string, number> = {
  'shadcn.questionnaire': 13389,
  'shadcn.trace': 5293,
  'shadcn.code-block': 7063,
  'shadcn.button': 3576,
  'shadcn.card': 3461,
  'shadcn.dialog': 8839,
  'shadcn.drawer': 10235,
  'shadcn.menubar': 9311,
  'shadcn.navigation-menu': 8389,
  'shadcn.alert-dialog': 8518,
  'shadcn.badge': 3437,
  'shadcn.alert': 3379,
  'shadcn.button-group': 6449,
  'shadcn.breadcrumb': 4227,
  'shadcn.pagination': 7751,
  'shadcn.accordion': 6862,
  'shadcn.collapsible': 5027,
  'shadcn.table': 3987,
  'shadcn.aspect-ratio': 3039,
  'shadcn.avatar': 3679,
  'shadcn.avatar-group': 3687,
  'shadcn.empty': 4932,
  'shadcn.item': 5618,
  'shadcn.item-group': 5173,
  'shadcn.progress': 3440,
  'shadcn.typography': 3229,
  'shadcn.bubble': 4917,
  'shadcn.kbd': 3213,
  'shadcn.label': 2491,
  'shadcn.marker': 3310,
  'shadcn.message': 5428, // was 6,390: the thumbs are core icons, not shapes
  'shadcn.attachment': 6316, // was 6,405: the card rings by focusWithin, the trigger redraws nothing
  'shadcn.attachment-group': 8415, // was 7,917: scrollbar, scrollPadding, overscroll and edgeFade (core 1.17)
  'shadcn.separator': 2679,
  'shadcn.skeleton': 2873,
  'shadcn.spinner': 2696,
  'shadcn.field-layout': 4104,
  'shadcn.field-text': 2708,
  'shadcn.field-separator': 3152,
  'shadcn.form': 5860,
  'shadcn.field': 4747,
  'shadcn.textarea': 4714,
  'shadcn.input-group': 4442,
  'shadcn.input': 4712,
  'shadcn.native-select': 4721,
  'shadcn.checkbox': 5943,
  'shadcn.radio-group': 5343,
  'shadcn.switch': 5295,
  'shadcn.slider': 4358,
  'shadcn.carousel': 8360,
  'shadcn.toast': 7828,
  'shadcn.sonner': 7095,
  'shadcn.popover': 6825,
  'shadcn.hover-card': 5562,
  'shadcn.tooltip': 6294,
  'shadcn.dropdown-menu': 10218,
  'shadcn.tabs': 7576,
  'shadcn.toggle': 4699,
  'shadcn.toggle-group': 6028,
}
test('css bytes per page: the empty page and each block alone are pinned', () => {
  assert.equal(cssBytes(), EMPTY_PAGE)
  assert.deepEqual(Object.fromEntries(IDS.map((id) => [id, cssBytes(...pageOf([id]))])), BLOCK_BYTES)
  assert.ok(Math.max(...Object.values(BLOCK_BYTES)) < CEILING)
})

// The screens (login-01 to signup-05) are whole pages: each is measured alone in each style, not paired with the other blocks (a pair with a screen is not a page anyone builds), and so is not in IDS.
// The method is cssBytes' (the plain look, the style's own plug-in): New York, Nova, Rhea.
const SCREEN_BYTES: Record<string, [number, number, number]> = {
  'shadcn.login-01': [9449, 9451, 9442],
  'shadcn.login-02': [10983, 10910, 10488],
  'shadcn.login-03': [10826, 10724, 10685],
  'shadcn.login-04': [11199, 11074, 11067],
  'shadcn.login-05': [9758, 9766, 9312],
  'shadcn.signup-01': [9097, 9099, 9090],
  'shadcn.signup-02': [10631, 10577, 10105],
  'shadcn.signup-03': [8832, 8874, 8978],
  'shadcn.signup-04': [11221, 11112, 11074],
  'shadcn.signup-05': [9758, 9766, 9312],
}
test('css bytes per page: each screen alone, in each style, is pinned and under the ceiling', () => {
  const by = (style: 'new-york' | 'nova' | 'rhea', id: string): number => {
    const reg = createRegistry()
    reg.use(makePlugin(style))
    const r = insertBlock(reg, id, 'default', 'sc1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    const page = compilePage(site, 'home', { registry: reg })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    return page.css.length
  }
  assert.deepEqual(Object.fromEntries(Object.keys(SCREEN_BYTES).map((id) => [id, (['new-york', 'nova', 'rhea'] as const).map((st) => by(st, id))])), SCREEN_BYTES)
  assert.ok(Math.max(...Object.values(SCREEN_BYTES).flat()) < CEILING)
})

// One page holding every block is over the ceiling again once the three Field blocks are in (43,327 B after Task 10's fix round 1 (+2,816: the dialog's footer Close button, +944 on the page; the alert dialog's media and size, +650; the dialog and the alert dialog are on it once each, the rest is the shared header and button rules the new nodes add); 40,511 B once the dialog's content is fixed and moved (+9); 40,502 B after Task 10's alert dialog (+199: the dialog's styles, one outline and one default button, repeat byte for byte and are not written twice); 40,303 B after Task 10's dialog (+2,446: the dialog's trigger, Cancel and Save changes are the exact shadcn buttons, with the overlay node and the close X); 37,857 B after Task 10's collapsible (+359: the heading, the content column and two bordered items); 37,498 B after Task 10's accordion rebuild (+475: the palette colours, the 16 px padding, the float and the border of each item); 37,023 B after the pagination's fix round 1 (+1,327: Previous and Next are two buttons each, with a chevron shape; the page's pagination is +3,646 in all); 35,696 B after the pagination (+2,319: its default look, Previous, three numbers, an ellipsis and Next); 33,377 B after the breadcrumb (+969: its ellipsis look, a nav of items, links, chevrons and a dots shape); 32,408 B after the button group's rebuild (+1,185: outline buttons with their border, shadow and dark fill, six looks' worth of corners: its default look is three of them, and the page has the default look only); 31,223 B after the attachment and its group block (+5,417: the attachment's error image look with the trigger and the copy action, and the group look); 25,806 B after the message (+1,603: its actions look); 24,203 B after the bubble (+1,500: its link look, tinted); 22,703 B after the typography (+533: its table look); 22,170 B after Round 0 (+195: the item's hidden header and footer, +191 per item, and the item group, +2,467 for its separated look); 21,975 B after the item (+1,233: its icon look, the action button and the hidden link); 20,742 B after the empty state (+1,039: its icon look and the action button); 19,703 B after the table rebuild (+493: a four-column table with the line, the hover and the 40 px head); 19,210 B after the avatar (+1,315: its fallback with a badge and the group); 17,895 B after the aspect ratio (+412: its 16-9 look with a picture); 17,483 B after the progress rebuild (task 8a: the identity move, the palette colours); 17,289 B after the Field parts; 15,955 B with the checkbox, radio group and switch alone; 16,051 B after the checkbox, 16,061 B after Fix round 2, 16,057 after round 1, 16,310 B before it). The horizontal and responsive Field carry a shadcn.button (about 1,100 B of it): core refuses to build it. Pinned so growth shows.
// 46,016 B after the button's transition-all (+2,689 over 43,327; every button class repeats the transition declaration).
// 48,139 B after the accordion's chevron marker and 200 ms markerMs (+864 over 47,275; the accordion alone is +452, 4,547 B against 4,095, and the two-card page 23,263 B against 22,811).
// 49,384 B after Task 8 of plan 3's dialog body (+218 over 49,166: the hidden form of two fields and the content's slot align, which a centreMaxWidth site needs to keep the 16 px inset; the dialog alone is +1,632, 11,021 B against 9,389, the alert dialog +17, 8,547 B, and the two-card page 23,415 B against 23,263).
// 49,166 B after the collapsible's rebuild as shadcn's demo (+1,027 over 48,139; the collapsible alone is +1,557, 5,009 B against 3,452: the ghost icon button with its transition, the header row, the chevrons shape, the state layer and the fade's keyframes).
// 49,647 B after Task 9 of plan 3's avatar (+263 over 49,384: the wrapper, the circle, and the image look's plate with its initials; the avatar alone is +88, 3,717 B against 3,629).
// 50,229 B after Task 10's message icons (+845 over 49,384: the actions look's two lucide shapes beside Copy's icon; the message alone is +904, 6,390 B against 5,486).
// 50,492 B with both merged (avatar +263 and message +845 over 49,384).
// The every-block page holds the static progress, which did not change when the default grew on load (the pin below holds the default look).
// 51,124 B after the accordion's opening transition (+632 over 50,492; the accordion alone is +626, 5,173 B against 4,547: the item's ::details-content slide rules, once for each of its two item classes).
// 51,472 B after the dialog's fade (+348 over 51,124: the layer's rules are the same for the dialog and the alert dialog, so they are on the page once).
// 52,781 after the text controls' transition and the table rows' (+1,309 over 51,472: the control rules, the dialog's two fields, the form's, the table's).
// 53,157 B on core beta10 b4df5d50, in 952ca886 (+376 over 52,781: the accordion's two item classes each gain 188 B, the details rules now name interpolate-size in the @supports, carry the delay on content-visibility and an open rule with `overflow:visible` and the `overflow 0s allow-discrete` transition; the accordion alone is 5,549 B against 5,173; no other block moved).
// 53,540 B on core beta10 952ca886 (+383 over 53,157: the ::backdrop rules of the dialog layer, once for the dialog and the alert dialog).
// 53,402 B after task M3 (-138: the dialog and the alert dialog are the panel itself, no full-screen layer and no overlay node).
// 54,097 B after task M4 (+695 over 53,402). M4a +317: the spinner's and the skeleton's loops are css now, a keyframe rule and an animation rule each (the spinner +142 and the skeleton +162 alone); the page loses the motion script, which was never counted here. M4b +378: the accordion's summary rules and its chevron (the accordion alone is 6,130 B against 5,549).
// 59,040 B after the drawn tick controls (W2 t1: +4,968 over 54,097: the checkbox, radio group and switch draw their own control; alone they are +2,641, +1,954 and +1,968)
// 58,885 B with both merged (t1 +4,968 and e3 -180 over 54,097)
// 52,496 B on core beta10 25052801 (-6,389: shared selector lists).
const ALL_BLOCKS_PAGE = 52750
test('css bytes per page: one page holding every block is over the ceiling, pinned at its measured size', (t) => {
  // three forms: a form has only four posted names, and a tick box or radio group needs one no other control uses
  const f1 = block('shadcn.form', 'contact', 'f1')
  f1.children!.splice(3, 0, block('shadcn.checkbox', 'default', 'cb'))
  const f3 = block('shadcn.form', 'signup', 'f3')
  f3.children = [block('shadcn.switch', 'default', 'sw')]
  const f2 = block('shadcn.form', 'signup', 'f2')
  f2.children!.splice(0, 0, block('shadcn.field', 'message', 'fl'), posted(block('shadcn.input', 'default', 'in1'), 'pin1'), block('shadcn.textarea', 'default', 'ta1'), posted(block('shadcn.input-group', 'end', 'itg2'), 'pitg2'), block('shadcn.native-select', 'default', 'sl'), posted(block('shadcn.radio-group', 'default', 'rg'), 'prg'))
  const bytes = cssBytes(block('shadcn.button', 'default', 'b1'), block('shadcn.card', 'with-action', 'c1'), block('shadcn.dialog', 'default', 'd1'), block('shadcn.alert-dialog', 'default', 'ad1'), block('shadcn.badge', 'default', 'bg1'), block('shadcn.alert', 'default', 'al1'), block('shadcn.button-group', 'default', 'bgr1'), block('shadcn.breadcrumb', 'ellipsis', 'bc1'), block('shadcn.pagination', 'default', 'pgn1'), block('shadcn.accordion', 'faq', 'ac1'), block('shadcn.collapsible', 'default', 'co1'), block('shadcn.table', 'simple', 'tb1'), block('shadcn.aspect-ratio', '16-9', 'ar1', { src: 'https://example.com/a.jpg' }), block('shadcn.avatar', 'fallback', 'av1', { badge: 'show' }), block('shadcn.avatar-group', 'default', 'av2'), block('shadcn.empty', 'icon', 'em1'), block('shadcn.item', 'icon', 'im1'), block('shadcn.item-group', 'separated', 'itg1'), block('shadcn.progress', 'static', 'pg1'), block('shadcn.typography', 'table', 'ty1'), block('shadcn.bubble', 'link', 'bu1', { variant: 'tinted' }), block('shadcn.kbd', 'group', 'kb1'), block('shadcn.label', 'default', 'lb1'), block('shadcn.marker', 'separator', 'mk1'), block('shadcn.message', 'actions', 'me1'), block('shadcn.attachment', 'image', 'at1', { state: 'error', trigger: 'show', copy: 'show' }), block('shadcn.attachment-group', 'group', 'ag1'), block('shadcn.separator', 'default', 'sp1'), block('shadcn.skeleton', 'card', 'sk1'), block('shadcn.spinner', 'default', 'sn1'), block('shadcn.field-layout', 'responsive', 'fl1'), block('shadcn.field-text', 'error', 'ft1'), block('shadcn.field-separator', 'with-content', 'fs1'), f1, f2, f3)
  t.diagnostic(`every block on one page: ${bytes} B (+${bytes - cssBytes()} over empty; ${(100 * bytes / CEILING).toFixed(1)}% of ${CEILING})`)
  assert.equal(bytes, ALL_BLOCKS_PAGE)
  assert.ok(bytes > CEILING)
})
test.todo('gap page-css-ceiling: one page holding every block is 52750 B, 36750 over core\'s 16,000 B per-page css ceiling')

// The kit's folder-site page with two cards (with-card-action and with-action) and the small button is over the ceiling: core refuses to build it. The size is read from the refusal itself.
// It is pinned so growth shows; an equal number is not a pass of the ceiling. Fix: a higher ceiling in core, or rule dedupe across instances (stable plan, Core next steps).
// 21,115 after Task 10's fix round 1 (+968: the dialog's footer Close button, hidden at first, on the `full` fixture's dialog); 20,147 once the dialog's content is fixed and moved (+38); 20,109 after Task 10's dialog (+2,997 over 17,112, with the brand divider the default kit page needs now (+120): the dialog's trigger, Cancel and Save changes are the exact shadcn buttons; the dialog is on this page of the `full` fixture only, and on the overlays page); 17,112 after Task 10's accordion rebuild (+472: the palette colours, the float and the item's own border); 16,640 after the button group's rebuild: its outline buttons weigh 1,347 B more than the secondary ones and took the folder-site kit page to 16,297 B, over the ceiling, so the group moved to a navigation page of its own (fixture.ts, navChildren: the display page was over the ceiling with it, 16,654 B), which lowers this page by the old group's 1,881 B; 18,521 after the table rebuild (+582); 17,939 after the progress rebuild (its default look is a bare bar: no label row); 16,990 until Task 7a moved the field form (fld1, num1, date1, the tick box) to the controls page, which lowers it to 16,688, and the contact form with its three input-style fields brings it back up to 18,143 (17,991 after Fix round 1, when the controls took a minimum height and a clear fill). 16,933 in Task 5. Task 6 moved the kit page's extra badges and its default alert to the display page (fixture.ts), which lowers it; the palette alert (16,801) and the palette badge add back what it saved.
// 22,192 after the button's transition-all (+1,077 over 21,115).
// 23,752 after the progress bar grows on load (+337 over 23,415: the kit page holds the default progress, whose fill carries a keyframe rule, an animation and transition-all).
// 24,378 after the accordion's opening transition (+626 over 23,752: the kit page holds the accordion).
// 24,729 after the dialog's fade (+351 over 24,378; the kit page holds the dialog).
// 25,542 after the text controls' transition and the table rows' (+813 over 24,729: the kit page holds the contact form, the table and the dialog).
// 25,918 B on core beta10 b4df5d50, in 952ca886 (+376 over 25,542: the accordion's slide rules, as above).
// 26,305 B on core beta10 952ca886 (+387 over 25,918: the ::backdrop rules of the dialog layer).
// 26,155 B after task M3 (-150: the dialog is the panel itself, no full-screen layer and no overlay node).
// 26,529 B after task M4b (+374 over 26,155: the accordion's summary rules and its chevron; the kit page holds the accordion).
// 25,289 B on core beta10 25052801 (-1,240: shared selector lists).
const TWO_CARD_PAGE = 25114
test('css bytes per page: the kit page with two cards is over the ceiling, pinned at its measured size', async () => {
  const site = await kitSite(undefined, true)
  try {
    const built = await buildSite(await openProject(site))
    assert.ok(!built.ok)
    const problems = built.problems as { code: string; measured?: number; limit?: number }[]
    assert.equal(problems.length, 1, JSON.stringify(problems))
    assert.equal(problems[0].code, 'RESOURCE_LIMIT_EXCEEDED')
    assert.equal(problems[0].limit, CEILING)
    assert.equal(problems[0].measured, TWO_CARD_PAGE)
  } finally {
    await removeSite(site)
  }
})
test.todo('gap page-css-ceiling: the kit page with two cards (with-card-action, with-action) is 25114 B, 9114 over core\'s 16,000 B per-page css ceiling')

// The loops are core's CSS `animate` (spin, pulse, shimmer: beta10 Task 1.10), not its motion runtime: the spinner, the skeleton and the uploading attachment carry a keyframe rule and an animation rule in the css (which the 16,000 B ceiling counts) and no script.
// Before M4 the spinner loaded core's motion script (7,655 B, 11,831 B of HTML against 3,803 B drawn still) and the skeleton 5,121 B (9,283 B of HTML); no page of the kit loads it now.
const timeline = (...nodes: Node[]): number | undefined => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = nodes
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.stats.scriptBytes.timeline
}
test('the spinner, the skeleton and the uploading and processing attachment loop in css: no page loads core\'s motion script', () => {
  assert.equal(timeline(block('shadcn.spinner', 'default', 'sn1')), undefined)
  assert.equal(timeline(block('shadcn.skeleton', 'line', 'sk1')), undefined)
  for (const s of ['uploading', 'processing']) assert.equal(timeline(block('shadcn.attachment', 'default', 'at1', { state: s })), undefined, s)
  assert.equal(timeline(block('shadcn.spinner', 'muted', 'sn1'), block('shadcn.skeleton', 'card', 'sk1'), block('shadcn.attachment', 'default', 'at1', { state: 'uploading' })), undefined)
})
test('no block loads the motion runtime; the progress bar\'s grow-on-load is one finite motion on one box, a CSS animation', () => {
  assert.deepEqual(IDS.filter((id) => timeline(...pageOf([id])) !== undefined), [])
  // the progress bar's grow-on-load is one finite motion on one box: a CSS animation (a keyframe rule, +213 B of css, the pin below), not the runtime
  assert.equal(timeline(block('shadcn.progress', 'default', 'pg1')), undefined)
  // the default look alone is 3,267 B, +213 over still (3,054 B; the table above holds static, 3,440 B; the opacity entries are alpha refs now): the keyframe rule and the animation on the fill
  assert.equal(cssBytes(block('shadcn.progress', 'default', 'pg1')), 3_267)
  assert.equal(cssBytes(block('shadcn.progress', 'still', 'pg1')), 3_054); assert.equal(cssBytes(block('shadcn.progress', 'static', 'pg1')), 3_440)
})

// A todo text that names a page's size names the pinned one, and its "over" figure is that size less the ceiling (the texts are not run, so nothing else keeps them true).
test('every page-css-ceiling todo of this file quotes a pinned size and the bytes over the ceiling', async () => {
  const { readFileSync } = await import('node:fs')
  const pinned = new Set([FOUR_AND_BUTTONS, ALL_BLOCKS_PAGE, TWO_CARD_PAGE, ...Object.values(OVER_PAIRS).flatMap((pairs) => Object.values(pairs))])
  const todos = [...readFileSync(new URL(import.meta.url), 'utf8').matchAll(/^test\.todo\('gap page-css-ceiling:.*? is (\d+) B, (\d+) over /gm)]
  assert.ok(todos.length >= 5, `${todos.length} todos found`)
  for (const [, size, over] of todos) {
    assert.ok(pinned.has(Number(size)), `${size} B is no pin`)
    assert.equal(Number(over), Number(size) - CEILING, `${size} B over ${over}`)
  }
})

// The questionnaire nearly fills a page, in every style and look (css bytes, compilePage on a blank site). `animated` adds the entry motion (+629 B). On core beta10 25052801 (shared selector lists) Rhea's animated page leaves 1,855 B of the 16,000 (it left 32); 15 blocks beside it are still over the ceiling.
const QUESTIONNAIRE_PAGES: Record<string, number> = { 'new-york steps': 13_389, 'new-york animated': 14_018, 'nova steps': 13_400, 'nova animated': 14_029, 'rhea steps': 13_442, 'rhea animated': 14_071 }
test('css bytes per page: the questionnaire alone, by style and look, and what is left of the ceiling', async () => {
  const { makePlugin } = await import('../src/index.ts')
  const got: Record<string, number> = {}
  for (const style of ['new-york', 'nova', 'rhea'] as const)
    for (const look of ['steps', 'animated']) {
      const reg = createRegistry()
      reg.use(makePlugin(style))
      const r = insertBlock(reg, 'shadcn.questionnaire', look, 'qn1')
      assert.ok(r.ok)
      const site = emptySite('Ada', LOOK)
      site.pages[0].root.children = [r.root]
      const page = compilePage(site, 'home', { registry: reg })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      got[`${style} ${look}`] = page.css.length
    }
  assert.deepEqual(got, QUESTIONNAIRE_PAGES)
  assert.ok(Math.max(...Object.values(got)) < CEILING)
})

test('every chart block is pinned alone, and the heaviest of each type (the ones in the pair list) bounds the others of its type', () => {
  const css = Object.fromEntries(ROWS.map((r) => [`shadcn.${r.name}`, cssBytes(PLAIN[`shadcn.${r.name}`]())]))
  assert.deepEqual(css, CHART_BYTES)
  for (const r of ROWS) {
    const heaviest = HEAVIEST.find((id) => ROWS.find((x) => `shadcn.${x.name}` === id)!.type === r.type)!
    assert.ok(CHART_BYTES[`shadcn.${r.name}`] <= CHART_BYTES[heaviest], `${r.name} is heavier than ${heaviest}`)
  }
  assert.ok(Math.max(...Object.values(CHART_BYTES)) < CEILING)
})

// The blocks that still fit on one page beside the heaviest chart of each type (the pair is under the 16,000 B ceiling); every other block of IDS does not. Pinned as a list, not as sizes.
const CHART_FITS: Record<string, string[]> = {
  'shadcn.chart-area-legend': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip'],
  'shadcn.chart-bar-stacked': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu'],
  'shadcn.chart-line-dots-colors': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip'],
  'shadcn.chart-pie-stacked': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip'],
  'shadcn.chart-radar-label-custom': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu'],
  'shadcn.chart-radial-label': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu'],
  'shadcn.chart-bar-interactive': ['shadcn.button', 'shadcn.card', 'shadcn.badge', 'shadcn.alert', 'shadcn.breadcrumb', 'shadcn.collapsible', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.slider', 'shadcn.switch', 'shadcn.toggle', 'shadcn.trace', 'shadcn.hover-card'],
}
test('beside the heaviest chart of each type only these blocks fit on one page (the others are over the ceiling, gap page-css-ceiling)', () => {
  const fits: Record<string, string[]> = {}
  for (const chart of HEAVIEST) fits[chart] = IDS.filter((id) => cssBytes(...pageOf([chart, id])) < CEILING)
  assert.deepEqual(fits, CHART_FITS)
})

// Round 3b: what a page of charts costs. The page is shadcn's: a heading, a button and the charts in their cards. A chart is its own card; what two charts of one type share (the card, the labels, the tooltip's panel, the grid) is css once, and the page's css is what is pinned. The unit of the pins is bytes of css on the page.
const chartsPage = (...names: string[]): Node[] => [
  { id: 'hd', kind: 'text', name: 'Heading', slot: {}, props: { level: 'h1', runs: [{ text: 'Dashboard' }] } },
  block('shadcn.button', 'default', 'b1'),
  ...names.map((n, i) => block(`shadcn.chart-${n}`, 'default', `c${i + 1}`)),
]
const PAGES: Record<string, number> = { three: 14700, threeLabels: 14756, six: 19057, area: 9763, areaTwice: 10492 }
test('three charts on a page: area, bar and pie in cards, with a heading and a button, fit under the ceiling', () => {
  const bytes = cssBytes(...chartsPage('area-default', 'bar-default', 'pie-donut-text'))
  assert.equal(bytes, PAGES.three)
  assert.ok(bytes < CEILING, `${bytes} B`)
})
test('three charts on a page: line, bar with labels and a tooltip chart, with a heading and a button, fit under the ceiling', () => {
  const bytes = cssBytes(...chartsPage('line-dots', 'bar-label', 'tooltip-default'))
  assert.equal(bytes, PAGES.threeLabels)
  assert.ok(bytes < CEILING, `${bytes} B`)
})
// round 7: three mixed charts with a radar in them, the radars of both kinds (the plain one and the heaviest, with its twelve text places)
const MIXED: [string, string[]][] = [['area, bar and radar', ['area-default', 'bar-default', 'radar-default']], ['line, pie and the heaviest radar', ['line-dots', 'pie-donut-text', 'radar-label-custom']], ['bar with labels, radar with legend and radial', ['bar-label', 'radar-legend', 'radial-simple']]]
const MIXED_BYTES: Record<string, number> = { 'area, bar and radar': 12596, 'line, pie and the heaviest radar': 15687, 'bar with labels, radar with legend and radial': 13139 }
for (const [name, ids] of MIXED) test(`three charts on a page: ${name}, with a heading and a button, fit under the ceiling`, () => {
  const bytes = cssBytes(...chartsPage(...ids))
  assert.equal(bytes, MIXED_BYTES[name], `${bytes} B`)
  assert.ok(bytes < CEILING, `${bytes} B`)
})
test('six charts on a page: area, bar, line, pie, radar and radial (gap page-css-ceiling: over the ceiling by what the rings and the reveals play; core asks in SOURCE.md)', (t) => {
  const bytes = cssBytes(...chartsPage('area-default', 'bar-multiple', 'line-dots', 'pie-donut-text', 'radar-default', 'radial-simple'))
  t.diagnostic(`six charts: ${bytes} B (${bytes - CEILING} over the ceiling)`)
  assert.equal(bytes, PAGES.six)
})
test('a second area chart on a page costs under 800 B of css (the first costs what the page above shows)', () => {
  const one = cssBytes(...chartsPage('area-default'))
  const two = cssBytes(...chartsPage('area-default', 'area-default'))
  assert.equal(one, PAGES.area)
  assert.equal(two, PAGES.areaTwice)
  assert.ok(two - one < 800, `${two - one} B`)
})

// Round 6: a second radar shares the card, the labels, the grid's classes, the polygon's keyframes and the dots' (one keyframe for every dot: they slide out by their own width, see chart-radar.ts) and costs under 1 KB of css, whatever its data.
test('a second radar on a page costs under 1 KB of css', (t) => {
  const one = cssBytes(...chartsPage('radar-dots'))
  for (const other of ['radar-dots', 'radar-grid-circle', 'radar-grid-circle-no-lines', 'radar-lines-only', 'radar-grid-fill', 'radar-multiple', 'radar-legend', 'radar-icons', 'radar-radius']) {
    const two = cssBytes(...chartsPage('radar-dots', other))
    t.diagnostic(`radar-dots + ${other}: +${two - one} B (one alone ${one})`)
    assert.ok(two - one < 1024, `${other}: ${two - one} B`)
  }
})

// the custom labels are twelve HTML text boxes at fixed places (6 axes: the places do not depend on the data): the first radar of the kind costs 3 KB of css, the second of the same kind almost nothing
test('a second custom-label radar costs under 1 KB of css, the first 3 KB (twelve text places)', (t) => {
  const one = cssBytes(...chartsPage('radar-label-custom'))
  const two = cssBytes(...chartsPage('radar-label-custom', 'radar-label-custom'))
  const first = cssBytes(...chartsPage('radar-dots', 'radar-label-custom')) - cssBytes(...chartsPage('radar-dots'))
  t.diagnostic(`custom-label: first +${first} B over a radar, second +${two - one} B`)
  assert.ok(two - one < 1024, `${two - one} B`)
})
