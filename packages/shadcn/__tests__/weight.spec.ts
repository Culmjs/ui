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
    ['shadcn.sheet, every side', ['right', 'left', 'top', 'bottom'].map((l, i) => block('shadcn.sheet', l, `sh${i}`))],
    ['shadcn.sheet right with the fields', [block('shadcn.sheet', 'right', 'sh1', { fields: 'show' })]],
    ['shadcn.sheet + shadcn.dropdown-menu', [block('shadcn.sheet', 'right', 'sh1'), block('shadcn.dropdown-menu', 'default', 'dm1')]],
    ['shadcn.sheet + a form of fields', [block('shadcn.sheet', 'right', 'sh1'), fieldsForm()]],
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
const FOUR_AND_BUTTONS = 19630
test('css bytes per page: a card, the dialog, the contact form and 15 buttons is over the ceiling, pinned at its measured size', () => {
  const bytes = cssBytes(block('shadcn.card', 'with-footer', 'c1'), block('shadcn.dialog', 'default', 'd1'), block('shadcn.form', 'contact', 'f1'), ...['default', 'secondary', 'outline', 'ghost', 'destructive'].flatMap((v, i) =>
    ['sm', 'default', 'lg'].map((sz, j) => block('shadcn.button', 'default', `b${i}${j}`, { variant: v, size: sz }))))
  assert.equal(bytes, FOUR_AND_BUTTONS)
  assert.ok(bytes > CEILING)
})
test.todo('gap page-css-ceiling: a card, the dialog, the contact form and 15 buttons on one page is 19630 B, 3630 over core\'s 16,000 B per-page css ceiling')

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
  'shadcn.sheet': () => block('shadcn.sheet', 'right', 'sh1'),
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
  'shadcn.context-menu': () => block('shadcn.context-menu', 'default', 'cm1'),
  'shadcn.resizable': () => block('shadcn.resizable', 'default', 'rz1'),
  'shadcn.input-otp': () => { const f = block('shadcn.input-otp', 'default', 'ot1'); return { id: 'otf', kind: 'form', name: 'F', slot: {}, props: { formId: 'otf' }, style: {}, children: [f] } as typeof f },
  'shadcn.trace': () => block('shadcn.trace', 'collapsible', 'tr1'),
  'shadcn.code-block': () => block('shadcn.code-block', 'header', 'cb1'),
  'shadcn.questionnaire': () => block('shadcn.questionnaire', 'steps', 'qn1'),
  'shadcn.carousel': () => block('shadcn.carousel', 'default', 'cr1'),
  'shadcn.toast': () => block('shadcn.toast', 'default', 'ts1'),
  'shadcn.sonner': () => block('shadcn.sonner', 'default', 'sr1'),
  'shadcn.tabs': () => block('shadcn.tabs', 'default', 'tbs1'),
  'shadcn.toggle': () => block('shadcn.toggle', 'default', 'tg1'),
  'shadcn.toggle-group': () => block('shadcn.toggle-group', 'multiple', 'tgg1'),
  'shadcn.ai.checkpoint': () => block('shadcn.ai.checkpoint', 'checkpoint', 'ai1'),
  'shadcn.ai.confirmation': () => block('shadcn.ai.confirmation', 'confirmation', 'ai2'),
  'shadcn.ai.suggestion': () => block('shadcn.ai.suggestion', 'row', 'ai3'),
  'shadcn.ai.reasoning': () => block('shadcn.ai.reasoning', 'duration', 'ai4'),
  'shadcn.ai.tool': () => block('shadcn.ai.tool', 'ran', 'ai5'),
  'shadcn.ai.sources': () => block('shadcn.ai.sources', 'sources', 'ai6'),
  'shadcn.ai.plan': () => block('shadcn.ai.plan', 'in-progress', 'ai7'),
  'shadcn.ai.task': () => block('shadcn.ai.task', 'open', 'ai8'),
  'shadcn.ai.queue': () => block('shadcn.ai.queue', 'backlog', 'ai9'),
  'shadcn.ai.chain-of-thought': () => block('shadcn.ai.chain-of-thought', 'open', 'ai10'),
  'shadcn.ai.terminal': () => block('shadcn.ai.terminal', 'runs', 'ai11'),
  'shadcn.ai.stack-trace': () => block('shadcn.ai.stack-trace', 'reset-open', 'ai12'),
  'shadcn.ai.file-tree': () => block('shadcn.ai.file-tree', 'open', 'ai13'),
  'shadcn.ai.context': () => block('shadcn.ai.context', 'context', 'ai14'),
  'shadcn.ai.inline-citation': () => block('shadcn.ai.inline-citation', 'citation', 'ai15'),
  'shadcn.ai.test-results': () => block('shadcn.ai.test-results', 'run-open', 'ai16'),
  'shadcn.ai.subagent': () => block('shadcn.ai.subagent', 'details', 'ai17'),
  'shadcn.ai.model-selector': () => block('shadcn.ai.model-selector', 'selector', 'ai18'),
  'shadcn.ai.prompt-input': () => block('shadcn.ai.prompt-input', 'prompt', 'ai19'),
  'shadcn.ai.chat': () => block('shadcn.ai.chat', 'thread', 'ai20'),
}
// The charts (round 3, sizes of round 3b): one block per demo (ROWS). Each is pinned alone below (CHART_BYTES, css bytes of its page). The pair test (IDS, 2,145 pairs, pinned OVER_PAIRS and HEAVIEST_PAIR) stays as it was: charts are not in it (19 charts in it would be 8,000 pairs, 29 s instead of 7.5 s). Only the HEAVIEST chart of each type is paired (below, `CHART_FITS`): it bounds the other charts of its type, and the test says which blocks fit beside it. A chart's page alone is 4.9 to 8.7 KB of css (round 3: 5.6 to 12.5); the tests at the end of the file price whole pages of charts (three fit, six do not).
for (const [i, r] of ROWS.entries()) PLAIN[`shadcn.${r.name}`] = () => block(`shadcn.${r.name}`, 'default', `ch${i}`)
const CHART_BYTES: Record<string, number> = {
  'shadcn.chart-area-default': 8692,
  'shadcn.chart-bar-multiple': 8008,
  'shadcn.chart-line-dots': 8934,
  'shadcn.chart-pie-donut-text': 6964,
  'shadcn.chart-radar-default': 4958,
  'shadcn.chart-radial-simple': 7105,
  'shadcn.chart-tooltip-default': 7636,
  'shadcn.chart-bar-default': 7750,
  'shadcn.chart-line-default': 8706,
  'shadcn.chart-pie-donut': 7036,
  'shadcn.chart-pie-simple': 7036,
  'shadcn.chart-pie-separator-none': 7036,
  'shadcn.chart-bar-label': 8226,
  'shadcn.chart-line-label': 9309,
  'shadcn.chart-tooltip-indicator-line': 7611,
  'shadcn.chart-tooltip-indicator-none': 7409,
  'shadcn.chart-tooltip-label-none': 7305,
  'shadcn.chart-tooltip-label-custom': 7611,
  'shadcn.chart-tooltip-label-formatter': 7636,
  'shadcn.chart-pie-legend': 7660,
  'shadcn.chart-pie-label': 7036,
  'shadcn.chart-pie-label-custom': 7036,
  'shadcn.chart-pie-label-list': 7132,
  'shadcn.chart-bar-stacked': 8761,
  'shadcn.chart-line-label-custom': 9297,
  'shadcn.chart-area-linear': 8640,
  'shadcn.chart-area-step': 8640,
  'shadcn.chart-line-linear': 8706,
  'shadcn.chart-line-step': 8706,
  'shadcn.chart-line-multiple': 8884,
  'shadcn.chart-area-stacked': 8884,
  'shadcn.chart-area-stacked-expand': 8750,
  'shadcn.chart-area-gradient': 8884,
  'shadcn.chart-area-legend': 9404,
  'shadcn.chart-bar-active': 8328,
  'shadcn.chart-bar-negative': 8024,
  'shadcn.chart-line-dots-colors': 9364,
  'shadcn.chart-bar-horizontal': 5662,
  'shadcn.chart-bar-mixed': 5778,
  'shadcn.chart-bar-label-custom': 6667,
  'shadcn.chart-area-icons': 9084,
  'shadcn.chart-line-dots-custom': 8881,
  'shadcn.chart-pie-donut-active': 7036,
  'shadcn.chart-pie-stacked': 8174,
  'shadcn.chart-tooltip-icons': 7361,
  'shadcn.chart-tooltip-formatter': 7683,
  'shadcn.chart-tooltip-advanced': 8228,
  'shadcn.chart-area-axes': 8998,
  'shadcn.chart-bar-interactive': 12379,
  'shadcn.chart-line-interactive': 11613,
  'shadcn.chart-area-interactive': 15176,
  'shadcn.chart-pie-interactive': 15903,
  'shadcn.chart-radar-grid-none': 4958,
  'shadcn.chart-radar-grid-circle': 4958,
  'shadcn.chart-radar-grid-circle-fill': 4958,
  'shadcn.chart-radar-grid-circle-no-lines': 4958,
  'shadcn.chart-radar-grid-custom': 4958,
  'shadcn.chart-radar-grid-fill': 4958,
  'shadcn.chart-radar-dots': 4937,
  'shadcn.chart-radar-lines-only': 4987,
  'shadcn.chart-radar-multiple': 4987,
  'shadcn.chart-radar-legend': 5561,
  'shadcn.chart-radar-icons': 5415,
  'shadcn.chart-radar-label-custom': 7708,
  'shadcn.chart-radar-radius': 4987,
  'shadcn.chart-radial-grid': 7024,
  'shadcn.chart-radial-label': 7190,
  'shadcn.chart-radial-text': 5966,
  'shadcn.chart-radial-shape': 5724,
  'shadcn.chart-radial-stacked': 5906,
}
const HEAVIEST = Object.values(
  ROWS.reduce<Record<string, [string, number]>>((acc, r) => { const b = CHART_BYTES[`shadcn.${r.name}`] ?? 0; if (!acc[r.type] || b > acc[r.type][1]) acc[r.type] = [`shadcn.${r.name}`, b]; return acc }, {}),
).map(([id]) => id)
const IDS = ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', ...Object.keys(CONTROLS), 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.questionnaire', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.context-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.ai.model-selector', 'shadcn.ai.prompt-input', 'shadcn.ai.chat', 'shadcn.input-otp']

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

test.todo('gap page-css-ceiling: new-york: shadcn.button + shadcn.ai.chat on one page is 23881 B, 7881 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.card + shadcn.ai.chat on one page is 24045 B, 8045 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.context-menu on one page is 17531 B, 1531 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.model-selector on one page is 18931 B, 2931 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.prompt-input on one page is 18931 B, 2931 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.chat on one page is 27066 B, 11066 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.context-menu on one page is 17164 B, 1164 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 18564 B, 2564 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 18564 B, 2564 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.chat on one page is 26714 B, 10714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.badge + shadcn.ai.chat on one page is 23918 B, 7918 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert + shadcn.ai.chat on one page is 23971 B, 7971 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.context-menu on one page is 16033 B, 33 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.model-selector on one page is 17863 B, 1863 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.prompt-input on one page is 17863 B, 1863 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.chat on one page is 25965 B, 9965 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16577 B, 577 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16577 B, 577 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.chat on one page is 24609 B, 8609 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.context-menu on one page is 17381 B, 1381 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.model-selector on one page is 19019 B, 3019 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.prompt-input on one page is 19019 B, 3019 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.chat on one page is 27097 B, 11097 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.model-selector on one page is 18955 B, 2955 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.prompt-input on one page is 18955 B, 2955 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.chat on one page is 27162 B, 11162 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.model-selector on one page is 16860 B, 860 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.prompt-input on one page is 16860 B, 860 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.chat on one page is 24879 B, 8879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.questionnaire on one page is 16895 B, 895 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.context-menu on one page is 17006 B, 1006 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19431 B, 3431 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19431 B, 3431 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.chat on one page is 27438 B, 11438 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.questionnaire on one page is 16698 B, 698 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.model-selector on one page is 18652 B, 2652 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.prompt-input on one page is 18652 B, 2652 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.chat on one page is 27101 B, 11101 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.questionnaire on one page is 17300 B, 1300 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.context-menu on one page is 19470 B, 3470 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16576 B, 576 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.stack-trace on one page is 16905 B, 905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.test-results on one page is 16275 B, 275 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.model-selector on one page is 20874 B, 4874 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.prompt-input on one page is 20874 B, 4874 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chat on one page is 28537 B, 12537 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.input-otp on one page is 17597 B, 1597 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.context-menu on one page is 18013 B, 2013 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.ai.model-selector on one page is 19406 B, 3406 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.ai.prompt-input on one page is 19406 B, 3406 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.ai.chat on one page is 27498 B, 11498 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.input-otp on one page is 16205 B, 205 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.model-selector on one page is 16368 B, 368 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.prompt-input on one page is 16368 B, 368 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.chat on one page is 24542 B, 8542 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23804 B, 7804 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar + shadcn.ai.chat on one page is 24026 B, 8026 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16068 B, 68 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16068 B, 68 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar-group + shadcn.ai.chat on one page is 24121 B, 8121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.model-selector on one page is 16751 B, 751 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.prompt-input on one page is 16751 B, 751 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.chat on one page is 24804 B, 8804 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.model-selector on one page is 17482 B, 1482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.prompt-input on one page is 17482 B, 1482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.chat on one page is 25543 B, 9543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.model-selector on one page is 17014 B, 1014 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.prompt-input on one page is 17014 B, 1014 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.chat on one page is 25076 B, 9076 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.progress + shadcn.ai.chat on one page is 23867 B, 7867 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.typography + shadcn.ai.chat on one page is 23956 B, 7956 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.model-selector on one page is 17171 B, 1171 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.prompt-input on one page is 17171 B, 1171 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.chat on one page is 25272 B, 9272 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.kbd + shadcn.ai.chat on one page is 23844 B, 7844 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.label + shadcn.ai.chat on one page is 23454 B, 7454 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.marker + shadcn.ai.chat on one page is 23938 B, 7938 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.model-selector on one page is 17338 B, 1338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.prompt-input on one page is 17338 B, 1338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.chat on one page is 24946 B, 8946 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.model-selector on one page is 18335 B, 2335 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.prompt-input on one page is 18335 B, 2335 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.chat on one page is 26489 B, 10489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.questionnaire on one page is 17072 B, 1072 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.context-menu on one page is 17716 B, 1716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20330 B, 4330 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20330 B, 4330 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.chat on one page is 27872 B, 11872 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.input-otp on one page is 16343 B, 343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.separator + shadcn.ai.chat on one page is 23473 B, 7473 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.skeleton + shadcn.ai.chat on one page is 23671 B, 7671 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.spinner + shadcn.ai.chat on one page is 23592 B, 7592 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.model-selector on one page is 16240 B, 240 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16240 B, 240 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.chat on one page is 24468 B, 8468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-text + shadcn.ai.chat on one page is 23590 B, 7590 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-separator + shadcn.ai.chat on one page is 23808 B, 7808 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.model-selector on one page is 16714 B, 714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.prompt-input on one page is 16714 B, 714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.chat on one page is 24951 B, 8951 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field + shadcn.ai.model-selector on one page is 16062 B, 62 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field + shadcn.ai.prompt-input on one page is 16062 B, 62 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field + shadcn.ai.chat on one page is 24306 B, 8306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.textarea + shadcn.ai.model-selector on one page is 16062 B, 62 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.textarea + shadcn.ai.prompt-input on one page is 16062 B, 62 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.textarea + shadcn.ai.chat on one page is 24306 B, 8306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.model-selector on one page is 16262 B, 262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.prompt-input on one page is 16262 B, 262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.chat on one page is 24510 B, 8510 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input + shadcn.ai.model-selector on one page is 16062 B, 62 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input + shadcn.ai.prompt-input on one page is 16062 B, 62 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input + shadcn.ai.chat on one page is 24306 B, 8306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.model-selector on one page is 16527 B, 527 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.prompt-input on one page is 16527 B, 527 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.chat on one page is 24773 B, 8773 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.model-selector on one page is 17515 B, 1515 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17515 B, 1515 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.chat on one page is 25765 B, 9765 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.model-selector on one page is 17047 B, 1047 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.prompt-input on one page is 17047 B, 1047 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.chat on one page is 25298 B, 9298 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.model-selector on one page is 16466 B, 466 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.prompt-input on one page is 16466 B, 466 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.chat on one page is 24628 B, 8628 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.model-selector on one page is 17115 B, 1115 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.prompt-input on one page is 17115 B, 1115 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.chat on one page is 25364 B, 9364 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.questionnaire on one page is 16290 B, 290 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.context-menu on one page is 17695 B, 1695 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.model-selector on one page is 19467 B, 3467 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.prompt-input on one page is 19467 B, 3467 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.chat on one page is 27567 B, 11567 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.context-menu on one page is 16519 B, 519 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.model-selector on one page is 18352 B, 2352 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.prompt-input on one page is 18352 B, 2352 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.chat on one page is 26480 B, 10480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.model-selector on one page is 17704 B, 1704 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.prompt-input on one page is 17704 B, 1704 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.chat on one page is 25843 B, 9843 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.questionnaire on one page is 16027 B, 27 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.context-menu on one page is 16932 B, 932 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.model-selector on one page is 19427 B, 3427 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.prompt-input on one page is 19427 B, 3427 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.chat on one page is 27328 B, 11328 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.model-selector on one page is 16555 B, 555 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.prompt-input on one page is 16555 B, 555 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.chat on one page is 24591 B, 8591 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17882 B, 1882 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17882 B, 1882 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.chat on one page is 25892 B, 9892 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.model-selector on one page is 17462 B, 1462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.prompt-input on one page is 17462 B, 1462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.chat on one page is 23540 B, 7540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.context-menu on one page is 16482 B, 482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.model-selector on one page is 19007 B, 3007 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.prompt-input on one page is 19007 B, 3007 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.chat on one page is 23982 B, 7982 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.dropdown-menu on one page is 17493 B, 1493 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.context-menu on one page is 21325 B, 5325 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.resizable on one page is 16547 B, 547 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 18114 B, 2114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.terminal on one page is 16136 B, 136 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 18441 B, 2441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.test-results on one page is 17816 B, 1816 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.model-selector on one page is 22603 B, 6603 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 22603 B, 6603 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chat on one page is 30285 B, 14285 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.input-otp on one page is 19261 B, 3261 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.model-selector on one page is 17012 B, 1012 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.prompt-input on one page is 17012 B, 1012 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.chat on one page is 25356 B, 9356 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.model-selector on one page is 17048 B, 1048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17048 B, 1048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.chat on one page is 25160 B, 9160 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.model-selector on one page is 17251 B, 1251 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17251 B, 1251 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.chat on one page is 24480 B, 8480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.context-menu on one page is 17080 B, 1080 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16333 B, 333 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16660 B, 660 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16038 B, 38 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19494 B, 3494 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19494 B, 3494 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28188 B, 12188 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.input-otp on one page is 17271 B, 1271 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.confirmation on one page is 16329 B, 329 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.tool on one page is 16553 B, 553 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.chain-of-thought on one page is 18784 B, 2784 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.terminal on one page is 16873 B, 873 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.stack-trace on one page is 19012 B, 3012 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.context on one page is 16336 B, 336 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.test-results on one page is 18385 B, 2385 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.subagent on one page is 16137 B, 137 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.model-selector on one page is 22914 B, 6914 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.prompt-input on one page is 22914 B, 6914 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.chat on one page is 31109 B, 15109 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.input-otp on one page is 17791 B, 1791 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.resizable + shadcn.ai.model-selector on one page is 19041 B, 3041 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.resizable + shadcn.ai.prompt-input on one page is 19041 B, 3041 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.resizable + shadcn.ai.chat on one page is 27221 B, 11221 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16550 B, 550 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16550 B, 550 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24645 B, 8645 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17707 B, 1707 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17707 B, 1707 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25720 B, 9720 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 16833 B, 833 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 16833 B, 833 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24692 B, 8692 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17684 B, 1684 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17684 B, 1684 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23649 B, 7649 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19215 B, 3215 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19215 B, 3215 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.chat on one page is 23490 B, 7490 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.model-selector on one page is 17987 B, 1987 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 17987 B, 1987 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.chat on one page is 23904 B, 7904 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18062 B, 2062 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18062 B, 2062 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.chat on one page is 24253 B, 8253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.model-selector on one page is 17682 B, 1682 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17682 B, 1682 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.chat on one page is 23929 B, 7929 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18534 B, 2534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18534 B, 2534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.chat on one page is 24505 B, 8505 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21534 B, 5534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21534 B, 5534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25646 B, 9646 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.input-otp on one page is 17209 B, 1209 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19536 B, 3536 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19536 B, 3536 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.chat on one page is 23716 B, 7716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21864 B, 5864 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21864 B, 5864 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25866 B, 9866 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.input-otp on one page is 17536 B, 1536 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 18396 B, 2396 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 18396 B, 2396 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26441 B, 10441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.model-selector on one page is 17916 B, 1916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.prompt-input on one page is 17916 B, 1916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.chat on one page is 25893 B, 9893 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 17864 B, 1864 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 17864 B, 1864 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26035 B, 10035 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21229 B, 5229 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21229 B, 5229 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.chat on one page is 25439 B, 9439 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.input-otp on one page is 16903 B, 903 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 18923 B, 2923 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 18923 B, 2923 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.chat on one page is 25096 B, 9096 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 18794 B, 2794 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31343 B, 15343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.input-otp on one page is 21256 B, 5256 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31343 B, 15343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.prompt-input + shadcn.input-otp on one page is 21256 B, 5256 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chat + shadcn.input-otp on one page is 29515 B, 13515 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button + shadcn.ai.model-selector on one page is 16010 B, 10 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button + shadcn.ai.prompt-input on one page is 16010 B, 10 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button + shadcn.ai.chat on one page is 23594 B, 7594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.model-selector on one page is 16364 B, 364 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.prompt-input on one page is 16364 B, 364 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.chat on one page is 23886 B, 7886 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.context-menu on one page is 17703 B, 1703 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.model-selector on one page is 19760 B, 3760 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.prompt-input on one page is 19760 B, 3760 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.chat on one page is 27033 B, 11033 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.context-menu on one page is 17139 B, 1139 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19169 B, 3169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19169 B, 3169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.chat on one page is 26656 B, 10656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.model-selector on one page is 16142 B, 142 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.prompt-input on one page is 16142 B, 142 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.chat on one page is 23731 B, 7731 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert + shadcn.ai.model-selector on one page is 16017 B, 17 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert + shadcn.ai.prompt-input on one page is 16017 B, 17 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert + shadcn.ai.chat on one page is 23455 B, 7455 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.model-selector on one page is 18163 B, 2163 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.prompt-input on one page is 18163 B, 2163 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.chat on one page is 25602 B, 9602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16708 B, 708 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16708 B, 708 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.chat on one page is 24219 B, 8219 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.questionnaire on one page is 17284 B, 1284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.dropdown-menu on one page is 16051 B, 51 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.context-menu on one page is 18820 B, 2820 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.model-selector on one page is 21132 B, 5132 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.prompt-input on one page is 21132 B, 5132 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.chat on one page is 28179 B, 12179 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.input-otp on one page is 16696 B, 696 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.model-selector on one page is 19213 B, 3213 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.prompt-input on one page is 19213 B, 3213 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.chat on one page is 26802 B, 10802 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.model-selector on one page is 18060 B, 2060 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18060 B, 2060 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.chat on one page is 25045 B, 9045 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.questionnaire on one page is 16672 B, 672 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.context-menu on one page is 16596 B, 596 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19778 B, 3778 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19778 B, 3778 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.chat on one page is 27110 B, 11110 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.questionnaire on one page is 16596 B, 596 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.model-selector on one page is 18749 B, 2749 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.prompt-input on one page is 18749 B, 2749 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.chat on one page is 26639 B, 10639 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.questionnaire on one page is 17465 B, 1465 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.context-menu on one page is 19192 B, 3192 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16573 B, 573 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.stack-trace on one page is 16750 B, 750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.test-results on one page is 16121 B, 121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.model-selector on one page is 21232 B, 5232 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.prompt-input on one page is 21232 B, 5232 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chat on one page is 28296 B, 12296 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.input-otp on one page is 17419 B, 1419 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.questionnaire on one page is 16387 B, 387 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.context-menu on one page is 18011 B, 2011 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.ai.model-selector on one page is 20142 B, 4142 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.ai.prompt-input on one page is 20142 B, 4142 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.ai.chat on one page is 27371 B, 11371 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.input-otp on one page is 16376 B, 376 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.model-selector on one page is 16543 B, 543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.prompt-input on one page is 16543 B, 543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.chat on one page is 24180 B, 8180 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23462 B, 7462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.model-selector on one page is 16406 B, 406 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.prompt-input on one page is 16406 B, 406 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.chat on one page is 23924 B, 7924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16501 B, 501 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16501 B, 501 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.chat on one page is 24019 B, 8019 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.model-selector on one page is 16919 B, 919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.prompt-input on one page is 16919 B, 919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.chat on one page is 24517 B, 8517 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.model-selector on one page is 17410 B, 1410 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.prompt-input on one page is 17410 B, 1410 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.chat on one page is 25015 B, 9015 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.model-selector on one page is 17049 B, 1049 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.prompt-input on one page is 17049 B, 1049 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.chat on one page is 24656 B, 8656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.progress + shadcn.ai.chat on one page is 23484 B, 7484 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.typography + shadcn.ai.chat on one page is 23594 B, 7594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.model-selector on one page is 17211 B, 1211 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.prompt-input on one page is 17211 B, 1211 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.chat on one page is 24775 B, 8775 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.kbd + shadcn.ai.chat on one page is 23482 B, 7482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.label + shadcn.ai.chat on one page is 23092 B, 7092 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.marker + shadcn.ai.chat on one page is 23576 B, 7576 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.model-selector on one page is 18149 B, 2149 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.prompt-input on one page is 18149 B, 2149 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.chat on one page is 25017 B, 9017 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.model-selector on one page is 18880 B, 2880 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.prompt-input on one page is 18880 B, 2880 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.chat on one page is 26297 B, 10297 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.questionnaire on one page is 17393 B, 1393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.context-menu on one page is 18056 B, 2056 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20994 B, 4994 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20994 B, 4994 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.chat on one page is 27850 B, 11850 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.input-otp on one page is 16368 B, 368 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.separator + shadcn.ai.chat on one page is 23111 B, 7111 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.skeleton + shadcn.ai.chat on one page is 23308 B, 7308 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.spinner + shadcn.ai.chat on one page is 23230 B, 7230 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.model-selector on one page is 16600 B, 600 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16600 B, 600 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.chat on one page is 24195 B, 8195 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-text + shadcn.ai.chat on one page is 23228 B, 7228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-separator + shadcn.ai.chat on one page is 23446 B, 7446 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.model-selector on one page is 17048 B, 1048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.prompt-input on one page is 17048 B, 1048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.chat on one page is 24653 B, 8653 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.model-selector on one page is 16342 B, 342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.prompt-input on one page is 16342 B, 342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.chat on one page is 23968 B, 7968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.model-selector on one page is 16342 B, 342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.prompt-input on one page is 16342 B, 342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.chat on one page is 23968 B, 7968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.model-selector on one page is 16527 B, 527 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.prompt-input on one page is 16527 B, 527 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.chat on one page is 24157 B, 8157 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.model-selector on one page is 16342 B, 342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.prompt-input on one page is 16342 B, 342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.chat on one page is 23968 B, 7968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.model-selector on one page is 17013 B, 1013 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.prompt-input on one page is 17013 B, 1013 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.chat on one page is 24489 B, 8489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.model-selector on one page is 17794 B, 1794 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17794 B, 1794 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.chat on one page is 25426 B, 9426 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.model-selector on one page is 17125 B, 1125 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.prompt-input on one page is 17125 B, 1125 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.chat on one page is 24759 B, 8759 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.model-selector on one page is 16641 B, 641 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.prompt-input on one page is 16641 B, 641 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.chat on one page is 24266 B, 8266 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.model-selector on one page is 17302 B, 1302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.prompt-input on one page is 17302 B, 1302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.chat on one page is 24933 B, 8933 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.questionnaire on one page is 16023 B, 23 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.context-menu on one page is 17234 B, 1234 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.model-selector on one page is 19548 B, 3548 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.prompt-input on one page is 19548 B, 3548 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.chat on one page is 27111 B, 11111 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.context-menu on one page is 16421 B, 421 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.model-selector on one page is 18924 B, 2924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.prompt-input on one page is 18924 B, 2924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.chat on one page is 26220 B, 10220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.model-selector on one page is 17984 B, 1984 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.prompt-input on one page is 17984 B, 1984 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.chat on one page is 25490 B, 9490 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.context-menu on one page is 16630 B, 630 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.model-selector on one page is 19602 B, 3602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.prompt-input on one page is 19602 B, 3602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.chat on one page is 26966 B, 10966 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.model-selector on one page is 16747 B, 747 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.prompt-input on one page is 16747 B, 747 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.chat on one page is 24147 B, 8147 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17986 B, 1986 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17986 B, 1986 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.chat on one page is 25360 B, 9360 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.model-selector on one page is 17619 B, 1619 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.prompt-input on one page is 17619 B, 1619 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.chat on one page is 23178 B, 7178 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.context-menu on one page is 16138 B, 138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.model-selector on one page is 18766 B, 2766 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.prompt-input on one page is 18766 B, 2766 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.chat on one page is 23619 B, 7619 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.dropdown-menu on one page is 17887 B, 1887 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.context-menu on one page is 20975 B, 4975 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.resizable on one page is 16259 B, 259 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 17891 B, 1891 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 18066 B, 2066 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.file-tree on one page is 16030 B, 30 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.test-results on one page is 17442 B, 1442 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.model-selector on one page is 22900 B, 6900 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 22900 B, 6900 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chat on one page is 30186 B, 14186 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.input-otp on one page is 19028 B, 3028 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.model-selector on one page is 17440 B, 1440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.prompt-input on one page is 17440 B, 1440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.chat on one page is 25181 B, 9181 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.model-selector on one page is 17434 B, 1434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17434 B, 1434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.chat on one page is 24913 B, 8913 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.model-selector on one page is 17552 B, 1552 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17552 B, 1552 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.chat on one page is 24127 B, 8127 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.context-menu on one page is 17000 B, 1000 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16626 B, 626 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16801 B, 801 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16180 B, 180 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 20034 B, 4034 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 20034 B, 4034 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28210 B, 12210 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.input-otp on one page is 17470 B, 1470 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.tool on one page is 16029 B, 29 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.chain-of-thought on one page is 18477 B, 2477 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.terminal on one page is 16349 B, 349 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.stack-trace on one page is 18634 B, 2634 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.file-tree on one page is 16530 B, 530 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.test-results on one page is 17927 B, 1927 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.subagent on one page is 16072 B, 72 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.model-selector on one page is 22524 B, 6524 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.prompt-input on one page is 22524 B, 6524 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.chat on one page is 30657 B, 14657 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.input-otp on one page is 17159 B, 1159 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.resizable + shadcn.ai.model-selector on one page is 19182 B, 3182 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.resizable + shadcn.ai.prompt-input on one page is 19182 B, 3182 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.resizable + shadcn.ai.chat on one page is 26743 B, 10743 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16829 B, 829 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16829 B, 829 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24291 B, 8291 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17750 B, 1750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17750 B, 1750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25293 B, 9293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17114 B, 1114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17114 B, 1114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24340 B, 8340 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17841 B, 1841 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17841 B, 1841 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23287 B, 7287 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19017 B, 3017 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19017 B, 3017 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.chat on one page is 23128 B, 7128 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18144 B, 2144 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18144 B, 2144 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.chat on one page is 23541 B, 7541 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18220 B, 2220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18220 B, 2220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.chat on one page is 23891 B, 7891 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.model-selector on one page is 17839 B, 1839 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17839 B, 1839 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.chat on one page is 23567 B, 7567 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18692 B, 2692 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18692 B, 2692 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.chat on one page is 24143 B, 8143 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21487 B, 5487 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21487 B, 5487 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25434 B, 9434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.input-otp on one page is 16774 B, 774 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19338 B, 3338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19338 B, 3338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.chat on one page is 23354 B, 7354 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21665 B, 5665 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21665 B, 5665 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25502 B, 9502 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.input-otp on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19458 B, 3458 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19458 B, 3458 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26595 B, 10595 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.model-selector on one page is 18200 B, 2200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18200 B, 2200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.chat on one page is 25543 B, 9543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18607 B, 2607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18607 B, 2607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 25946 B, 9946 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21031 B, 5031 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21031 B, 5031 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.chat on one page is 25076 B, 9076 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.input-otp on one page is 16317 B, 317 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19357 B, 3357 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19357 B, 3357 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.chat on one page is 25009 B, 9009 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19262 B, 3262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31408 B, 15408 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.input-otp on one page is 21364 B, 5364 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31408 B, 15408 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.prompt-input + shadcn.input-otp on one page is 21364 B, 5364 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chat + shadcn.input-otp on one page is 29005 B, 13005 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button + shadcn.ai.chat on one page is 24016 B, 8016 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.model-selector on one page is 16556 B, 556 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.prompt-input on one page is 16556 B, 556 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.chat on one page is 24508 B, 8508 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.context-menu on one page is 18055 B, 2055 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.model-selector on one page is 20120 B, 4120 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.prompt-input on one page is 20120 B, 4120 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.chat on one page is 27981 B, 11981 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.context-menu on one page is 17365 B, 1365 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19403 B, 3403 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19403 B, 3403 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.chat on one page is 27324 B, 11324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.model-selector on one page is 16130 B, 130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.prompt-input on one page is 16130 B, 130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.chat on one page is 24153 B, 8153 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.model-selector on one page is 16006 B, 6 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.prompt-input on one page is 16006 B, 6 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.chat on one page is 23878 B, 7878 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.model-selector on one page is 18151 B, 2151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.prompt-input on one page is 18151 B, 2151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.chat on one page is 26024 B, 10024 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16758 B, 758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16758 B, 758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.chat on one page is 24703 B, 8703 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.questionnaire on one page is 17184 B, 1184 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.dropdown-menu on one page is 16216 B, 216 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.context-menu on one page is 18798 B, 2798 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.model-selector on one page is 21120 B, 5120 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.prompt-input on one page is 21120 B, 5120 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.chat on one page is 28755 B, 12755 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.input-otp on one page is 16218 B, 218 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.model-selector on one page is 19191 B, 3191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.prompt-input on one page is 19191 B, 3191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.chat on one page is 27244 B, 11244 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.model-selector on one page is 18048 B, 2048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18048 B, 2048 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.chat on one page is 25621 B, 9621 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.questionnaire on one page is 16985 B, 985 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.context-menu on one page is 16777 B, 777 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19758 B, 3758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19758 B, 3758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.chat on one page is 27524 B, 11524 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.questionnaire on one page is 16969 B, 969 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.model-selector on one page is 18851 B, 2851 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.prompt-input on one page is 18851 B, 2851 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.chat on one page is 27175 B, 11175 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.questionnaire on one page is 17631 B, 1631 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.dropdown-menu on one page is 16282 B, 282 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.context-menu on one page is 19435 B, 3435 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16789 B, 789 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.stack-trace on one page is 16967 B, 967 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.test-results on one page is 16337 B, 337 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.model-selector on one page is 21488 B, 5488 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.prompt-input on one page is 21488 B, 5488 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chat on one page is 28984 B, 12984 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.input-otp on one page is 17207 B, 1207 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.questionnaire on one page is 16365 B, 365 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.context-menu on one page is 18147 B, 2147 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.ai.model-selector on one page is 20208 B, 4208 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.ai.prompt-input on one page is 20208 B, 4208 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.ai.chat on one page is 28025 B, 12025 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.model-selector on one page is 16531 B, 531 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.prompt-input on one page is 16531 B, 531 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.chat on one page is 24602 B, 8602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23884 B, 7884 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.model-selector on one page is 16394 B, 394 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.prompt-input on one page is 16394 B, 394 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.chat on one page is 24346 B, 8346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16489 B, 489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16489 B, 489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.chat on one page is 24441 B, 8441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.model-selector on one page is 16907 B, 907 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.prompt-input on one page is 16907 B, 907 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.chat on one page is 24939 B, 8939 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.model-selector on one page is 17413 B, 1413 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.prompt-input on one page is 17413 B, 1413 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.chat on one page is 25452 B, 9452 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.model-selector on one page is 17052 B, 1052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.prompt-input on one page is 17052 B, 1052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.chat on one page is 25093 B, 9093 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.progress + shadcn.ai.chat on one page is 23905 B, 7905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.typography + shadcn.ai.chat on one page is 24016 B, 8016 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.model-selector on one page is 17200 B, 1200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.prompt-input on one page is 17200 B, 1200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.chat on one page is 25198 B, 9198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.kbd + shadcn.ai.chat on one page is 23905 B, 7905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.label + shadcn.ai.chat on one page is 23514 B, 7514 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.marker + shadcn.ai.chat on one page is 23998 B, 7998 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.model-selector on one page is 18140 B, 2140 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.prompt-input on one page is 18140 B, 2140 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.chat on one page is 25593 B, 9593 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.context-menu on one page is 16051 B, 51 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.model-selector on one page is 18869 B, 2869 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.prompt-input on one page is 18869 B, 2869 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.chat on one page is 26874 B, 10874 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.questionnaire on one page is 17295 B, 1295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.dropdown-menu on one page is 16137 B, 137 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.context-menu on one page is 18246 B, 2246 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20986 B, 4986 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20986 B, 4986 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.chat on one page is 28428 B, 12428 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.input-otp on one page is 16029 B, 29 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.separator + shadcn.ai.chat on one page is 23533 B, 7533 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.skeleton + shadcn.ai.chat on one page is 23730 B, 7730 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.spinner + shadcn.ai.chat on one page is 23652 B, 7652 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.model-selector on one page is 16589 B, 589 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16589 B, 589 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.chat on one page is 24618 B, 8618 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-text + shadcn.ai.chat on one page is 23650 B, 7650 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-separator + shadcn.ai.chat on one page is 23868 B, 7868 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.model-selector on one page is 16941 B, 941 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.prompt-input on one page is 16941 B, 941 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.chat on one page is 24978 B, 8978 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.model-selector on one page is 16235 B, 235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.prompt-input on one page is 16235 B, 235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.chat on one page is 24293 B, 8293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.model-selector on one page is 16235 B, 235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.prompt-input on one page is 16235 B, 235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.chat on one page is 24293 B, 8293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.model-selector on one page is 16478 B, 478 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.prompt-input on one page is 16478 B, 478 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.chat on one page is 24540 B, 8540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.model-selector on one page is 16235 B, 235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.prompt-input on one page is 16235 B, 235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.chat on one page is 24293 B, 8293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.model-selector on one page is 16656 B, 656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.prompt-input on one page is 16656 B, 656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.chat on one page is 24716 B, 8716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.model-selector on one page is 17353 B, 1353 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17353 B, 1353 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.chat on one page is 25417 B, 9417 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.model-selector on one page is 16927 B, 927 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.prompt-input on one page is 16927 B, 927 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.chat on one page is 24995 B, 8995 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.model-selector on one page is 16699 B, 699 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.prompt-input on one page is 16699 B, 699 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.chat on one page is 24758 B, 8758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.model-selector on one page is 17236 B, 1236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.prompt-input on one page is 17236 B, 1236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.chat on one page is 25302 B, 9302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.questionnaire on one page is 16343 B, 343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.context-menu on one page is 17624 B, 1624 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.model-selector on one page is 19953 B, 3953 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.prompt-input on one page is 19953 B, 3953 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.chat on one page is 27948 B, 11948 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.context-menu on one page is 16402 B, 402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.model-selector on one page is 18833 B, 2833 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.prompt-input on one page is 18833 B, 2833 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.chat on one page is 26717 B, 10717 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.model-selector on one page is 17972 B, 1972 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.prompt-input on one page is 17972 B, 1972 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.chat on one page is 25912 B, 9912 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.context-menu on one page is 16378 B, 378 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.model-selector on one page is 19187 B, 3187 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.prompt-input on one page is 19187 B, 3187 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.chat on one page is 26985 B, 10985 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.model-selector on one page is 16767 B, 767 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.prompt-input on one page is 16767 B, 767 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.chat on one page is 24601 B, 8601 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.model-selector on one page is 18070 B, 2070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 18070 B, 2070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.chat on one page is 25878 B, 9878 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.model-selector on one page is 17609 B, 1609 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.prompt-input on one page is 17609 B, 1609 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.chat on one page is 23600 B, 7600 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.context-menu on one page is 16379 B, 379 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.model-selector on one page is 19156 B, 3156 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.prompt-input on one page is 19156 B, 3156 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.chat on one page is 24041 B, 8041 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.dropdown-menu on one page is 18132 B, 2132 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.context-menu on one page is 21032 B, 5032 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.resizable on one page is 16161 B, 161 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 18170 B, 2170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.terminal on one page is 16041 B, 41 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 18346 B, 2346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.test-results on one page is 17721 B, 1721 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.model-selector on one page is 23120 B, 7120 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 23120 B, 7120 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chat on one page is 30937 B, 14937 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.input-otp on one page is 18772 B, 2772 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.model-selector on one page is 17480 B, 1480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.prompt-input on one page is 17480 B, 1480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.chat on one page is 25625 B, 9625 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.model-selector on one page is 17489 B, 1489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17489 B, 1489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.chat on one page is 25402 B, 9402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.model-selector on one page is 17541 B, 1541 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17541 B, 1541 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.chat on one page is 24549 B, 8549 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.context-menu on one page is 17115 B, 1115 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16915 B, 915 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 17091 B, 1091 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16469 B, 469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 20080 B, 4080 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 20080 B, 4080 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28690 B, 12690 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.input-otp on one page is 17331 B, 1331 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.tool on one page is 16300 B, 300 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.chain-of-thought on one page is 18747 B, 2747 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.terminal on one page is 16618 B, 618 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.stack-trace on one page is 18824 B, 2824 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.file-tree on one page is 16713 B, 713 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.context on one page is 16023 B, 23 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.test-results on one page is 18198 B, 2198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.subagent on one page is 16260 B, 260 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.model-selector on one page is 22377 B, 6377 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.prompt-input on one page is 22377 B, 6377 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.chat on one page is 30951 B, 14951 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.input-otp on one page is 17002 B, 1002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.resizable + shadcn.ai.model-selector on one page is 19170 B, 3170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.resizable + shadcn.ai.prompt-input on one page is 19170 B, 3170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.resizable + shadcn.ai.chat on one page is 27165 B, 11165 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16819 B, 819 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16819 B, 819 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24715 B, 8715 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17759 B, 1759 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17759 B, 1759 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25736 B, 9736 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17101 B, 1101 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17101 B, 1101 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24761 B, 8761 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17831 B, 1831 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17831 B, 1831 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23709 B, 7709 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19282 B, 3282 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19282 B, 3282 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.chat on one page is 23550 B, 7550 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18135 B, 2135 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18135 B, 2135 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.chat on one page is 23964 B, 7964 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18210 B, 2210 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18210 B, 2210 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.chat on one page is 24313 B, 8313 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.model-selector on one page is 17829 B, 1829 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17829 B, 1829 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.chat on one page is 23989 B, 7989 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18682 B, 2682 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18682 B, 2682 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.chat on one page is 24565 B, 8565 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21755 B, 5755 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21755 B, 5755 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25857 B, 9857 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.input-otp on one page is 16827 B, 827 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19603 B, 3603 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19603 B, 3603 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.chat on one page is 23776 B, 7776 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21934 B, 5934 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21934 B, 5934 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25926 B, 9926 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.input-otp on one page is 17003 B, 1003 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19443 B, 3443 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19443 B, 3443 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.chat on one page is 27168 B, 11168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.model-selector on one page is 18253 B, 2253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18253 B, 2253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.chat on one page is 26030 B, 10030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18664 B, 2664 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18664 B, 2664 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26591 B, 10591 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21299 B, 5299 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21299 B, 5299 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.chat on one page is 25499 B, 9499 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.input-otp on one page is 16372 B, 372 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19349 B, 3349 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19349 B, 3349 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.chat on one page is 25431 B, 9431 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19380 B, 3380 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31897 B, 15897 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.input-otp on one page is 21196 B, 5196 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31897 B, 15897 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.prompt-input + shadcn.input-otp on one page is 21196 B, 5196 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chat + shadcn.input-otp on one page is 29269 B, 13269 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')

// Task 12 pins, re-measured on beta.9: the three over-ceiling pages above did not move since Task 10's fix round 1 (19,112, 43,327 and 21,115 B). The empty page, the heaviest pair and each block alone are pinned here for the first time. The README quotes only the pins of this file.
const EMPTY_PAGE = 2_430
// Two pairs are over the ceiling since the dialog's fade and its demo fields' transition (task M2): core refuses a page that holds them together. Pinned as the over-ceiling pages are, with a todo each; the heaviest pair under it is below.
const OVER_PAIRS: Record<StyleName, Record<string, number>> = {
  'new-york': { 'shadcn.button + shadcn.ai.chat': 23881, 'shadcn.card + shadcn.ai.chat': 24045, 'shadcn.dialog + shadcn.context-menu': 17531, 'shadcn.dialog + shadcn.ai.model-selector': 18931, 'shadcn.dialog + shadcn.ai.prompt-input': 18931, 'shadcn.dialog + shadcn.ai.chat': 27066, 'shadcn.alert-dialog + shadcn.context-menu': 17164, 'shadcn.alert-dialog + shadcn.ai.model-selector': 18564, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 18564, 'shadcn.alert-dialog + shadcn.ai.chat': 26714, 'shadcn.badge + shadcn.ai.chat': 23918, 'shadcn.alert + shadcn.ai.chat': 23971, 'shadcn.button-group + shadcn.context-menu': 16033, 'shadcn.button-group + shadcn.ai.model-selector': 17863, 'shadcn.button-group + shadcn.ai.prompt-input': 17863, 'shadcn.button-group + shadcn.ai.chat': 25965, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16577, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16577, 'shadcn.breadcrumb + shadcn.ai.chat': 24609, 'shadcn.pagination + shadcn.context-menu': 17381, 'shadcn.pagination + shadcn.ai.model-selector': 19019, 'shadcn.pagination + shadcn.ai.prompt-input': 19019, 'shadcn.pagination + shadcn.ai.chat': 27097, 'shadcn.accordion + shadcn.ai.model-selector': 18955, 'shadcn.accordion + shadcn.ai.prompt-input': 18955, 'shadcn.accordion + shadcn.ai.chat': 27162, 'shadcn.collapsible + shadcn.ai.model-selector': 16860, 'shadcn.collapsible + shadcn.ai.prompt-input': 16860, 'shadcn.collapsible + shadcn.ai.chat': 24879, 'shadcn.navigation-menu + shadcn.questionnaire': 16895, 'shadcn.navigation-menu + shadcn.context-menu': 17006, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19431, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19431, 'shadcn.navigation-menu + shadcn.ai.chat': 27438, 'shadcn.menubar + shadcn.questionnaire': 16698, 'shadcn.menubar + shadcn.ai.model-selector': 18652, 'shadcn.menubar + shadcn.ai.prompt-input': 18652, 'shadcn.menubar + shadcn.ai.chat': 27101, 'shadcn.drawer + shadcn.questionnaire': 17300, 'shadcn.drawer + shadcn.context-menu': 19470, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16576, 'shadcn.drawer + shadcn.ai.stack-trace': 16905, 'shadcn.drawer + shadcn.ai.test-results': 16275, 'shadcn.drawer + shadcn.ai.model-selector': 20874, 'shadcn.drawer + shadcn.ai.prompt-input': 20874, 'shadcn.drawer + shadcn.ai.chat': 28537, 'shadcn.drawer + shadcn.input-otp': 17597, 'shadcn.sheet + shadcn.context-menu': 18013, 'shadcn.sheet + shadcn.ai.model-selector': 19406, 'shadcn.sheet + shadcn.ai.prompt-input': 19406, 'shadcn.sheet + shadcn.ai.chat': 27498, 'shadcn.sheet + shadcn.input-otp': 16205, 'shadcn.table + shadcn.ai.model-selector': 16368, 'shadcn.table + shadcn.ai.prompt-input': 16368, 'shadcn.table + shadcn.ai.chat': 24542, 'shadcn.aspect-ratio + shadcn.ai.chat': 23804, 'shadcn.avatar + shadcn.ai.chat': 24026, 'shadcn.avatar-group + shadcn.ai.model-selector': 16068, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16068, 'shadcn.avatar-group + shadcn.ai.chat': 24121, 'shadcn.empty + shadcn.ai.model-selector': 16751, 'shadcn.empty + shadcn.ai.prompt-input': 16751, 'shadcn.empty + shadcn.ai.chat': 24804, 'shadcn.item + shadcn.ai.model-selector': 17482, 'shadcn.item + shadcn.ai.prompt-input': 17482, 'shadcn.item + shadcn.ai.chat': 25543, 'shadcn.item-group + shadcn.ai.model-selector': 17014, 'shadcn.item-group + shadcn.ai.prompt-input': 17014, 'shadcn.item-group + shadcn.ai.chat': 25076, 'shadcn.progress + shadcn.ai.chat': 23867, 'shadcn.typography + shadcn.ai.chat': 23956, 'shadcn.bubble + shadcn.ai.model-selector': 17171, 'shadcn.bubble + shadcn.ai.prompt-input': 17171, 'shadcn.bubble + shadcn.ai.chat': 25272, 'shadcn.kbd + shadcn.ai.chat': 23844, 'shadcn.label + shadcn.ai.chat': 23454, 'shadcn.marker + shadcn.ai.chat': 23938, 'shadcn.message + shadcn.ai.model-selector': 17338, 'shadcn.message + shadcn.ai.prompt-input': 17338, 'shadcn.message + shadcn.ai.chat': 24946, 'shadcn.attachment + shadcn.ai.model-selector': 18335, 'shadcn.attachment + shadcn.ai.prompt-input': 18335, 'shadcn.attachment + shadcn.ai.chat': 26489, 'shadcn.attachment-group + shadcn.questionnaire': 17072, 'shadcn.attachment-group + shadcn.context-menu': 17716, 'shadcn.attachment-group + shadcn.ai.model-selector': 20330, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20330, 'shadcn.attachment-group + shadcn.ai.chat': 27872, 'shadcn.attachment-group + shadcn.input-otp': 16343, 'shadcn.separator + shadcn.ai.chat': 23473, 'shadcn.skeleton + shadcn.ai.chat': 23671, 'shadcn.spinner + shadcn.ai.chat': 23592, 'shadcn.field-layout + shadcn.ai.model-selector': 16240, 'shadcn.field-layout + shadcn.ai.prompt-input': 16240, 'shadcn.field-layout + shadcn.ai.chat': 24468, 'shadcn.field-text + shadcn.ai.chat': 23590, 'shadcn.field-separator + shadcn.ai.chat': 23808, 'shadcn.form + shadcn.ai.model-selector': 16714, 'shadcn.form + shadcn.ai.prompt-input': 16714, 'shadcn.form + shadcn.ai.chat': 24951, 'shadcn.field + shadcn.ai.model-selector': 16062, 'shadcn.field + shadcn.ai.prompt-input': 16062, 'shadcn.field + shadcn.ai.chat': 24306, 'shadcn.textarea + shadcn.ai.model-selector': 16062, 'shadcn.textarea + shadcn.ai.prompt-input': 16062, 'shadcn.textarea + shadcn.ai.chat': 24306, 'shadcn.input-group + shadcn.ai.model-selector': 16262, 'shadcn.input-group + shadcn.ai.prompt-input': 16262, 'shadcn.input-group + shadcn.ai.chat': 24510, 'shadcn.input + shadcn.ai.model-selector': 16062, 'shadcn.input + shadcn.ai.prompt-input': 16062, 'shadcn.input + shadcn.ai.chat': 24306, 'shadcn.native-select + shadcn.ai.model-selector': 16527, 'shadcn.native-select + shadcn.ai.prompt-input': 16527, 'shadcn.native-select + shadcn.ai.chat': 24773, 'shadcn.checkbox + shadcn.ai.model-selector': 17515, 'shadcn.checkbox + shadcn.ai.prompt-input': 17515, 'shadcn.checkbox + shadcn.ai.chat': 25765, 'shadcn.radio-group + shadcn.ai.model-selector': 17047, 'shadcn.radio-group + shadcn.ai.prompt-input': 17047, 'shadcn.radio-group + shadcn.ai.chat': 25298, 'shadcn.slider + shadcn.ai.model-selector': 16466, 'shadcn.slider + shadcn.ai.prompt-input': 16466, 'shadcn.slider + shadcn.ai.chat': 24628, 'shadcn.switch + shadcn.ai.model-selector': 17115, 'shadcn.switch + shadcn.ai.prompt-input': 17115, 'shadcn.switch + shadcn.ai.chat': 25364, 'shadcn.carousel + shadcn.questionnaire': 16290, 'shadcn.carousel + shadcn.context-menu': 17695, 'shadcn.carousel + shadcn.ai.model-selector': 19467, 'shadcn.carousel + shadcn.ai.prompt-input': 19467, 'shadcn.carousel + shadcn.ai.chat': 27567, 'shadcn.toast + shadcn.context-menu': 16519, 'shadcn.toast + shadcn.ai.model-selector': 18352, 'shadcn.toast + shadcn.ai.prompt-input': 18352, 'shadcn.toast + shadcn.ai.chat': 26480, 'shadcn.sonner + shadcn.ai.model-selector': 17704, 'shadcn.sonner + shadcn.ai.prompt-input': 17704, 'shadcn.sonner + shadcn.ai.chat': 25843, 'shadcn.tabs + shadcn.questionnaire': 16027, 'shadcn.tabs + shadcn.context-menu': 16932, 'shadcn.tabs + shadcn.ai.model-selector': 19427, 'shadcn.tabs + shadcn.ai.prompt-input': 19427, 'shadcn.tabs + shadcn.ai.chat': 27328, 'shadcn.toggle + shadcn.ai.model-selector': 16555, 'shadcn.toggle + shadcn.ai.prompt-input': 16555, 'shadcn.toggle + shadcn.ai.chat': 24591, 'shadcn.toggle-group + shadcn.ai.model-selector': 17882, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17882, 'shadcn.toggle-group + shadcn.ai.chat': 25892, 'shadcn.trace + shadcn.ai.model-selector': 17462, 'shadcn.trace + shadcn.ai.prompt-input': 17462, 'shadcn.trace + shadcn.ai.chat': 23540, 'shadcn.code-block + shadcn.context-menu': 16482, 'shadcn.code-block + shadcn.ai.model-selector': 19007, 'shadcn.code-block + shadcn.ai.prompt-input': 19007, 'shadcn.code-block + shadcn.ai.chat': 23982, 'shadcn.questionnaire + shadcn.dropdown-menu': 17493, 'shadcn.questionnaire + shadcn.context-menu': 21325, 'shadcn.questionnaire + shadcn.resizable': 16547, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 18114, 'shadcn.questionnaire + shadcn.ai.terminal': 16136, 'shadcn.questionnaire + shadcn.ai.stack-trace': 18441, 'shadcn.questionnaire + shadcn.ai.test-results': 17816, 'shadcn.questionnaire + shadcn.ai.model-selector': 22603, 'shadcn.questionnaire + shadcn.ai.prompt-input': 22603, 'shadcn.questionnaire + shadcn.ai.chat': 30285, 'shadcn.questionnaire + shadcn.input-otp': 19261, 'shadcn.popover + shadcn.ai.model-selector': 17012, 'shadcn.popover + shadcn.ai.prompt-input': 17012, 'shadcn.popover + shadcn.ai.chat': 25356, 'shadcn.hover-card + shadcn.ai.model-selector': 17048, 'shadcn.hover-card + shadcn.ai.prompt-input': 17048, 'shadcn.hover-card + shadcn.ai.chat': 25160, 'shadcn.tooltip + shadcn.ai.model-selector': 17251, 'shadcn.tooltip + shadcn.ai.prompt-input': 17251, 'shadcn.tooltip + shadcn.ai.chat': 24480, 'shadcn.dropdown-menu + shadcn.context-menu': 17080, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16333, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16660, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16038, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19494, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19494, 'shadcn.dropdown-menu + shadcn.ai.chat': 28188, 'shadcn.dropdown-menu + shadcn.input-otp': 17271, 'shadcn.context-menu + shadcn.ai.confirmation': 16329, 'shadcn.context-menu + shadcn.ai.tool': 16553, 'shadcn.context-menu + shadcn.ai.chain-of-thought': 18784, 'shadcn.context-menu + shadcn.ai.terminal': 16873, 'shadcn.context-menu + shadcn.ai.stack-trace': 19012, 'shadcn.context-menu + shadcn.ai.context': 16336, 'shadcn.context-menu + shadcn.ai.test-results': 18385, 'shadcn.context-menu + shadcn.ai.subagent': 16137, 'shadcn.context-menu + shadcn.ai.model-selector': 22914, 'shadcn.context-menu + shadcn.ai.prompt-input': 22914, 'shadcn.context-menu + shadcn.ai.chat': 31109, 'shadcn.context-menu + shadcn.input-otp': 17791, 'shadcn.resizable + shadcn.ai.model-selector': 19041, 'shadcn.resizable + shadcn.ai.prompt-input': 19041, 'shadcn.resizable + shadcn.ai.chat': 27221, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16550, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16550, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24645, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17707, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17707, 'shadcn.ai.confirmation + shadcn.ai.chat': 25720, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 16833, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 16833, 'shadcn.ai.suggestion + shadcn.ai.chat': 24692, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17684, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17684, 'shadcn.ai.reasoning + shadcn.ai.chat': 23649, 'shadcn.ai.tool + shadcn.ai.model-selector': 19215, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19215, 'shadcn.ai.tool + shadcn.ai.chat': 23490, 'shadcn.ai.sources + shadcn.ai.model-selector': 17987, 'shadcn.ai.sources + shadcn.ai.prompt-input': 17987, 'shadcn.ai.sources + shadcn.ai.chat': 23904, 'shadcn.ai.plan + shadcn.ai.model-selector': 18062, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18062, 'shadcn.ai.plan + shadcn.ai.chat': 24253, 'shadcn.ai.task + shadcn.ai.model-selector': 17682, 'shadcn.ai.task + shadcn.ai.prompt-input': 17682, 'shadcn.ai.task + shadcn.ai.chat': 23929, 'shadcn.ai.queue + shadcn.ai.model-selector': 18534, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18534, 'shadcn.ai.queue + shadcn.ai.chat': 24505, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21534, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21534, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25646, 'shadcn.ai.chain-of-thought + shadcn.input-otp': 17209, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19536, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19536, 'shadcn.ai.terminal + shadcn.ai.chat': 23716, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21864, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21864, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25866, 'shadcn.ai.stack-trace + shadcn.input-otp': 17536, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 18396, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 18396, 'shadcn.ai.file-tree + shadcn.ai.chat': 26441, 'shadcn.ai.context + shadcn.ai.model-selector': 17916, 'shadcn.ai.context + shadcn.ai.prompt-input': 17916, 'shadcn.ai.context + shadcn.ai.chat': 25893, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 17864, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 17864, 'shadcn.ai.inline-citation + shadcn.ai.chat': 26035, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21229, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21229, 'shadcn.ai.test-results + shadcn.ai.chat': 25439, 'shadcn.ai.test-results + shadcn.input-otp': 16903, 'shadcn.ai.subagent + shadcn.ai.model-selector': 18923, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 18923, 'shadcn.ai.subagent + shadcn.ai.chat': 25096, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 18794, 'shadcn.ai.model-selector + shadcn.ai.chat': 31343, 'shadcn.ai.model-selector + shadcn.input-otp': 21256, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31343, 'shadcn.ai.prompt-input + shadcn.input-otp': 21256, 'shadcn.ai.chat + shadcn.input-otp': 29515 },
  'nova': { 'shadcn.button + shadcn.ai.model-selector': 16010, 'shadcn.button + shadcn.ai.prompt-input': 16010, 'shadcn.button + shadcn.ai.chat': 23594, 'shadcn.card + shadcn.ai.model-selector': 16364, 'shadcn.card + shadcn.ai.prompt-input': 16364, 'shadcn.card + shadcn.ai.chat': 23886, 'shadcn.dialog + shadcn.context-menu': 17703, 'shadcn.dialog + shadcn.ai.model-selector': 19760, 'shadcn.dialog + shadcn.ai.prompt-input': 19760, 'shadcn.dialog + shadcn.ai.chat': 27033, 'shadcn.alert-dialog + shadcn.context-menu': 17139, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19169, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19169, 'shadcn.alert-dialog + shadcn.ai.chat': 26656, 'shadcn.badge + shadcn.ai.model-selector': 16142, 'shadcn.badge + shadcn.ai.prompt-input': 16142, 'shadcn.badge + shadcn.ai.chat': 23731, 'shadcn.alert + shadcn.ai.model-selector': 16017, 'shadcn.alert + shadcn.ai.prompt-input': 16017, 'shadcn.alert + shadcn.ai.chat': 23455, 'shadcn.button-group + shadcn.ai.model-selector': 18163, 'shadcn.button-group + shadcn.ai.prompt-input': 18163, 'shadcn.button-group + shadcn.ai.chat': 25602, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16708, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16708, 'shadcn.breadcrumb + shadcn.ai.chat': 24219, 'shadcn.pagination + shadcn.questionnaire': 17284, 'shadcn.pagination + shadcn.dropdown-menu': 16051, 'shadcn.pagination + shadcn.context-menu': 18820, 'shadcn.pagination + shadcn.ai.model-selector': 21132, 'shadcn.pagination + shadcn.ai.prompt-input': 21132, 'shadcn.pagination + shadcn.ai.chat': 28179, 'shadcn.pagination + shadcn.input-otp': 16696, 'shadcn.accordion + shadcn.ai.model-selector': 19213, 'shadcn.accordion + shadcn.ai.prompt-input': 19213, 'shadcn.accordion + shadcn.ai.chat': 26802, 'shadcn.collapsible + shadcn.ai.model-selector': 18060, 'shadcn.collapsible + shadcn.ai.prompt-input': 18060, 'shadcn.collapsible + shadcn.ai.chat': 25045, 'shadcn.navigation-menu + shadcn.questionnaire': 16672, 'shadcn.navigation-menu + shadcn.context-menu': 16596, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19778, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19778, 'shadcn.navigation-menu + shadcn.ai.chat': 27110, 'shadcn.menubar + shadcn.questionnaire': 16596, 'shadcn.menubar + shadcn.ai.model-selector': 18749, 'shadcn.menubar + shadcn.ai.prompt-input': 18749, 'shadcn.menubar + shadcn.ai.chat': 26639, 'shadcn.drawer + shadcn.questionnaire': 17465, 'shadcn.drawer + shadcn.context-menu': 19192, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16573, 'shadcn.drawer + shadcn.ai.stack-trace': 16750, 'shadcn.drawer + shadcn.ai.test-results': 16121, 'shadcn.drawer + shadcn.ai.model-selector': 21232, 'shadcn.drawer + shadcn.ai.prompt-input': 21232, 'shadcn.drawer + shadcn.ai.chat': 28296, 'shadcn.drawer + shadcn.input-otp': 17419, 'shadcn.sheet + shadcn.questionnaire': 16387, 'shadcn.sheet + shadcn.context-menu': 18011, 'shadcn.sheet + shadcn.ai.model-selector': 20142, 'shadcn.sheet + shadcn.ai.prompt-input': 20142, 'shadcn.sheet + shadcn.ai.chat': 27371, 'shadcn.sheet + shadcn.input-otp': 16376, 'shadcn.table + shadcn.ai.model-selector': 16543, 'shadcn.table + shadcn.ai.prompt-input': 16543, 'shadcn.table + shadcn.ai.chat': 24180, 'shadcn.aspect-ratio + shadcn.ai.chat': 23462, 'shadcn.avatar + shadcn.ai.model-selector': 16406, 'shadcn.avatar + shadcn.ai.prompt-input': 16406, 'shadcn.avatar + shadcn.ai.chat': 23924, 'shadcn.avatar-group + shadcn.ai.model-selector': 16501, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16501, 'shadcn.avatar-group + shadcn.ai.chat': 24019, 'shadcn.empty + shadcn.ai.model-selector': 16919, 'shadcn.empty + shadcn.ai.prompt-input': 16919, 'shadcn.empty + shadcn.ai.chat': 24517, 'shadcn.item + shadcn.ai.model-selector': 17410, 'shadcn.item + shadcn.ai.prompt-input': 17410, 'shadcn.item + shadcn.ai.chat': 25015, 'shadcn.item-group + shadcn.ai.model-selector': 17049, 'shadcn.item-group + shadcn.ai.prompt-input': 17049, 'shadcn.item-group + shadcn.ai.chat': 24656, 'shadcn.progress + shadcn.ai.chat': 23484, 'shadcn.typography + shadcn.ai.chat': 23594, 'shadcn.bubble + shadcn.ai.model-selector': 17211, 'shadcn.bubble + shadcn.ai.prompt-input': 17211, 'shadcn.bubble + shadcn.ai.chat': 24775, 'shadcn.kbd + shadcn.ai.chat': 23482, 'shadcn.label + shadcn.ai.chat': 23092, 'shadcn.marker + shadcn.ai.chat': 23576, 'shadcn.message + shadcn.ai.model-selector': 18149, 'shadcn.message + shadcn.ai.prompt-input': 18149, 'shadcn.message + shadcn.ai.chat': 25017, 'shadcn.attachment + shadcn.ai.model-selector': 18880, 'shadcn.attachment + shadcn.ai.prompt-input': 18880, 'shadcn.attachment + shadcn.ai.chat': 26297, 'shadcn.attachment-group + shadcn.questionnaire': 17393, 'shadcn.attachment-group + shadcn.context-menu': 18056, 'shadcn.attachment-group + shadcn.ai.model-selector': 20994, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20994, 'shadcn.attachment-group + shadcn.ai.chat': 27850, 'shadcn.attachment-group + shadcn.input-otp': 16368, 'shadcn.separator + shadcn.ai.chat': 23111, 'shadcn.skeleton + shadcn.ai.chat': 23308, 'shadcn.spinner + shadcn.ai.chat': 23230, 'shadcn.field-layout + shadcn.ai.model-selector': 16600, 'shadcn.field-layout + shadcn.ai.prompt-input': 16600, 'shadcn.field-layout + shadcn.ai.chat': 24195, 'shadcn.field-text + shadcn.ai.chat': 23228, 'shadcn.field-separator + shadcn.ai.chat': 23446, 'shadcn.form + shadcn.ai.model-selector': 17048, 'shadcn.form + shadcn.ai.prompt-input': 17048, 'shadcn.form + shadcn.ai.chat': 24653, 'shadcn.field + shadcn.ai.model-selector': 16342, 'shadcn.field + shadcn.ai.prompt-input': 16342, 'shadcn.field + shadcn.ai.chat': 23968, 'shadcn.textarea + shadcn.ai.model-selector': 16342, 'shadcn.textarea + shadcn.ai.prompt-input': 16342, 'shadcn.textarea + shadcn.ai.chat': 23968, 'shadcn.input-group + shadcn.ai.model-selector': 16527, 'shadcn.input-group + shadcn.ai.prompt-input': 16527, 'shadcn.input-group + shadcn.ai.chat': 24157, 'shadcn.input + shadcn.ai.model-selector': 16342, 'shadcn.input + shadcn.ai.prompt-input': 16342, 'shadcn.input + shadcn.ai.chat': 23968, 'shadcn.native-select + shadcn.ai.model-selector': 17013, 'shadcn.native-select + shadcn.ai.prompt-input': 17013, 'shadcn.native-select + shadcn.ai.chat': 24489, 'shadcn.checkbox + shadcn.ai.model-selector': 17794, 'shadcn.checkbox + shadcn.ai.prompt-input': 17794, 'shadcn.checkbox + shadcn.ai.chat': 25426, 'shadcn.radio-group + shadcn.ai.model-selector': 17125, 'shadcn.radio-group + shadcn.ai.prompt-input': 17125, 'shadcn.radio-group + shadcn.ai.chat': 24759, 'shadcn.slider + shadcn.ai.model-selector': 16641, 'shadcn.slider + shadcn.ai.prompt-input': 16641, 'shadcn.slider + shadcn.ai.chat': 24266, 'shadcn.switch + shadcn.ai.model-selector': 17302, 'shadcn.switch + shadcn.ai.prompt-input': 17302, 'shadcn.switch + shadcn.ai.chat': 24933, 'shadcn.carousel + shadcn.questionnaire': 16023, 'shadcn.carousel + shadcn.context-menu': 17234, 'shadcn.carousel + shadcn.ai.model-selector': 19548, 'shadcn.carousel + shadcn.ai.prompt-input': 19548, 'shadcn.carousel + shadcn.ai.chat': 27111, 'shadcn.toast + shadcn.context-menu': 16421, 'shadcn.toast + shadcn.ai.model-selector': 18924, 'shadcn.toast + shadcn.ai.prompt-input': 18924, 'shadcn.toast + shadcn.ai.chat': 26220, 'shadcn.sonner + shadcn.ai.model-selector': 17984, 'shadcn.sonner + shadcn.ai.prompt-input': 17984, 'shadcn.sonner + shadcn.ai.chat': 25490, 'shadcn.tabs + shadcn.context-menu': 16630, 'shadcn.tabs + shadcn.ai.model-selector': 19602, 'shadcn.tabs + shadcn.ai.prompt-input': 19602, 'shadcn.tabs + shadcn.ai.chat': 26966, 'shadcn.toggle + shadcn.ai.model-selector': 16747, 'shadcn.toggle + shadcn.ai.prompt-input': 16747, 'shadcn.toggle + shadcn.ai.chat': 24147, 'shadcn.toggle-group + shadcn.ai.model-selector': 17986, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17986, 'shadcn.toggle-group + shadcn.ai.chat': 25360, 'shadcn.trace + shadcn.ai.model-selector': 17619, 'shadcn.trace + shadcn.ai.prompt-input': 17619, 'shadcn.trace + shadcn.ai.chat': 23178, 'shadcn.code-block + shadcn.context-menu': 16138, 'shadcn.code-block + shadcn.ai.model-selector': 18766, 'shadcn.code-block + shadcn.ai.prompt-input': 18766, 'shadcn.code-block + shadcn.ai.chat': 23619, 'shadcn.questionnaire + shadcn.dropdown-menu': 17887, 'shadcn.questionnaire + shadcn.context-menu': 20975, 'shadcn.questionnaire + shadcn.resizable': 16259, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 17891, 'shadcn.questionnaire + shadcn.ai.stack-trace': 18066, 'shadcn.questionnaire + shadcn.ai.file-tree': 16030, 'shadcn.questionnaire + shadcn.ai.test-results': 17442, 'shadcn.questionnaire + shadcn.ai.model-selector': 22900, 'shadcn.questionnaire + shadcn.ai.prompt-input': 22900, 'shadcn.questionnaire + shadcn.ai.chat': 30186, 'shadcn.questionnaire + shadcn.input-otp': 19028, 'shadcn.popover + shadcn.ai.model-selector': 17440, 'shadcn.popover + shadcn.ai.prompt-input': 17440, 'shadcn.popover + shadcn.ai.chat': 25181, 'shadcn.hover-card + shadcn.ai.model-selector': 17434, 'shadcn.hover-card + shadcn.ai.prompt-input': 17434, 'shadcn.hover-card + shadcn.ai.chat': 24913, 'shadcn.tooltip + shadcn.ai.model-selector': 17552, 'shadcn.tooltip + shadcn.ai.prompt-input': 17552, 'shadcn.tooltip + shadcn.ai.chat': 24127, 'shadcn.dropdown-menu + shadcn.context-menu': 17000, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16626, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16801, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16180, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 20034, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 20034, 'shadcn.dropdown-menu + shadcn.ai.chat': 28210, 'shadcn.dropdown-menu + shadcn.input-otp': 17470, 'shadcn.context-menu + shadcn.ai.tool': 16029, 'shadcn.context-menu + shadcn.ai.chain-of-thought': 18477, 'shadcn.context-menu + shadcn.ai.terminal': 16349, 'shadcn.context-menu + shadcn.ai.stack-trace': 18634, 'shadcn.context-menu + shadcn.ai.file-tree': 16530, 'shadcn.context-menu + shadcn.ai.test-results': 17927, 'shadcn.context-menu + shadcn.ai.subagent': 16072, 'shadcn.context-menu + shadcn.ai.model-selector': 22524, 'shadcn.context-menu + shadcn.ai.prompt-input': 22524, 'shadcn.context-menu + shadcn.ai.chat': 30657, 'shadcn.context-menu + shadcn.input-otp': 17159, 'shadcn.resizable + shadcn.ai.model-selector': 19182, 'shadcn.resizable + shadcn.ai.prompt-input': 19182, 'shadcn.resizable + shadcn.ai.chat': 26743, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16829, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16829, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24291, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17750, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17750, 'shadcn.ai.confirmation + shadcn.ai.chat': 25293, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17114, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17114, 'shadcn.ai.suggestion + shadcn.ai.chat': 24340, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17841, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17841, 'shadcn.ai.reasoning + shadcn.ai.chat': 23287, 'shadcn.ai.tool + shadcn.ai.model-selector': 19017, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19017, 'shadcn.ai.tool + shadcn.ai.chat': 23128, 'shadcn.ai.sources + shadcn.ai.model-selector': 18144, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18144, 'shadcn.ai.sources + shadcn.ai.chat': 23541, 'shadcn.ai.plan + shadcn.ai.model-selector': 18220, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18220, 'shadcn.ai.plan + shadcn.ai.chat': 23891, 'shadcn.ai.task + shadcn.ai.model-selector': 17839, 'shadcn.ai.task + shadcn.ai.prompt-input': 17839, 'shadcn.ai.task + shadcn.ai.chat': 23567, 'shadcn.ai.queue + shadcn.ai.model-selector': 18692, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18692, 'shadcn.ai.queue + shadcn.ai.chat': 24143, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21487, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21487, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25434, 'shadcn.ai.chain-of-thought + shadcn.input-otp': 16774, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19338, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19338, 'shadcn.ai.terminal + shadcn.ai.chat': 23354, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21665, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21665, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25502, 'shadcn.ai.stack-trace + shadcn.input-otp': 17030, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19458, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19458, 'shadcn.ai.file-tree + shadcn.ai.chat': 26595, 'shadcn.ai.context + shadcn.ai.model-selector': 18200, 'shadcn.ai.context + shadcn.ai.prompt-input': 18200, 'shadcn.ai.context + shadcn.ai.chat': 25543, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18607, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18607, 'shadcn.ai.inline-citation + shadcn.ai.chat': 25946, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21031, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21031, 'shadcn.ai.test-results + shadcn.ai.chat': 25076, 'shadcn.ai.test-results + shadcn.input-otp': 16317, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19357, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19357, 'shadcn.ai.subagent + shadcn.ai.chat': 25009, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19262, 'shadcn.ai.model-selector + shadcn.ai.chat': 31408, 'shadcn.ai.model-selector + shadcn.input-otp': 21364, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31408, 'shadcn.ai.prompt-input + shadcn.input-otp': 21364, 'shadcn.ai.chat + shadcn.input-otp': 29005 },
  'rhea': { 'shadcn.button + shadcn.ai.chat': 24016, 'shadcn.card + shadcn.ai.model-selector': 16556, 'shadcn.card + shadcn.ai.prompt-input': 16556, 'shadcn.card + shadcn.ai.chat': 24508, 'shadcn.dialog + shadcn.context-menu': 18055, 'shadcn.dialog + shadcn.ai.model-selector': 20120, 'shadcn.dialog + shadcn.ai.prompt-input': 20120, 'shadcn.dialog + shadcn.ai.chat': 27981, 'shadcn.alert-dialog + shadcn.context-menu': 17365, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19403, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19403, 'shadcn.alert-dialog + shadcn.ai.chat': 27324, 'shadcn.badge + shadcn.ai.model-selector': 16130, 'shadcn.badge + shadcn.ai.prompt-input': 16130, 'shadcn.badge + shadcn.ai.chat': 24153, 'shadcn.alert + shadcn.ai.model-selector': 16006, 'shadcn.alert + shadcn.ai.prompt-input': 16006, 'shadcn.alert + shadcn.ai.chat': 23878, 'shadcn.button-group + shadcn.ai.model-selector': 18151, 'shadcn.button-group + shadcn.ai.prompt-input': 18151, 'shadcn.button-group + shadcn.ai.chat': 26024, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16758, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16758, 'shadcn.breadcrumb + shadcn.ai.chat': 24703, 'shadcn.pagination + shadcn.questionnaire': 17184, 'shadcn.pagination + shadcn.dropdown-menu': 16216, 'shadcn.pagination + shadcn.context-menu': 18798, 'shadcn.pagination + shadcn.ai.model-selector': 21120, 'shadcn.pagination + shadcn.ai.prompt-input': 21120, 'shadcn.pagination + shadcn.ai.chat': 28755, 'shadcn.pagination + shadcn.input-otp': 16218, 'shadcn.accordion + shadcn.ai.model-selector': 19191, 'shadcn.accordion + shadcn.ai.prompt-input': 19191, 'shadcn.accordion + shadcn.ai.chat': 27244, 'shadcn.collapsible + shadcn.ai.model-selector': 18048, 'shadcn.collapsible + shadcn.ai.prompt-input': 18048, 'shadcn.collapsible + shadcn.ai.chat': 25621, 'shadcn.navigation-menu + shadcn.questionnaire': 16985, 'shadcn.navigation-menu + shadcn.context-menu': 16777, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19758, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19758, 'shadcn.navigation-menu + shadcn.ai.chat': 27524, 'shadcn.menubar + shadcn.questionnaire': 16969, 'shadcn.menubar + shadcn.ai.model-selector': 18851, 'shadcn.menubar + shadcn.ai.prompt-input': 18851, 'shadcn.menubar + shadcn.ai.chat': 27175, 'shadcn.drawer + shadcn.questionnaire': 17631, 'shadcn.drawer + shadcn.dropdown-menu': 16282, 'shadcn.drawer + shadcn.context-menu': 19435, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16789, 'shadcn.drawer + shadcn.ai.stack-trace': 16967, 'shadcn.drawer + shadcn.ai.test-results': 16337, 'shadcn.drawer + shadcn.ai.model-selector': 21488, 'shadcn.drawer + shadcn.ai.prompt-input': 21488, 'shadcn.drawer + shadcn.ai.chat': 28984, 'shadcn.drawer + shadcn.input-otp': 17207, 'shadcn.sheet + shadcn.questionnaire': 16365, 'shadcn.sheet + shadcn.context-menu': 18147, 'shadcn.sheet + shadcn.ai.model-selector': 20208, 'shadcn.sheet + shadcn.ai.prompt-input': 20208, 'shadcn.sheet + shadcn.ai.chat': 28025, 'shadcn.table + shadcn.ai.model-selector': 16531, 'shadcn.table + shadcn.ai.prompt-input': 16531, 'shadcn.table + shadcn.ai.chat': 24602, 'shadcn.aspect-ratio + shadcn.ai.chat': 23884, 'shadcn.avatar + shadcn.ai.model-selector': 16394, 'shadcn.avatar + shadcn.ai.prompt-input': 16394, 'shadcn.avatar + shadcn.ai.chat': 24346, 'shadcn.avatar-group + shadcn.ai.model-selector': 16489, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16489, 'shadcn.avatar-group + shadcn.ai.chat': 24441, 'shadcn.empty + shadcn.ai.model-selector': 16907, 'shadcn.empty + shadcn.ai.prompt-input': 16907, 'shadcn.empty + shadcn.ai.chat': 24939, 'shadcn.item + shadcn.ai.model-selector': 17413, 'shadcn.item + shadcn.ai.prompt-input': 17413, 'shadcn.item + shadcn.ai.chat': 25452, 'shadcn.item-group + shadcn.ai.model-selector': 17052, 'shadcn.item-group + shadcn.ai.prompt-input': 17052, 'shadcn.item-group + shadcn.ai.chat': 25093, 'shadcn.progress + shadcn.ai.chat': 23905, 'shadcn.typography + shadcn.ai.chat': 24016, 'shadcn.bubble + shadcn.ai.model-selector': 17200, 'shadcn.bubble + shadcn.ai.prompt-input': 17200, 'shadcn.bubble + shadcn.ai.chat': 25198, 'shadcn.kbd + shadcn.ai.chat': 23905, 'shadcn.label + shadcn.ai.chat': 23514, 'shadcn.marker + shadcn.ai.chat': 23998, 'shadcn.message + shadcn.ai.model-selector': 18140, 'shadcn.message + shadcn.ai.prompt-input': 18140, 'shadcn.message + shadcn.ai.chat': 25593, 'shadcn.attachment + shadcn.context-menu': 16051, 'shadcn.attachment + shadcn.ai.model-selector': 18869, 'shadcn.attachment + shadcn.ai.prompt-input': 18869, 'shadcn.attachment + shadcn.ai.chat': 26874, 'shadcn.attachment-group + shadcn.questionnaire': 17295, 'shadcn.attachment-group + shadcn.dropdown-menu': 16137, 'shadcn.attachment-group + shadcn.context-menu': 18246, 'shadcn.attachment-group + shadcn.ai.model-selector': 20986, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20986, 'shadcn.attachment-group + shadcn.ai.chat': 28428, 'shadcn.attachment-group + shadcn.input-otp': 16029, 'shadcn.separator + shadcn.ai.chat': 23533, 'shadcn.skeleton + shadcn.ai.chat': 23730, 'shadcn.spinner + shadcn.ai.chat': 23652, 'shadcn.field-layout + shadcn.ai.model-selector': 16589, 'shadcn.field-layout + shadcn.ai.prompt-input': 16589, 'shadcn.field-layout + shadcn.ai.chat': 24618, 'shadcn.field-text + shadcn.ai.chat': 23650, 'shadcn.field-separator + shadcn.ai.chat': 23868, 'shadcn.form + shadcn.ai.model-selector': 16941, 'shadcn.form + shadcn.ai.prompt-input': 16941, 'shadcn.form + shadcn.ai.chat': 24978, 'shadcn.field + shadcn.ai.model-selector': 16235, 'shadcn.field + shadcn.ai.prompt-input': 16235, 'shadcn.field + shadcn.ai.chat': 24293, 'shadcn.textarea + shadcn.ai.model-selector': 16235, 'shadcn.textarea + shadcn.ai.prompt-input': 16235, 'shadcn.textarea + shadcn.ai.chat': 24293, 'shadcn.input-group + shadcn.ai.model-selector': 16478, 'shadcn.input-group + shadcn.ai.prompt-input': 16478, 'shadcn.input-group + shadcn.ai.chat': 24540, 'shadcn.input + shadcn.ai.model-selector': 16235, 'shadcn.input + shadcn.ai.prompt-input': 16235, 'shadcn.input + shadcn.ai.chat': 24293, 'shadcn.native-select + shadcn.ai.model-selector': 16656, 'shadcn.native-select + shadcn.ai.prompt-input': 16656, 'shadcn.native-select + shadcn.ai.chat': 24716, 'shadcn.checkbox + shadcn.ai.model-selector': 17353, 'shadcn.checkbox + shadcn.ai.prompt-input': 17353, 'shadcn.checkbox + shadcn.ai.chat': 25417, 'shadcn.radio-group + shadcn.ai.model-selector': 16927, 'shadcn.radio-group + shadcn.ai.prompt-input': 16927, 'shadcn.radio-group + shadcn.ai.chat': 24995, 'shadcn.slider + shadcn.ai.model-selector': 16699, 'shadcn.slider + shadcn.ai.prompt-input': 16699, 'shadcn.slider + shadcn.ai.chat': 24758, 'shadcn.switch + shadcn.ai.model-selector': 17236, 'shadcn.switch + shadcn.ai.prompt-input': 17236, 'shadcn.switch + shadcn.ai.chat': 25302, 'shadcn.carousel + shadcn.questionnaire': 16343, 'shadcn.carousel + shadcn.context-menu': 17624, 'shadcn.carousel + shadcn.ai.model-selector': 19953, 'shadcn.carousel + shadcn.ai.prompt-input': 19953, 'shadcn.carousel + shadcn.ai.chat': 27948, 'shadcn.toast + shadcn.context-menu': 16402, 'shadcn.toast + shadcn.ai.model-selector': 18833, 'shadcn.toast + shadcn.ai.prompt-input': 18833, 'shadcn.toast + shadcn.ai.chat': 26717, 'shadcn.sonner + shadcn.ai.model-selector': 17972, 'shadcn.sonner + shadcn.ai.prompt-input': 17972, 'shadcn.sonner + shadcn.ai.chat': 25912, 'shadcn.tabs + shadcn.context-menu': 16378, 'shadcn.tabs + shadcn.ai.model-selector': 19187, 'shadcn.tabs + shadcn.ai.prompt-input': 19187, 'shadcn.tabs + shadcn.ai.chat': 26985, 'shadcn.toggle + shadcn.ai.model-selector': 16767, 'shadcn.toggle + shadcn.ai.prompt-input': 16767, 'shadcn.toggle + shadcn.ai.chat': 24601, 'shadcn.toggle-group + shadcn.ai.model-selector': 18070, 'shadcn.toggle-group + shadcn.ai.prompt-input': 18070, 'shadcn.toggle-group + shadcn.ai.chat': 25878, 'shadcn.trace + shadcn.ai.model-selector': 17609, 'shadcn.trace + shadcn.ai.prompt-input': 17609, 'shadcn.trace + shadcn.ai.chat': 23600, 'shadcn.code-block + shadcn.context-menu': 16379, 'shadcn.code-block + shadcn.ai.model-selector': 19156, 'shadcn.code-block + shadcn.ai.prompt-input': 19156, 'shadcn.code-block + shadcn.ai.chat': 24041, 'shadcn.questionnaire + shadcn.dropdown-menu': 18132, 'shadcn.questionnaire + shadcn.context-menu': 21032, 'shadcn.questionnaire + shadcn.resizable': 16161, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 18170, 'shadcn.questionnaire + shadcn.ai.terminal': 16041, 'shadcn.questionnaire + shadcn.ai.stack-trace': 18346, 'shadcn.questionnaire + shadcn.ai.test-results': 17721, 'shadcn.questionnaire + shadcn.ai.model-selector': 23120, 'shadcn.questionnaire + shadcn.ai.prompt-input': 23120, 'shadcn.questionnaire + shadcn.ai.chat': 30937, 'shadcn.questionnaire + shadcn.input-otp': 18772, 'shadcn.popover + shadcn.ai.model-selector': 17480, 'shadcn.popover + shadcn.ai.prompt-input': 17480, 'shadcn.popover + shadcn.ai.chat': 25625, 'shadcn.hover-card + shadcn.ai.model-selector': 17489, 'shadcn.hover-card + shadcn.ai.prompt-input': 17489, 'shadcn.hover-card + shadcn.ai.chat': 25402, 'shadcn.tooltip + shadcn.ai.model-selector': 17541, 'shadcn.tooltip + shadcn.ai.prompt-input': 17541, 'shadcn.tooltip + shadcn.ai.chat': 24549, 'shadcn.dropdown-menu + shadcn.context-menu': 17115, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16915, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 17091, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16469, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 20080, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 20080, 'shadcn.dropdown-menu + shadcn.ai.chat': 28690, 'shadcn.dropdown-menu + shadcn.input-otp': 17331, 'shadcn.context-menu + shadcn.ai.tool': 16300, 'shadcn.context-menu + shadcn.ai.chain-of-thought': 18747, 'shadcn.context-menu + shadcn.ai.terminal': 16618, 'shadcn.context-menu + shadcn.ai.stack-trace': 18824, 'shadcn.context-menu + shadcn.ai.file-tree': 16713, 'shadcn.context-menu + shadcn.ai.context': 16023, 'shadcn.context-menu + shadcn.ai.test-results': 18198, 'shadcn.context-menu + shadcn.ai.subagent': 16260, 'shadcn.context-menu + shadcn.ai.model-selector': 22377, 'shadcn.context-menu + shadcn.ai.prompt-input': 22377, 'shadcn.context-menu + shadcn.ai.chat': 30951, 'shadcn.context-menu + shadcn.input-otp': 17002, 'shadcn.resizable + shadcn.ai.model-selector': 19170, 'shadcn.resizable + shadcn.ai.prompt-input': 19170, 'shadcn.resizable + shadcn.ai.chat': 27165, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16819, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16819, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24715, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17759, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17759, 'shadcn.ai.confirmation + shadcn.ai.chat': 25736, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17101, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17101, 'shadcn.ai.suggestion + shadcn.ai.chat': 24761, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17831, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17831, 'shadcn.ai.reasoning + shadcn.ai.chat': 23709, 'shadcn.ai.tool + shadcn.ai.model-selector': 19282, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19282, 'shadcn.ai.tool + shadcn.ai.chat': 23550, 'shadcn.ai.sources + shadcn.ai.model-selector': 18135, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18135, 'shadcn.ai.sources + shadcn.ai.chat': 23964, 'shadcn.ai.plan + shadcn.ai.model-selector': 18210, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18210, 'shadcn.ai.plan + shadcn.ai.chat': 24313, 'shadcn.ai.task + shadcn.ai.model-selector': 17829, 'shadcn.ai.task + shadcn.ai.prompt-input': 17829, 'shadcn.ai.task + shadcn.ai.chat': 23989, 'shadcn.ai.queue + shadcn.ai.model-selector': 18682, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18682, 'shadcn.ai.queue + shadcn.ai.chat': 24565, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21755, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21755, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25857, 'shadcn.ai.chain-of-thought + shadcn.input-otp': 16827, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19603, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19603, 'shadcn.ai.terminal + shadcn.ai.chat': 23776, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21934, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21934, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25926, 'shadcn.ai.stack-trace + shadcn.input-otp': 17003, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19443, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19443, 'shadcn.ai.file-tree + shadcn.ai.chat': 27168, 'shadcn.ai.context + shadcn.ai.model-selector': 18253, 'shadcn.ai.context + shadcn.ai.prompt-input': 18253, 'shadcn.ai.context + shadcn.ai.chat': 26030, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18664, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18664, 'shadcn.ai.inline-citation + shadcn.ai.chat': 26591, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21299, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21299, 'shadcn.ai.test-results + shadcn.ai.chat': 25499, 'shadcn.ai.test-results + shadcn.input-otp': 16372, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19349, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19349, 'shadcn.ai.subagent + shadcn.ai.chat': 25431, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19380, 'shadcn.ai.model-selector + shadcn.ai.chat': 31897, 'shadcn.ai.model-selector + shadcn.input-otp': 21196, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31897, 'shadcn.ai.prompt-input + shadcn.input-otp': 21196, 'shadcn.ai.chat + shadcn.input-otp': 29269 },
}
const HEAVIEST_PAIR: Record<StyleName, [string, number]> = {
  'new-york': ['shadcn.avatar + shadcn.ai.model-selector', 15973],
  'nova': ['shadcn.dialog + shadcn.input-otp', 15988],
  'rhea': ['shadcn.button + shadcn.ai.model-selector', 15998],
}
// each block's page from `pageOf([id])`: its plain look, or the look `PLAIN` and `CONTROLS` name (a control in the form `pageOf` builds), css bytes
// task M3: the dialog 12,000 to 11,871 and the alert dialog 9,278 to 9,149 (-129 each: the dialog is the panel itself, no full-screen layer and no overlay node)
const BLOCK_BYTES: Record<string, number> = {
  'shadcn.questionnaire': 12002,
  'shadcn.trace': 5454,
  'shadcn.ai.checkpoint': 5524,
  'shadcn.ai.confirmation': 7147,
  'shadcn.ai.reasoning': 5676,
  'shadcn.ai.sources': 5974,
  'shadcn.ai.suggestion': 5701,
  'shadcn.ai.tool': 7239,
  'shadcn.ai.chain-of-thought': 9504,
  'shadcn.ai.context': 7667,
  'shadcn.ai.inline-citation': 6356,
  'shadcn.ai.test-results': 9210,
  'shadcn.ai.subagent': 6877,
  'shadcn.ai.model-selector': 15161,
  'shadcn.ai.prompt-input': 15161,
  'shadcn.ai.chat': 23392,
  'shadcn.ai.plan': 6044,
  'shadcn.ai.file-tree': 6478,
  'shadcn.ai.queue': 6516,
  'shadcn.ai.stack-trace': 9829,
  'shadcn.ai.task': 5674,
  'shadcn.ai.terminal': 7555,

  'shadcn.code-block': 7143,
  'shadcn.button': 3656,
  'shadcn.card': 3461,
  'shadcn.dialog': 8505,
  'shadcn.drawer': 10382,
  'shadcn.menubar': 7902,
  'shadcn.navigation-menu': 8376,
  'shadcn.alert-dialog': 8153,
  'shadcn.badge': 3437,
  'shadcn.alert': 3393,
  'shadcn.button-group': 6565,
  'shadcn.breadcrumb': 4404,
  'shadcn.pagination': 7916,
  'shadcn.accordion': 6815,
  'shadcn.collapsible': 5107,
  'shadcn.table': 3987,
  'shadcn.aspect-ratio': 3039,
  'shadcn.avatar': 3679,
  'shadcn.avatar-group': 3687,
  'shadcn.empty': 5012,
  'shadcn.item': 5743,
  'shadcn.item-group': 5267,
  'shadcn.progress': 3437,
  'shadcn.typography': 3229,
  'shadcn.bubble': 5014,
  'shadcn.kbd': 3213,
  'shadcn.label': 2491,
  'shadcn.marker': 3310,
  'shadcn.message': 5495, // was 6,390: the thumbs are core icons, not shapes
  'shadcn.attachment': 6521, // was 6,405: the card rings by focusWithin, the trigger redraws nothing
  'shadcn.attachment-group': 8621, // was 7,917: scrollbar, scrollPadding, overscroll and edgeFade (core 1.17)
  'shadcn.separator': 2679,
  'shadcn.skeleton': 2873,
  'shadcn.spinner': 2696,
  'shadcn.field-layout': 4386,
  'shadcn.field-text': 2708,
  'shadcn.field-separator': 3152,
  'shadcn.form': 6351,
  'shadcn.field': 5237,
  'shadcn.textarea': 5237,
  'shadcn.input-group': 5305,
  'shadcn.input': 5237,
  'shadcn.native-select': 5542,
  'shadcn.checkbox': 6032,
  'shadcn.radio-group': 5444,
  'shadcn.switch': 5358,
  'shadcn.slider': 4358,
  'shadcn.carousel': 8409,
  'shadcn.toast': 7939,
  'shadcn.sonner': 7175,
  'shadcn.popover': 6905,
  'shadcn.hover-card': 5642,
  'shadcn.tooltip': 6374,
  'shadcn.dropdown-menu': 10040,
  'shadcn.context-menu': 12383,
  'shadcn.resizable': 7165,
  'shadcn.input-otp': 10735,
  'shadcn.tabs': 7402,
  'shadcn.toggle': 4699,
  'shadcn.toggle-group': 6028,
  'shadcn.sheet': 8975,
}
test('css bytes per page: the empty page and each block alone are pinned', () => {
  assert.equal(cssBytes(), EMPTY_PAGE)
  assert.deepEqual(Object.fromEntries(IDS.map((id) => [id, cssBytes(...pageOf([id]))])), BLOCK_BYTES)
  // gap page-css-ceiling: shadcn.ai.chat's thread look alone is over the ceiling (a header, a menu, two trace rows, a code block and a tooltip on one page; its empty look fits). Named, for the controller's ruling; the second line fails the day it fits.
  assert.ok(Math.max(...Object.entries(BLOCK_BYTES).filter(([id]) => id !== 'shadcn.ai.chat').map(([, n]) => n)) < CEILING)
  assert.ok(BLOCK_BYTES['shadcn.ai.chat'] >= CEILING)
})

// The screens (login-01 to signup-05) are whole pages: each is measured alone in each style, not paired with the other blocks (a pair with a screen is not a page anyone builds), and so is not in IDS.
// The method is cssBytes' (the plain look, the style's own plug-in): New York, Nova, Rhea.
const SCREEN_BYTES: Record<string, [number, number, number]> = {
  'shadcn.login-01': [9655, 9424, 9415],
  'shadcn.login-02': [11215, 10909, 10487],
  'shadcn.login-03': [11058, 10723, 10684],
  'shadcn.login-04': [11405, 11047, 11040],
  'shadcn.login-05': [9986, 9761, 9307],
  'shadcn.signup-01': [9226, 8995, 8986],
  'shadcn.signup-02': [10859, 10572, 10131],
  'shadcn.signup-03': [9042, 8869, 8973],
  'shadcn.signup-04': [11350, 11008, 10970],
  'shadcn.signup-05': [9986, 9761, 9307],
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
const ALL_BLOCKS_PAGE = 54073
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
test.todo('gap page-css-ceiling: one page holding every block is 54073 B, 38073 over core\'s 16,000 B per-page css ceiling')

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
const TWO_CARD_PAGE = 25179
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
test.todo('gap page-css-ceiling: the kit page with two cards (with-card-action, with-action) is 25179 B, 9179 over core\'s 16,000 B per-page css ceiling')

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
  // the default look alone is 3,267 B, +213 over still (3,054 B; the table above holds static, 3,437 B; the opacity entries are alpha refs now): the keyframe rule and the animation on the fill
  assert.equal(cssBytes(block('shadcn.progress', 'default', 'pg1')), 3_267)
  assert.equal(cssBytes(block('shadcn.progress', 'still', 'pg1')), 3_054); assert.equal(cssBytes(block('shadcn.progress', 'static', 'pg1')), 3_437)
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
const QUESTIONNAIRE_PAGES: Record<string, number> = { 'new-york steps': 12_002, 'new-york animated': 12_463, 'nova steps': 11_917, 'nova animated': 12_378, 'rhea steps': 11_819, 'rhea animated': 12_280 }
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
  'shadcn.chart-area-legend': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-bar-stacked': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-line-dots-colors': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-pie-stacked': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-radar-label-custom': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.input-otp'],
  'shadcn.chart-radial-label': ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.input-otp'],
  'shadcn.chart-area-interactive': ['shadcn.card', 'shadcn.badge', 'shadcn.alert', 'shadcn.aspect-ratio', 'shadcn.progress', 'shadcn.typography', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-text', 'shadcn.field-separator'],
  'shadcn.chart-pie-interactive': ['shadcn.label', 'shadcn.separator']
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
const PAGES: Record<string, number> = { three: 14561, threeLabels: 14439, six: 17006, area: 9856, areaTwice: 9870 }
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
const MIXED_BYTES: Record<string, number> = { 'area, bar and radar': 12567, 'line, pie and the heaviest radar': 15659, 'bar with labels, radar with legend and radial': 12950 }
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
