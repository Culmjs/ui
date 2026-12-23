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
const FOUR_AND_BUTTONS = 18782
test('css bytes per page: a card, the dialog, the contact form and 15 buttons is over the ceiling, pinned at its measured size', () => {
  const bytes = cssBytes(block('shadcn.card', 'with-footer', 'c1'), block('shadcn.dialog', 'default', 'd1'), block('shadcn.form', 'contact', 'f1'), ...['default', 'secondary', 'outline', 'ghost', 'destructive'].flatMap((v, i) =>
    ['sm', 'default', 'lg'].map((sz, j) => block('shadcn.button', 'default', `b${i}${j}`, { variant: v, size: sz }))))
  assert.equal(bytes, FOUR_AND_BUTTONS)
  assert.ok(bytes > CEILING)
})
test.todo('gap page-css-ceiling: a card, the dialog, the contact form and 15 buttons on one page is 18782 B, 2782 over core\'s 16,000 B per-page css ceiling')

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
const IDS = ['shadcn.button', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', ...Object.keys(CONTROLS), 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.questionnaire', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.ai.model-selector', 'shadcn.ai.prompt-input', 'shadcn.ai.chat']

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

test.todo('gap page-css-ceiling: new-york: shadcn.button + shadcn.ai.chat on one page is 23115 B, 7115 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.card + shadcn.ai.chat on one page is 23297 B, 7297 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.questionnaire on one page is 16309 B, 309 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.model-selector on one page is 18333 B, 2333 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.prompt-input on one page is 18333 B, 2333 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.chat on one page is 26232 B, 10232 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.questionnaire on one page is 16008 B, 8 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 17997 B, 1997 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 17997 B, 1997 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.chat on one page is 25911 B, 9911 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.badge + shadcn.ai.chat on one page is 23170 B, 7170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert + shadcn.ai.chat on one page is 23209 B, 7209 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.model-selector on one page is 17283 B, 1283 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.prompt-input on one page is 17283 B, 1283 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.chat on one page is 25150 B, 9150 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.chat on one page is 23762 B, 7762 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.questionnaire on one page is 17054 B, 1054 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.model-selector on one page is 18415 B, 2415 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.prompt-input on one page is 18415 B, 2415 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.chat on one page is 26258 B, 10258 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.questionnaire on one page is 17279 B, 1279 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.model-selector on one page is 18442 B, 2442 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.prompt-input on one page is 18442 B, 2442 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.chat on one page is 26414 B, 10414 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.model-selector on one page is 16329 B, 329 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.prompt-input on one page is 16329 B, 329 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.chat on one page is 24113 B, 8113 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.questionnaire on one page is 18372 B, 2372 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19002 B, 3002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19002 B, 3002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.chat on one page is 26774 B, 10774 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.questionnaire on one page is 18087 B, 2087 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.model-selector on one page is 18129 B, 2129 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.prompt-input on one page is 18129 B, 2129 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.chat on one page is 26343 B, 10343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.questionnaire on one page is 18582 B, 2582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.stack-trace on one page is 16793 B, 793 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.test-results on one page is 16135 B, 135 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.model-selector on one page is 20287 B, 4287 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.prompt-input on one page is 20287 B, 4287 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chat on one page is 27716 B, 11716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.chat on one page is 23793 B, 7793 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23056 B, 7056 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar + shadcn.ai.chat on one page is 23278 B, 7278 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar-group + shadcn.ai.chat on one page is 24193 B, 8193 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.model-selector on one page is 16220 B, 220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.prompt-input on one page is 16220 B, 220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.chat on one page is 24038 B, 8038 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.model-selector on one page is 16905 B, 905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.prompt-input on one page is 16905 B, 905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.chat on one page is 24731 B, 8731 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.model-selector on one page is 16469 B, 469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.prompt-input on one page is 16469 B, 469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.chat on one page is 24295 B, 8295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.progress + shadcn.ai.chat on one page is 23141 B, 7141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.typography + shadcn.ai.chat on one page is 23208 B, 7208 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.model-selector on one page is 16610 B, 610 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.prompt-input on one page is 16610 B, 610 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.chat on one page is 24476 B, 8476 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.kbd + shadcn.ai.chat on one page is 23096 B, 7096 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.label + shadcn.ai.chat on one page is 22706 B, 6706 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.marker + shadcn.ai.chat on one page is 23190 B, 7190 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.model-selector on one page is 16819 B, 819 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.prompt-input on one page is 16819 B, 819 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.chat on one page is 24193 B, 8193 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.questionnaire on one page is 16237 B, 237 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.model-selector on one page is 17678 B, 1678 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.prompt-input on one page is 17678 B, 1678 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.chat on one page is 26414 B, 10414 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.questionnaire on one page is 18282 B, 2282 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.model-selector on one page is 19671 B, 3671 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 19671 B, 3671 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.chat on one page is 26979 B, 10979 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.separator + shadcn.ai.chat on one page is 22725 B, 6725 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.skeleton + shadcn.ai.chat on one page is 22923 B, 6923 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.spinner + shadcn.ai.chat on one page is 22844 B, 6844 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.chat on one page is 23496 B, 7496 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-text + shadcn.ai.chat on one page is 22842 B, 6842 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-separator + shadcn.ai.chat on one page is 23879 B, 7879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.model-selector on one page is 16078 B, 78 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.prompt-input on one page is 16078 B, 78 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.chat on one page is 24076 B, 8076 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field + shadcn.ai.chat on one page is 23428 B, 7428 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.textarea + shadcn.ai.chat on one page is 23395 B, 7395 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.chat on one page is 23285 B, 7285 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input + shadcn.ai.chat on one page is 23393 B, 7393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.chat on one page is 23402 B, 7402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.questionnaire on one page is 16081 B, 81 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.model-selector on one page is 16975 B, 975 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.prompt-input on one page is 16975 B, 975 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.chat on one page is 24989 B, 8989 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.model-selector on one page is 16495 B, 495 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.prompt-input on one page is 16495 B, 495 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.chat on one page is 24510 B, 8510 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.chat on one page is 23880 B, 7880 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.model-selector on one page is 16539 B, 539 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.prompt-input on one page is 16539 B, 539 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.chat on one page is 24552 B, 8552 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.questionnaire on one page is 17618 B, 1618 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.model-selector on one page is 18935 B, 2935 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.prompt-input on one page is 18935 B, 2935 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.chat on one page is 26800 B, 10800 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.questionnaire on one page is 16484 B, 484 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.model-selector on one page is 17803 B, 1803 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.prompt-input on one page is 17803 B, 1803 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.chat on one page is 25695 B, 9695 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.model-selector on one page is 17173 B, 1173 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.prompt-input on one page is 17173 B, 1173 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.chat on one page is 25077 B, 9077 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.questionnaire on one page is 17362 B, 1362 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.model-selector on one page is 18914 B, 2914 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.prompt-input on one page is 18914 B, 2914 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.chat on one page is 26579 B, 10579 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.model-selector on one page is 16141 B, 141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.prompt-input on one page is 16141 B, 141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.chat on one page is 23942 B, 7942 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.questionnaire on one page is 16096 B, 96 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17468 B, 1468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17468 B, 1468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.chat on one page is 25243 B, 9243 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.model-selector on one page is 16837 B, 837 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.prompt-input on one page is 16837 B, 837 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.chat on one page is 22855 B, 6855 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.questionnaire on one page is 16983 B, 983 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.model-selector on one page is 18476 B, 2476 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.prompt-input on one page is 18476 B, 2476 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.chat on one page is 23235 B, 7235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.dropdown-menu on one page is 18673 B, 2673 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.tool on one page is 17027 B, 1027 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.plan on one page is 16070 B, 70 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.queue on one page is 16515 B, 515 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 19456 B, 3456 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.terminal on one page is 17434 B, 1434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 19797 B, 3797 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.file-tree on one page is 16500 B, 500 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.context on one page is 16623 B, 623 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.inline-citation on one page is 16666 B, 666 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.test-results on one page is 19144 B, 3144 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.subagent on one page is 16879 B, 879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.model-selector on one page is 23481 B, 7481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 23481 B, 7481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chat on one page is 30932 B, 14932 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.model-selector on one page is 16481 B, 481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.prompt-input on one page is 16481 B, 481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.chat on one page is 24590 B, 8590 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.model-selector on one page is 16517 B, 517 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.prompt-input on one page is 16517 B, 517 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.chat on one page is 24394 B, 8394 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.model-selector on one page is 16720 B, 720 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.prompt-input on one page is 16720 B, 720 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.chat on one page is 23714 B, 7714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16220 B, 220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16561 B, 561 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 18889 B, 2889 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 18889 B, 2889 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chat on one page is 27146 B, 11146 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16019 B, 19 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16019 B, 19 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 23879 B, 7879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17144 B, 1144 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17144 B, 1144 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.chat on one page is 24922 B, 8922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 16302 B, 302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 16302 B, 302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.chat on one page is 23926 B, 7926 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17059 B, 1059 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17059 B, 1059 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.chat on one page is 22964 B, 6964 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.model-selector on one page is 18589 B, 2589 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 18589 B, 2589 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.chat on one page is 22805 B, 6805 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.model-selector on one page is 17393 B, 1393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 17393 B, 1393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.chat on one page is 23252 B, 7252 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.model-selector on one page is 17557 B, 1557 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 17557 B, 1557 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.chat on one page is 23541 B, 7541 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.model-selector on one page is 17150 B, 1150 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17150 B, 1150 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.chat on one page is 23189 B, 7189 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.model-selector on one page is 17997 B, 1997 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 17997 B, 1997 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.chat on one page is 23761 B, 7761 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21040 B, 5040 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21040 B, 5040 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 24946 B, 8946 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 18999 B, 2999 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 18999 B, 2999 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.chat on one page is 22972 B, 6972 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21384 B, 5384 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21384 B, 5384 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25180 B, 9180 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 17828 B, 1828 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 17828 B, 1828 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.chat on one page is 25638 B, 9638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.model-selector on one page is 17384 B, 1384 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.prompt-input on one page is 17384 B, 1384 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.chat on one page is 25127 B, 9127 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 17315 B, 1315 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 17315 B, 1315 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 25251 B, 9251 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 20721 B, 4721 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 20721 B, 4721 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.chat on one page is 24725 B, 8725 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 18385 B, 2385 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 18385 B, 2385 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.chat on one page is 24352 B, 8352 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 18245 B, 2245 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.chat on one page is 30270 B, 14270 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 30270 B, 14270 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button + shadcn.ai.chat on one page is 23228 B, 7228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.model-selector on one page is 16302 B, 302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.prompt-input on one page is 16302 B, 302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.chat on one page is 23520 B, 7520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.questionnaire on one page is 16948 B, 948 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.model-selector on one page is 19698 B, 3698 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.prompt-input on one page is 19698 B, 3698 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.chat on one page is 26666 B, 10666 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.questionnaire on one page is 16481 B, 481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19107 B, 3107 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19107 B, 3107 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.chat on one page is 26289 B, 10289 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.model-selector on one page is 16080 B, 80 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.prompt-input on one page is 16080 B, 80 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.chat on one page is 23365 B, 7365 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert + shadcn.ai.chat on one page is 23089 B, 7089 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.model-selector on one page is 18101 B, 2101 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.prompt-input on one page is 18101 B, 2101 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.chat on one page is 25236 B, 9236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16547 B, 547 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16547 B, 547 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.chat on one page is 23754 B, 7754 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.questionnaire on one page is 18733 B, 2733 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.dropdown-menu on one page is 16004 B, 4 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.model-selector on one page is 21070 B, 5070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.prompt-input on one page is 21070 B, 5070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.chat on one page is 27812 B, 11812 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.questionnaire on one page is 17159 B, 1159 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.model-selector on one page is 19151 B, 3151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.prompt-input on one page is 19151 B, 3151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.chat on one page is 26436 B, 10436 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.model-selector on one page is 17998 B, 1998 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.prompt-input on one page is 17998 B, 1998 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.chat on one page is 24679 B, 8679 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.questionnaire on one page is 18200 B, 2200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19702 B, 3702 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19702 B, 3702 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.chat on one page is 26828 B, 10828 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.questionnaire on one page is 18036 B, 2036 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.model-selector on one page is 18678 B, 2678 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.prompt-input on one page is 18678 B, 2678 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.chat on one page is 26263 B, 10263 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.questionnaire on one page is 18919 B, 2919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16594 B, 594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.stack-trace on one page is 16785 B, 785 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.test-results on one page is 16128 B, 128 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.model-selector on one page is 21170 B, 5170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.prompt-input on one page is 21170 B, 5170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chat on one page is 27929 B, 11929 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.model-selector on one page is 16481 B, 481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.prompt-input on one page is 16481 B, 481 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.chat on one page is 23813 B, 7813 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23096 B, 7096 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.model-selector on one page is 16344 B, 344 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.prompt-input on one page is 16344 B, 344 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.chat on one page is 23558 B, 7558 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16439 B, 439 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16439 B, 439 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.chat on one page is 23653 B, 7653 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.model-selector on one page is 16857 B, 857 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.prompt-input on one page is 16857 B, 857 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.chat on one page is 24151 B, 8151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.model-selector on one page is 17240 B, 1240 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.prompt-input on one page is 17240 B, 1240 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.chat on one page is 24540 B, 8540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.model-selector on one page is 16973 B, 973 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.prompt-input on one page is 16973 B, 973 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.chat on one page is 24275 B, 8275 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.progress + shadcn.ai.chat on one page is 23118 B, 7118 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.typography + shadcn.ai.chat on one page is 23228 B, 7228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.model-selector on one page is 17236 B, 1236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.prompt-input on one page is 17236 B, 1236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.chat on one page is 24496 B, 8496 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.kbd + shadcn.ai.chat on one page is 23116 B, 7116 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.label + shadcn.ai.chat on one page is 22726 B, 6726 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.marker + shadcn.ai.chat on one page is 23209 B, 7209 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.model-selector on one page is 18100 B, 2100 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.prompt-input on one page is 18100 B, 2100 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.chat on one page is 24663 B, 8663 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.questionnaire on one page is 16594 B, 594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.model-selector on one page is 18693 B, 2693 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.prompt-input on one page is 18693 B, 2693 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.chat on one page is 25805 B, 9805 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.questionnaire on one page is 18739 B, 2739 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20824 B, 4824 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20824 B, 4824 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.chat on one page is 27375 B, 11375 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.separator + shadcn.ai.chat on one page is 22745 B, 6745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.skeleton + shadcn.ai.chat on one page is 22942 B, 6942 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.spinner + shadcn.ai.chat on one page is 22864 B, 6864 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.model-selector on one page is 16538 B, 538 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16538 B, 538 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.chat on one page is 23829 B, 7829 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-text + shadcn.ai.chat on one page is 22862 B, 6862 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-separator + shadcn.ai.chat on one page is 23080 B, 7080 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.model-selector on one page is 17004 B, 1004 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.prompt-input on one page is 17004 B, 1004 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.chat on one page is 24302 B, 8302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.model-selector on one page is 16276 B, 276 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.prompt-input on one page is 16276 B, 276 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.chat on one page is 23595 B, 7595 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.model-selector on one page is 16243 B, 243 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.prompt-input on one page is 16243 B, 243 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.chat on one page is 23562 B, 7562 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.model-selector on one page is 16171 B, 171 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.prompt-input on one page is 16171 B, 171 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.chat on one page is 23493 B, 7493 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.model-selector on one page is 16241 B, 241 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.prompt-input on one page is 16241 B, 241 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.chat on one page is 23561 B, 7561 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.model-selector on one page is 16500 B, 500 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.prompt-input on one page is 16500 B, 500 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.chat on one page is 23667 B, 7667 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.questionnaire on one page is 16238 B, 238 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.model-selector on one page is 17828 B, 1828 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17828 B, 1828 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.chat on one page is 25155 B, 9155 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.model-selector on one page is 17147 B, 1147 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.prompt-input on one page is 17147 B, 1147 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.chat on one page is 24476 B, 8476 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.model-selector on one page is 16579 B, 579 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.prompt-input on one page is 16579 B, 579 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.chat on one page is 23900 B, 7900 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.model-selector on one page is 17177 B, 1177 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.prompt-input on one page is 17177 B, 1177 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.chat on one page is 24503 B, 8503 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.questionnaire on one page is 17469 B, 1469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.model-selector on one page is 19486 B, 3486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.prompt-input on one page is 19486 B, 3486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.chat on one page is 26744 B, 10744 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.questionnaire on one page is 16713 B, 713 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.model-selector on one page is 18862 B, 2862 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.prompt-input on one page is 18862 B, 2862 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.chat on one page is 25853 B, 9853 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.model-selector on one page is 17922 B, 1922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.prompt-input on one page is 17922 B, 1922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.chat on one page is 25124 B, 9124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.questionnaire on one page is 17377 B, 1377 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.model-selector on one page is 19540 B, 3540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.prompt-input on one page is 19540 B, 3540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.chat on one page is 26599 B, 10599 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.model-selector on one page is 16685 B, 685 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.prompt-input on one page is 16685 B, 685 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.chat on one page is 23880 B, 7880 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17924 B, 1924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17924 B, 1924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.chat on one page is 25093 B, 9093 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.model-selector on one page is 17445 B, 1445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.prompt-input on one page is 17445 B, 1445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.chat on one page is 22875 B, 6875 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.questionnaire on one page is 16682 B, 682 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.model-selector on one page is 18704 B, 2704 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.prompt-input on one page is 18704 B, 2704 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.chat on one page is 23253 B, 7253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.dropdown-menu on one page is 19092 B, 3092 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.tool on one page is 16763 B, 763 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.plan on one page is 16081 B, 81 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.queue on one page is 16526 B, 526 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 19342 B, 3342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.terminal on one page is 17170 B, 1170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 19531 B, 3531 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.file-tree on one page is 17448 B, 1448 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.context on one page is 16578 B, 578 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.inline-citation on one page is 17058 B, 1058 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.test-results on one page is 18879 B, 2879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.subagent on one page is 17165 B, 1165 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.model-selector on one page is 24255 B, 8255 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 24255 B, 8255 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chat on one page is 31250 B, 15250 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.model-selector on one page is 17378 B, 1378 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.prompt-input on one page is 17378 B, 1378 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.chat on one page is 24815 B, 8815 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.model-selector on one page is 17372 B, 1372 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17372 B, 1372 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.chat on one page is 24547 B, 8547 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.model-selector on one page is 17490 B, 1490 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17490 B, 1490 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.chat on one page is 23761 B, 7761 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16503 B, 503 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16692 B, 692 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16043 B, 43 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19761 B, 3761 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19761 B, 3761 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chat on one page is 27527 B, 11527 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16767 B, 767 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16767 B, 767 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 23925 B, 7925 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17674 B, 1674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17674 B, 1674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.chat on one page is 24913 B, 8913 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17052 B, 1052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17052 B, 1052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.chat on one page is 23974 B, 7974 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17667 B, 1667 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17667 B, 1667 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.chat on one page is 22984 B, 6984 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.model-selector on one page is 18843 B, 2843 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 18843 B, 2843 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.chat on one page is 22825 B, 6825 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18002 B, 2002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18002 B, 2002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.chat on one page is 23271 B, 7271 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18167 B, 2167 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18167 B, 2167 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.chat on one page is 23561 B, 7561 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.model-selector on one page is 17758 B, 1758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17758 B, 1758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.chat on one page is 23209 B, 7209 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18607 B, 2607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18607 B, 2607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.chat on one page is 23781 B, 7781 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21446 B, 5446 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21446 B, 5446 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25116 B, 9116 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19253 B, 3253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19253 B, 3253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.chat on one page is 22992 B, 6992 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21638 B, 5638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21638 B, 5638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25198 B, 9198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19396 B, 3396 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19396 B, 3396 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26228 B, 10228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.model-selector on one page is 18138 B, 2138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18138 B, 2138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.chat on one page is 25177 B, 9177 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18545 B, 2545 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18545 B, 2545 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 25580 B, 9580 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 20976 B, 4976 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 20976 B, 4976 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.chat on one page is 24744 B, 8744 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19272 B, 3272 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19272 B, 3272 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.chat on one page is 24647 B, 8647 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19200 B, 3200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.chat on one page is 30701 B, 14701 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 30701 B, 14701 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button + shadcn.ai.chat on one page is 23709 B, 7709 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.model-selector on one page is 16553 B, 553 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.prompt-input on one page is 16553 B, 553 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.chat on one page is 24201 B, 8201 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.questionnaire on one page is 17399 B, 1399 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.model-selector on one page is 20117 B, 4117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.prompt-input on one page is 20117 B, 4117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.chat on one page is 27673 B, 11673 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.questionnaire on one page is 16769 B, 769 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19400 B, 3400 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19400 B, 3400 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.chat on one page is 27016 B, 11016 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.model-selector on one page is 16127 B, 127 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.prompt-input on one page is 16127 B, 127 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.chat on one page is 23846 B, 7846 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.model-selector on one page is 16003 B, 3 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.prompt-input on one page is 16003 B, 3 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.chat on one page is 23571 B, 7571 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.model-selector on one page is 18148 B, 2148 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.prompt-input on one page is 18148 B, 2148 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.chat on one page is 25717 B, 9717 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16656 B, 656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16656 B, 656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.chat on one page is 24297 B, 8297 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.questionnaire on one page is 18773 B, 2773 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.dropdown-menu on one page is 16169 B, 169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.model-selector on one page is 21117 B, 5117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.prompt-input on one page is 21117 B, 5117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.chat on one page is 28447 B, 12447 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.questionnaire on one page is 17191 B, 1191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.model-selector on one page is 19188 B, 3188 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.prompt-input on one page is 19188 B, 3188 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.chat on one page is 26937 B, 10937 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.model-selector on one page is 18045 B, 2045 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18045 B, 2045 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.chat on one page is 25314 B, 9314 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.questionnaire on one page is 18556 B, 2556 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19741 B, 3741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19741 B, 3741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.chat on one page is 27301 B, 11301 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.questionnaire on one page is 18549 B, 2549 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.model-selector on one page is 18839 B, 2839 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.prompt-input on one page is 18839 B, 2839 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.chat on one page is 26858 B, 10858 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.questionnaire on one page is 19225 B, 3225 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.dropdown-menu on one page is 16271 B, 271 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16810 B, 810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.stack-trace on one page is 17002 B, 1002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.test-results on one page is 16344 B, 344 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.model-selector on one page is 21485 B, 5485 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.prompt-input on one page is 21485 B, 5485 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chat on one page is 28676 B, 12676 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.model-selector on one page is 16528 B, 528 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.prompt-input on one page is 16528 B, 528 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.chat on one page is 24294 B, 8294 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23577 B, 7577 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.model-selector on one page is 16391 B, 391 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.prompt-input on one page is 16391 B, 391 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.chat on one page is 24039 B, 8039 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16486 B, 486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16486 B, 486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.chat on one page is 24134 B, 8134 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.model-selector on one page is 16904 B, 904 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.prompt-input on one page is 16904 B, 904 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.chat on one page is 24632 B, 8632 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.model-selector on one page is 17302 B, 1302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.prompt-input on one page is 17302 B, 1302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.chat on one page is 25033 B, 9033 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.model-selector on one page is 17035 B, 1035 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.prompt-input on one page is 17035 B, 1035 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.chat on one page is 24771 B, 8771 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.progress + shadcn.ai.chat on one page is 23598 B, 7598 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.typography + shadcn.ai.chat on one page is 23709 B, 7709 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.model-selector on one page is 17284 B, 1284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.prompt-input on one page is 17284 B, 1284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.chat on one page is 24978 B, 8978 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.kbd + shadcn.ai.chat on one page is 23598 B, 7598 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.label + shadcn.ai.chat on one page is 23207 B, 7207 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.marker + shadcn.ai.chat on one page is 23690 B, 7690 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.model-selector on one page is 18150 B, 2150 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.prompt-input on one page is 18150 B, 2150 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.chat on one page is 25298 B, 9298 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.questionnaire on one page is 16714 B, 714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.model-selector on one page is 18741 B, 2741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.prompt-input on one page is 18741 B, 2741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.chat on one page is 26441 B, 10441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.questionnaire on one page is 18781 B, 2781 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20875 B, 4875 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20875 B, 4875 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.chat on one page is 28012 B, 12012 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.separator + shadcn.ai.chat on one page is 23226 B, 7226 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.skeleton + shadcn.ai.chat on one page is 23423 B, 7423 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.spinner + shadcn.ai.chat on one page is 23345 B, 7345 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.model-selector on one page is 16586 B, 586 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16586 B, 586 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.chat on one page is 24311 B, 8311 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-text + shadcn.ai.chat on one page is 23343 B, 7343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-separator + shadcn.ai.chat on one page is 23561 B, 7561 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.model-selector on one page is 16955 B, 955 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.prompt-input on one page is 16955 B, 955 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.chat on one page is 24685 B, 8685 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.model-selector on one page is 16227 B, 227 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.prompt-input on one page is 16227 B, 227 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.chat on one page is 23978 B, 7978 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.model-selector on one page is 16194 B, 194 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.prompt-input on one page is 16194 B, 194 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.chat on one page is 23945 B, 7945 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.model-selector on one page is 16181 B, 181 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.prompt-input on one page is 16181 B, 181 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.chat on one page is 23935 B, 7935 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.model-selector on one page is 16192 B, 192 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.prompt-input on one page is 16192 B, 192 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.chat on one page is 23943 B, 7943 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.model-selector on one page is 16201 B, 201 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.prompt-input on one page is 16201 B, 201 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.chat on one page is 23952 B, 7952 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.model-selector on one page is 17445 B, 1445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17445 B, 1445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.chat on one page is 25204 B, 9204 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.model-selector on one page is 17007 B, 1007 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.prompt-input on one page is 17007 B, 1007 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.chat on one page is 24770 B, 8770 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.model-selector on one page is 16696 B, 696 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.prompt-input on one page is 16696 B, 696 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.chat on one page is 24451 B, 8451 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.model-selector on one page is 17273 B, 1273 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.prompt-input on one page is 17273 B, 1273 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.chat on one page is 25033 B, 9033 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.questionnaire on one page is 17924 B, 1924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.model-selector on one page is 19950 B, 3950 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.prompt-input on one page is 19950 B, 3950 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.chat on one page is 27640 B, 11640 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.questionnaire on one page is 16756 B, 756 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.model-selector on one page is 18830 B, 2830 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.prompt-input on one page is 18830 B, 2830 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.chat on one page is 26409 B, 10409 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.model-selector on one page is 17969 B, 1969 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.prompt-input on one page is 17969 B, 1969 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.chat on one page is 25605 B, 9605 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.questionnaire on one page is 17053 B, 1053 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.model-selector on one page is 19184 B, 3184 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.prompt-input on one page is 19184 B, 3184 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.chat on one page is 26677 B, 10677 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.model-selector on one page is 16764 B, 764 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.prompt-input on one page is 16764 B, 764 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.chat on one page is 24393 B, 8393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.questionnaire on one page is 16030 B, 30 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.model-selector on one page is 18067 B, 2067 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 18067 B, 2067 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.chat on one page is 25670 B, 9670 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.model-selector on one page is 17494 B, 1494 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.prompt-input on one page is 17494 B, 1494 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.chat on one page is 23356 B, 7356 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.questionnaire on one page is 17126 B, 1126 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.model-selector on one page is 19153 B, 3153 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.prompt-input on one page is 19153 B, 3153 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.chat on one page is 23734 B, 7734 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.hover-card on one page is 16293 B, 293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.dropdown-menu on one page is 19477 B, 3477 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.tool on one page is 17168 B, 1168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.sources on one page is 16053 B, 53 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.plan on one page is 16211 B, 211 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.queue on one page is 16656 B, 656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 19748 B, 3748 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.terminal on one page is 17575 B, 1575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 19938 B, 3938 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.file-tree on one page is 17487 B, 1487 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.context on one page is 16931 B, 931 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.inline-citation on one page is 17415 B, 1415 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.test-results on one page is 19285 B, 3285 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.subagent on one page is 17295 B, 1295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.model-selector on one page is 24674 B, 8674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 24674 B, 8674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chat on one page is 32187 B, 16187 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.model-selector on one page is 17477 B, 1477 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.prompt-input on one page is 17477 B, 1477 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.chat on one page is 25318 B, 9318 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.model-selector on one page is 17486 B, 1486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17486 B, 1486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.chat on one page is 25095 B, 9095 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.model-selector on one page is 17538 B, 1538 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17538 B, 1538 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.chat on one page is 24242 B, 8242 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16792 B, 792 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16982 B, 982 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16332 B, 332 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19866 B, 3866 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19866 B, 3866 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28065 B, 12065 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16816 B, 816 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16816 B, 816 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24408 B, 8408 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17742 B, 1742 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17742 B, 1742 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25415 B, 9415 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17098 B, 1098 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17098 B, 1098 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24454 B, 8454 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17716 B, 1716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17716 B, 1716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23465 B, 7465 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19167 B, 3167 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19167 B, 3167 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.chat on one page is 23306 B, 7306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18052 B, 2052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18052 B, 2052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.chat on one page is 23753 B, 7753 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18216 B, 2216 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18216 B, 2216 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.chat on one page is 24042 B, 8042 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.model-selector on one page is 17807 B, 1807 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17807 B, 1807 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.chat on one page is 23690 B, 7690 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18656 B, 2656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18656 B, 2656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.chat on one page is 24262 B, 8262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21773 B, 5773 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21773 B, 5773 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25598 B, 9598 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19577 B, 3577 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19577 B, 3577 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.chat on one page is 23473 B, 7473 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21966 B, 5966 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21966 B, 5966 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25681 B, 9681 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19440 B, 3440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19440 B, 3440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26860 B, 10860 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.model-selector on one page is 18250 B, 2250 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18250 B, 2250 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.chat on one page is 25723 B, 9723 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18661 B, 2661 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18661 B, 2661 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26284 B, 10284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21303 B, 5303 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21303 B, 5303 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.chat on one page is 25226 B, 9226 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19323 B, 3323 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19323 B, 3323 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.chat on one page is 25128 B, 9128 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19377 B, 3377 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31315 B, 15315 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31315 B, 15315 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')

// Task 12 pins, re-measured on beta.9: the three over-ceiling pages above did not move since Task 10's fix round 1 (19,112, 43,327 and 21,115 B). The empty page, the heaviest pair and each block alone are pinned here for the first time. The README quotes only the pins of this file.
const EMPTY_PAGE = 2_430
// Two pairs are over the ceiling since the dialog's fade and its demo fields' transition (task M2): core refuses a page that holds them together. Pinned as the over-ceiling pages are, with a todo each; the heaviest pair under it is below.
const OVER_PAIRS: Record<StyleName, Record<string, number>> = {
  'new-york': { 'shadcn.dialog + shadcn.questionnaire': 16309, 'shadcn.dialog + shadcn.ai.model-selector': 18333, 'shadcn.dialog + shadcn.ai.prompt-input': 18333, 'shadcn.alert-dialog + shadcn.questionnaire': 16008, 'shadcn.alert-dialog + shadcn.ai.model-selector': 17997, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 17997, 'shadcn.button-group + shadcn.ai.model-selector': 17283, 'shadcn.button-group + shadcn.ai.prompt-input': 17283, 'shadcn.pagination + shadcn.questionnaire': 17054, 'shadcn.pagination + shadcn.ai.model-selector': 18415, 'shadcn.pagination + shadcn.ai.prompt-input': 18415, 'shadcn.accordion + shadcn.questionnaire': 17279, 'shadcn.accordion + shadcn.ai.model-selector': 18442, 'shadcn.accordion + shadcn.ai.prompt-input': 18442, 'shadcn.collapsible + shadcn.ai.model-selector': 16329, 'shadcn.collapsible + shadcn.ai.prompt-input': 16329, 'shadcn.navigation-menu + shadcn.questionnaire': 18372, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19002, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19002, 'shadcn.menubar + shadcn.questionnaire': 18087, 'shadcn.menubar + shadcn.ai.model-selector': 18129, 'shadcn.menubar + shadcn.ai.prompt-input': 18129, 'shadcn.drawer + shadcn.questionnaire': 18582, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16450, 'shadcn.drawer + shadcn.ai.test-results': 16135, 'shadcn.drawer + shadcn.ai.model-selector': 20287, 'shadcn.drawer + shadcn.ai.prompt-input': 20287, 'shadcn.empty + shadcn.ai.model-selector': 16220, 'shadcn.empty + shadcn.ai.prompt-input': 16220, 'shadcn.item + shadcn.ai.model-selector': 16905, 'shadcn.item + shadcn.ai.prompt-input': 16905, 'shadcn.item-group + shadcn.ai.model-selector': 16469, 'shadcn.item-group + shadcn.ai.prompt-input': 16469, 'shadcn.bubble + shadcn.ai.model-selector': 16610, 'shadcn.bubble + shadcn.ai.prompt-input': 16610, 'shadcn.message + shadcn.ai.model-selector': 16819, 'shadcn.message + shadcn.ai.prompt-input': 16819, 'shadcn.attachment + shadcn.questionnaire': 16237, 'shadcn.attachment + shadcn.ai.model-selector': 17678, 'shadcn.attachment + shadcn.ai.prompt-input': 17678, 'shadcn.attachment-group + shadcn.questionnaire': 18282, 'shadcn.attachment-group + shadcn.ai.model-selector': 19671, 'shadcn.attachment-group + shadcn.ai.prompt-input': 19671, 'shadcn.form + shadcn.ai.model-selector': 16078, 'shadcn.form + shadcn.ai.prompt-input': 16078, 'shadcn.checkbox + shadcn.questionnaire': 16081, 'shadcn.checkbox + shadcn.ai.model-selector': 16975, 'shadcn.checkbox + shadcn.ai.prompt-input': 16975, 'shadcn.radio-group + shadcn.ai.model-selector': 16495, 'shadcn.radio-group + shadcn.ai.prompt-input': 16495, 'shadcn.switch + shadcn.ai.model-selector': 16539, 'shadcn.switch + shadcn.ai.prompt-input': 16539, 'shadcn.carousel + shadcn.questionnaire': 17618, 'shadcn.carousel + shadcn.ai.model-selector': 18935, 'shadcn.carousel + shadcn.ai.prompt-input': 18935, 'shadcn.toast + shadcn.questionnaire': 16484, 'shadcn.toast + shadcn.ai.model-selector': 17803, 'shadcn.toast + shadcn.ai.prompt-input': 17803, 'shadcn.sonner + shadcn.ai.model-selector': 17173, 'shadcn.sonner + shadcn.ai.prompt-input': 17173, 'shadcn.tabs + shadcn.questionnaire': 17362, 'shadcn.tabs + shadcn.ai.model-selector': 18914, 'shadcn.tabs + shadcn.ai.prompt-input': 18914, 'shadcn.toggle + shadcn.ai.model-selector': 16141, 'shadcn.toggle + shadcn.ai.prompt-input': 16141, 'shadcn.toggle-group + shadcn.questionnaire': 16096, 'shadcn.toggle-group + shadcn.ai.model-selector': 17468, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17468, 'shadcn.trace + shadcn.ai.model-selector': 16837, 'shadcn.trace + shadcn.ai.prompt-input': 16837, 'shadcn.code-block + shadcn.questionnaire': 16983, 'shadcn.code-block + shadcn.ai.model-selector': 18476, 'shadcn.code-block + shadcn.ai.prompt-input': 18476, 'shadcn.questionnaire + shadcn.dropdown-menu': 18673, 'shadcn.questionnaire + shadcn.ai.tool': 17027, 'shadcn.questionnaire + shadcn.ai.plan': 16070, 'shadcn.questionnaire + shadcn.ai.queue': 16515, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 19456, 'shadcn.questionnaire + shadcn.ai.terminal': 17434, 'shadcn.questionnaire + shadcn.ai.file-tree': 16500, 'shadcn.questionnaire + shadcn.ai.context': 16623, 'shadcn.questionnaire + shadcn.ai.inline-citation': 16666, 'shadcn.questionnaire + shadcn.ai.test-results': 19144, 'shadcn.questionnaire + shadcn.ai.subagent': 16879, 'shadcn.questionnaire + shadcn.ai.model-selector': 23481, 'shadcn.questionnaire + shadcn.ai.prompt-input': 23481, 'shadcn.popover + shadcn.ai.model-selector': 16481, 'shadcn.popover + shadcn.ai.prompt-input': 16481, 'shadcn.hover-card + shadcn.ai.model-selector': 16517, 'shadcn.hover-card + shadcn.ai.prompt-input': 16517, 'shadcn.tooltip + shadcn.ai.model-selector': 16720, 'shadcn.tooltip + shadcn.ai.prompt-input': 16720, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16220, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 18889, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 18889, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16019, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16019, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17144, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17144, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 16302, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 16302, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17059, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17059, 'shadcn.ai.tool + shadcn.ai.model-selector': 18589, 'shadcn.ai.tool + shadcn.ai.prompt-input': 18589, 'shadcn.ai.sources + shadcn.ai.model-selector': 17393, 'shadcn.ai.sources + shadcn.ai.prompt-input': 17393, 'shadcn.ai.plan + shadcn.ai.model-selector': 17557, 'shadcn.ai.plan + shadcn.ai.prompt-input': 17557, 'shadcn.ai.task + shadcn.ai.model-selector': 17150, 'shadcn.ai.task + shadcn.ai.prompt-input': 17150, 'shadcn.ai.queue + shadcn.ai.model-selector': 17997, 'shadcn.ai.queue + shadcn.ai.prompt-input': 17997, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21040, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21040, 'shadcn.ai.terminal + shadcn.ai.model-selector': 18999, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 18999, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 17828, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 17828, 'shadcn.ai.context + shadcn.ai.model-selector': 17384, 'shadcn.ai.context + shadcn.ai.prompt-input': 17384, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 17315, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 17315, 'shadcn.ai.test-results + shadcn.ai.model-selector': 20721, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 20721, 'shadcn.ai.subagent + shadcn.ai.model-selector': 18385, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 18385, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 18245, 'shadcn.button + shadcn.ai.chat': 23115, 'shadcn.card + shadcn.ai.chat': 23297, 'shadcn.dialog + shadcn.ai.chat': 26232, 'shadcn.alert-dialog + shadcn.ai.chat': 25911, 'shadcn.badge + shadcn.ai.chat': 23170, 'shadcn.alert + shadcn.ai.chat': 23209, 'shadcn.button-group + shadcn.ai.chat': 25150, 'shadcn.breadcrumb + shadcn.ai.chat': 23762, 'shadcn.pagination + shadcn.ai.chat': 26258, 'shadcn.accordion + shadcn.ai.chat': 26414, 'shadcn.collapsible + shadcn.ai.chat': 24113, 'shadcn.navigation-menu + shadcn.ai.chat': 26774, 'shadcn.menubar + shadcn.ai.chat': 26343, 'shadcn.drawer + shadcn.ai.chat': 27716, 'shadcn.table + shadcn.ai.chat': 23793, 'shadcn.aspect-ratio + shadcn.ai.chat': 23056, 'shadcn.avatar + shadcn.ai.chat': 23278, 'shadcn.avatar-group + shadcn.ai.chat': 23373, 'shadcn.empty + shadcn.ai.chat': 24038, 'shadcn.item + shadcn.ai.chat': 24731, 'shadcn.item-group + shadcn.ai.chat': 24295, 'shadcn.progress + shadcn.ai.chat': 23141, 'shadcn.typography + shadcn.ai.chat': 23208, 'shadcn.bubble + shadcn.ai.chat': 24476, 'shadcn.kbd + shadcn.ai.chat': 23096, 'shadcn.label + shadcn.ai.chat': 22706, 'shadcn.marker + shadcn.ai.chat': 23190, 'shadcn.message + shadcn.ai.chat': 24193, 'shadcn.attachment + shadcn.ai.chat': 25597, 'shadcn.attachment-group + shadcn.ai.chat': 26979, 'shadcn.separator + shadcn.ai.chat': 22725, 'shadcn.skeleton + shadcn.ai.chat': 22923, 'shadcn.spinner + shadcn.ai.chat': 22844, 'shadcn.field-layout + shadcn.ai.chat': 23496, 'shadcn.field-text + shadcn.ai.chat': 22842, 'shadcn.field-separator + shadcn.ai.chat': 23060, 'shadcn.form + shadcn.ai.chat': 24076, 'shadcn.field + shadcn.ai.chat': 23428, 'shadcn.textarea + shadcn.ai.chat': 23395, 'shadcn.input-group + shadcn.ai.chat': 23285, 'shadcn.input + shadcn.ai.chat': 23393, 'shadcn.native-select + shadcn.ai.chat': 23402, 'shadcn.checkbox + shadcn.ai.chat': 24989, 'shadcn.radio-group + shadcn.ai.chat': 24510, 'shadcn.slider + shadcn.ai.chat': 23880, 'shadcn.switch + shadcn.ai.chat': 24552, 'shadcn.carousel + shadcn.ai.chat': 26800, 'shadcn.toast + shadcn.ai.chat': 25695, 'shadcn.sonner + shadcn.ai.chat': 25077, 'shadcn.tabs + shadcn.ai.chat': 26579, 'shadcn.toggle + shadcn.ai.chat': 23942, 'shadcn.toggle-group + shadcn.ai.chat': 25243, 'shadcn.trace + shadcn.ai.chat': 22855, 'shadcn.code-block + shadcn.ai.chat': 23235, 'shadcn.questionnaire + shadcn.ai.chat': 30932, 'shadcn.popover + shadcn.ai.chat': 24590, 'shadcn.hover-card + shadcn.ai.chat': 24394, 'shadcn.tooltip + shadcn.ai.chat': 23714, 'shadcn.dropdown-menu + shadcn.ai.chat': 27146, 'shadcn.ai.checkpoint + shadcn.ai.chat': 23879, 'shadcn.ai.confirmation + shadcn.ai.chat': 24922, 'shadcn.ai.suggestion + shadcn.ai.chat': 23926, 'shadcn.ai.reasoning + shadcn.ai.chat': 22964, 'shadcn.ai.tool + shadcn.ai.chat': 22805, 'shadcn.ai.sources + shadcn.ai.chat': 23252, 'shadcn.ai.plan + shadcn.ai.chat': 23541, 'shadcn.ai.task + shadcn.ai.chat': 23189, 'shadcn.ai.queue + shadcn.ai.chat': 23761, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 24946, 'shadcn.ai.terminal + shadcn.ai.chat': 22972, 'shadcn.ai.file-tree + shadcn.ai.chat': 25638, 'shadcn.ai.context + shadcn.ai.chat': 25127, 'shadcn.ai.inline-citation + shadcn.ai.chat': 25251, 'shadcn.ai.test-results + shadcn.ai.chat': 24725, 'shadcn.ai.subagent + shadcn.ai.chat': 24352, 'shadcn.ai.model-selector + shadcn.ai.chat': 30270, 'shadcn.ai.prompt-input + shadcn.ai.chat': 30270, 'shadcn.drawer + shadcn.ai.stack-trace': 16793, 'shadcn.questionnaire + shadcn.ai.stack-trace': 19797, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16561, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21384, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21384, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25180 },
  'nova': { 'shadcn.card + shadcn.ai.model-selector': 16302, 'shadcn.card + shadcn.ai.prompt-input': 16302, 'shadcn.dialog + shadcn.questionnaire': 16948, 'shadcn.dialog + shadcn.ai.model-selector': 19698, 'shadcn.dialog + shadcn.ai.prompt-input': 19698, 'shadcn.alert-dialog + shadcn.questionnaire': 16481, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19107, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19107, 'shadcn.badge + shadcn.ai.model-selector': 16080, 'shadcn.badge + shadcn.ai.prompt-input': 16080, 'shadcn.button-group + shadcn.ai.model-selector': 18101, 'shadcn.button-group + shadcn.ai.prompt-input': 18101, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16547, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16547, 'shadcn.pagination + shadcn.questionnaire': 18733, 'shadcn.pagination + shadcn.dropdown-menu': 16004, 'shadcn.pagination + shadcn.ai.model-selector': 21070, 'shadcn.pagination + shadcn.ai.prompt-input': 21070, 'shadcn.accordion + shadcn.questionnaire': 17159, 'shadcn.accordion + shadcn.ai.model-selector': 19151, 'shadcn.accordion + shadcn.ai.prompt-input': 19151, 'shadcn.collapsible + shadcn.ai.model-selector': 17998, 'shadcn.collapsible + shadcn.ai.prompt-input': 17998, 'shadcn.navigation-menu + shadcn.questionnaire': 18200, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19702, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19702, 'shadcn.menubar + shadcn.questionnaire': 18036, 'shadcn.menubar + shadcn.ai.model-selector': 18678, 'shadcn.menubar + shadcn.ai.prompt-input': 18678, 'shadcn.drawer + shadcn.questionnaire': 18919, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16594, 'shadcn.drawer + shadcn.ai.test-results': 16128, 'shadcn.drawer + shadcn.ai.model-selector': 21170, 'shadcn.drawer + shadcn.ai.prompt-input': 21170, 'shadcn.table + shadcn.ai.model-selector': 16481, 'shadcn.table + shadcn.ai.prompt-input': 16481, 'shadcn.avatar + shadcn.ai.model-selector': 16344, 'shadcn.avatar + shadcn.ai.prompt-input': 16344, 'shadcn.avatar-group + shadcn.ai.model-selector': 16439, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16439, 'shadcn.empty + shadcn.ai.model-selector': 16857, 'shadcn.empty + shadcn.ai.prompt-input': 16857, 'shadcn.item + shadcn.ai.model-selector': 17240, 'shadcn.item + shadcn.ai.prompt-input': 17240, 'shadcn.item-group + shadcn.ai.model-selector': 16973, 'shadcn.item-group + shadcn.ai.prompt-input': 16973, 'shadcn.bubble + shadcn.ai.model-selector': 17236, 'shadcn.bubble + shadcn.ai.prompt-input': 17236, 'shadcn.message + shadcn.ai.model-selector': 18100, 'shadcn.message + shadcn.ai.prompt-input': 18100, 'shadcn.attachment + shadcn.questionnaire': 16594, 'shadcn.attachment + shadcn.ai.model-selector': 18693, 'shadcn.attachment + shadcn.ai.prompt-input': 18693, 'shadcn.attachment-group + shadcn.questionnaire': 18739, 'shadcn.attachment-group + shadcn.ai.model-selector': 20824, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20824, 'shadcn.field-layout + shadcn.ai.model-selector': 16538, 'shadcn.field-layout + shadcn.ai.prompt-input': 16538, 'shadcn.form + shadcn.ai.model-selector': 17004, 'shadcn.form + shadcn.ai.prompt-input': 17004, 'shadcn.field + shadcn.ai.model-selector': 16276, 'shadcn.field + shadcn.ai.prompt-input': 16276, 'shadcn.textarea + shadcn.ai.model-selector': 16243, 'shadcn.textarea + shadcn.ai.prompt-input': 16243, 'shadcn.input-group + shadcn.ai.model-selector': 16171, 'shadcn.input-group + shadcn.ai.prompt-input': 16171, 'shadcn.input + shadcn.ai.model-selector': 16241, 'shadcn.input + shadcn.ai.prompt-input': 16241, 'shadcn.native-select + shadcn.ai.model-selector': 16500, 'shadcn.native-select + shadcn.ai.prompt-input': 16500, 'shadcn.checkbox + shadcn.questionnaire': 16238, 'shadcn.checkbox + shadcn.ai.model-selector': 17828, 'shadcn.checkbox + shadcn.ai.prompt-input': 17828, 'shadcn.radio-group + shadcn.ai.model-selector': 17147, 'shadcn.radio-group + shadcn.ai.prompt-input': 17147, 'shadcn.slider + shadcn.ai.model-selector': 16579, 'shadcn.slider + shadcn.ai.prompt-input': 16579, 'shadcn.switch + shadcn.ai.model-selector': 17177, 'shadcn.switch + shadcn.ai.prompt-input': 17177, 'shadcn.carousel + shadcn.questionnaire': 17469, 'shadcn.carousel + shadcn.ai.model-selector': 19486, 'shadcn.carousel + shadcn.ai.prompt-input': 19486, 'shadcn.toast + shadcn.questionnaire': 16713, 'shadcn.toast + shadcn.ai.model-selector': 18862, 'shadcn.toast + shadcn.ai.prompt-input': 18862, 'shadcn.sonner + shadcn.ai.model-selector': 17922, 'shadcn.sonner + shadcn.ai.prompt-input': 17922, 'shadcn.tabs + shadcn.questionnaire': 17377, 'shadcn.tabs + shadcn.ai.model-selector': 19540, 'shadcn.tabs + shadcn.ai.prompt-input': 19540, 'shadcn.toggle + shadcn.ai.model-selector': 16685, 'shadcn.toggle + shadcn.ai.prompt-input': 16685, 'shadcn.toggle-group + shadcn.ai.model-selector': 17924, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17924, 'shadcn.trace + shadcn.ai.model-selector': 17445, 'shadcn.trace + shadcn.ai.prompt-input': 17445, 'shadcn.code-block + shadcn.questionnaire': 16682, 'shadcn.code-block + shadcn.ai.model-selector': 18704, 'shadcn.code-block + shadcn.ai.prompt-input': 18704, 'shadcn.questionnaire + shadcn.dropdown-menu': 19092, 'shadcn.questionnaire + shadcn.ai.tool': 16763, 'shadcn.questionnaire + shadcn.ai.plan': 16081, 'shadcn.questionnaire + shadcn.ai.queue': 16526, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 19342, 'shadcn.questionnaire + shadcn.ai.terminal': 17170, 'shadcn.questionnaire + shadcn.ai.file-tree': 17448, 'shadcn.questionnaire + shadcn.ai.context': 16578, 'shadcn.questionnaire + shadcn.ai.inline-citation': 17058, 'shadcn.questionnaire + shadcn.ai.test-results': 18879, 'shadcn.questionnaire + shadcn.ai.subagent': 17165, 'shadcn.questionnaire + shadcn.ai.model-selector': 24255, 'shadcn.questionnaire + shadcn.ai.prompt-input': 24255, 'shadcn.popover + shadcn.ai.model-selector': 17378, 'shadcn.popover + shadcn.ai.prompt-input': 17378, 'shadcn.hover-card + shadcn.ai.model-selector': 17372, 'shadcn.hover-card + shadcn.ai.prompt-input': 17372, 'shadcn.tooltip + shadcn.ai.model-selector': 17490, 'shadcn.tooltip + shadcn.ai.prompt-input': 17490, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16503, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16043, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19761, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19761, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16767, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16767, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17674, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17674, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17052, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17052, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17667, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17667, 'shadcn.ai.tool + shadcn.ai.model-selector': 18843, 'shadcn.ai.tool + shadcn.ai.prompt-input': 18843, 'shadcn.ai.sources + shadcn.ai.model-selector': 18002, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18002, 'shadcn.ai.plan + shadcn.ai.model-selector': 18167, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18167, 'shadcn.ai.task + shadcn.ai.model-selector': 17758, 'shadcn.ai.task + shadcn.ai.prompt-input': 17758, 'shadcn.ai.queue + shadcn.ai.model-selector': 18607, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18607, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21446, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21446, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19253, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19253, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19396, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19396, 'shadcn.ai.context + shadcn.ai.model-selector': 18138, 'shadcn.ai.context + shadcn.ai.prompt-input': 18138, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18545, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18545, 'shadcn.ai.test-results + shadcn.ai.model-selector': 20976, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 20976, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19272, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19272, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19200, 'shadcn.button + shadcn.ai.chat': 23228, 'shadcn.card + shadcn.ai.chat': 23520, 'shadcn.dialog + shadcn.ai.chat': 26666, 'shadcn.alert-dialog + shadcn.ai.chat': 26289, 'shadcn.badge + shadcn.ai.chat': 23365, 'shadcn.alert + shadcn.ai.chat': 23089, 'shadcn.button-group + shadcn.ai.chat': 25236, 'shadcn.breadcrumb + shadcn.ai.chat': 23754, 'shadcn.pagination + shadcn.ai.chat': 27812, 'shadcn.accordion + shadcn.ai.chat': 26436, 'shadcn.collapsible + shadcn.ai.chat': 24679, 'shadcn.navigation-menu + shadcn.ai.chat': 26828, 'shadcn.menubar + shadcn.ai.chat': 26263, 'shadcn.drawer + shadcn.ai.chat': 27929, 'shadcn.table + shadcn.ai.chat': 23813, 'shadcn.aspect-ratio + shadcn.ai.chat': 23096, 'shadcn.avatar + shadcn.ai.chat': 23558, 'shadcn.avatar-group + shadcn.ai.chat': 23653, 'shadcn.empty + shadcn.ai.chat': 24151, 'shadcn.item + shadcn.ai.chat': 24540, 'shadcn.item-group + shadcn.ai.chat': 24275, 'shadcn.progress + shadcn.ai.chat': 23118, 'shadcn.typography + shadcn.ai.chat': 23228, 'shadcn.bubble + shadcn.ai.chat': 24496, 'shadcn.kbd + shadcn.ai.chat': 23116, 'shadcn.label + shadcn.ai.chat': 22726, 'shadcn.marker + shadcn.ai.chat': 23210, 'shadcn.message + shadcn.ai.chat': 24663, 'shadcn.attachment + shadcn.ai.chat': 25805, 'shadcn.attachment-group + shadcn.ai.chat': 27375, 'shadcn.separator + shadcn.ai.chat': 22745, 'shadcn.skeleton + shadcn.ai.chat': 22942, 'shadcn.spinner + shadcn.ai.chat': 22864, 'shadcn.field-layout + shadcn.ai.chat': 23829, 'shadcn.field-text + shadcn.ai.chat': 22862, 'shadcn.field-separator + shadcn.ai.chat': 23080, 'shadcn.form + shadcn.ai.chat': 24302, 'shadcn.field + shadcn.ai.chat': 23595, 'shadcn.textarea + shadcn.ai.chat': 23562, 'shadcn.input-group + shadcn.ai.chat': 23493, 'shadcn.input + shadcn.ai.chat': 23560, 'shadcn.native-select + shadcn.ai.chat': 23667, 'shadcn.checkbox + shadcn.ai.chat': 25155, 'shadcn.radio-group + shadcn.ai.chat': 24476, 'shadcn.slider + shadcn.ai.chat': 23900, 'shadcn.switch + shadcn.ai.chat': 24503, 'shadcn.carousel + shadcn.ai.chat': 26744, 'shadcn.toast + shadcn.ai.chat': 25853, 'shadcn.sonner + shadcn.ai.chat': 25124, 'shadcn.tabs + shadcn.ai.chat': 26599, 'shadcn.toggle + shadcn.ai.chat': 23880, 'shadcn.toggle-group + shadcn.ai.chat': 25093, 'shadcn.trace + shadcn.ai.chat': 22875, 'shadcn.code-block + shadcn.ai.chat': 23253, 'shadcn.questionnaire + shadcn.ai.chat': 31250, 'shadcn.popover + shadcn.ai.chat': 24815, 'shadcn.hover-card + shadcn.ai.chat': 24547, 'shadcn.tooltip + shadcn.ai.chat': 23761, 'shadcn.dropdown-menu + shadcn.ai.chat': 27527, 'shadcn.ai.checkpoint + shadcn.ai.chat': 23925, 'shadcn.ai.confirmation + shadcn.ai.chat': 24913, 'shadcn.ai.suggestion + shadcn.ai.chat': 23974, 'shadcn.ai.reasoning + shadcn.ai.chat': 22984, 'shadcn.ai.tool + shadcn.ai.chat': 22825, 'shadcn.ai.sources + shadcn.ai.chat': 23271, 'shadcn.ai.plan + shadcn.ai.chat': 23561, 'shadcn.ai.task + shadcn.ai.chat': 23209, 'shadcn.ai.queue + shadcn.ai.chat': 23781, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25116, 'shadcn.ai.terminal + shadcn.ai.chat': 22992, 'shadcn.ai.file-tree + shadcn.ai.chat': 26228, 'shadcn.ai.context + shadcn.ai.chat': 25177, 'shadcn.ai.inline-citation + shadcn.ai.chat': 25580, 'shadcn.ai.test-results + shadcn.ai.chat': 24744, 'shadcn.ai.subagent + shadcn.ai.chat': 24647, 'shadcn.ai.model-selector + shadcn.ai.chat': 30701, 'shadcn.ai.prompt-input + shadcn.ai.chat': 30701, 'shadcn.drawer + shadcn.ai.stack-trace': 16785, 'shadcn.questionnaire + shadcn.ai.stack-trace': 19531, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16692, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21638, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21638, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25198 },
  'rhea': { 'shadcn.card + shadcn.ai.model-selector': 16553, 'shadcn.card + shadcn.ai.prompt-input': 16553, 'shadcn.dialog + shadcn.questionnaire': 17399, 'shadcn.dialog + shadcn.ai.model-selector': 20117, 'shadcn.dialog + shadcn.ai.prompt-input': 20117, 'shadcn.alert-dialog + shadcn.questionnaire': 16769, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19400, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19400, 'shadcn.badge + shadcn.ai.model-selector': 16127, 'shadcn.badge + shadcn.ai.prompt-input': 16127, 'shadcn.alert + shadcn.ai.model-selector': 16003, 'shadcn.alert + shadcn.ai.prompt-input': 16003, 'shadcn.button-group + shadcn.ai.model-selector': 18148, 'shadcn.button-group + shadcn.ai.prompt-input': 18148, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16656, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16656, 'shadcn.pagination + shadcn.questionnaire': 18773, 'shadcn.pagination + shadcn.dropdown-menu': 16169, 'shadcn.pagination + shadcn.ai.model-selector': 21117, 'shadcn.pagination + shadcn.ai.prompt-input': 21117, 'shadcn.accordion + shadcn.questionnaire': 17191, 'shadcn.accordion + shadcn.ai.model-selector': 19188, 'shadcn.accordion + shadcn.ai.prompt-input': 19188, 'shadcn.collapsible + shadcn.ai.model-selector': 18045, 'shadcn.collapsible + shadcn.ai.prompt-input': 18045, 'shadcn.navigation-menu + shadcn.questionnaire': 18556, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19741, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19741, 'shadcn.menubar + shadcn.questionnaire': 18549, 'shadcn.menubar + shadcn.ai.model-selector': 18839, 'shadcn.menubar + shadcn.ai.prompt-input': 18839, 'shadcn.drawer + shadcn.questionnaire': 19225, 'shadcn.drawer + shadcn.dropdown-menu': 16271, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16810, 'shadcn.drawer + shadcn.ai.test-results': 16344, 'shadcn.drawer + shadcn.ai.model-selector': 21485, 'shadcn.drawer + shadcn.ai.prompt-input': 21485, 'shadcn.table + shadcn.ai.model-selector': 16528, 'shadcn.table + shadcn.ai.prompt-input': 16528, 'shadcn.avatar + shadcn.ai.model-selector': 16391, 'shadcn.avatar + shadcn.ai.prompt-input': 16391, 'shadcn.avatar-group + shadcn.ai.model-selector': 16486, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16486, 'shadcn.empty + shadcn.ai.model-selector': 16904, 'shadcn.empty + shadcn.ai.prompt-input': 16904, 'shadcn.item + shadcn.ai.model-selector': 17302, 'shadcn.item + shadcn.ai.prompt-input': 17302, 'shadcn.item-group + shadcn.ai.model-selector': 17035, 'shadcn.item-group + shadcn.ai.prompt-input': 17035, 'shadcn.bubble + shadcn.ai.model-selector': 17284, 'shadcn.bubble + shadcn.ai.prompt-input': 17284, 'shadcn.message + shadcn.ai.model-selector': 18150, 'shadcn.message + shadcn.ai.prompt-input': 18150, 'shadcn.attachment + shadcn.questionnaire': 16714, 'shadcn.attachment + shadcn.ai.model-selector': 18741, 'shadcn.attachment + shadcn.ai.prompt-input': 18741, 'shadcn.attachment-group + shadcn.questionnaire': 18781, 'shadcn.attachment-group + shadcn.ai.model-selector': 20875, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20875, 'shadcn.field-layout + shadcn.ai.model-selector': 16586, 'shadcn.field-layout + shadcn.ai.prompt-input': 16586, 'shadcn.form + shadcn.ai.model-selector': 16955, 'shadcn.form + shadcn.ai.prompt-input': 16955, 'shadcn.field + shadcn.ai.model-selector': 16227, 'shadcn.field + shadcn.ai.prompt-input': 16227, 'shadcn.textarea + shadcn.ai.model-selector': 16194, 'shadcn.textarea + shadcn.ai.prompt-input': 16194, 'shadcn.input-group + shadcn.ai.model-selector': 16181, 'shadcn.input-group + shadcn.ai.prompt-input': 16181, 'shadcn.input + shadcn.ai.model-selector': 16192, 'shadcn.input + shadcn.ai.prompt-input': 16192, 'shadcn.native-select + shadcn.ai.model-selector': 16201, 'shadcn.native-select + shadcn.ai.prompt-input': 16201, 'shadcn.checkbox + shadcn.ai.model-selector': 17445, 'shadcn.checkbox + shadcn.ai.prompt-input': 17445, 'shadcn.radio-group + shadcn.ai.model-selector': 17007, 'shadcn.radio-group + shadcn.ai.prompt-input': 17007, 'shadcn.slider + shadcn.ai.model-selector': 16696, 'shadcn.slider + shadcn.ai.prompt-input': 16696, 'shadcn.switch + shadcn.ai.model-selector': 17273, 'shadcn.switch + shadcn.ai.prompt-input': 17273, 'shadcn.carousel + shadcn.questionnaire': 17924, 'shadcn.carousel + shadcn.ai.model-selector': 19950, 'shadcn.carousel + shadcn.ai.prompt-input': 19950, 'shadcn.toast + shadcn.questionnaire': 16756, 'shadcn.toast + shadcn.ai.model-selector': 18830, 'shadcn.toast + shadcn.ai.prompt-input': 18830, 'shadcn.sonner + shadcn.ai.model-selector': 17969, 'shadcn.sonner + shadcn.ai.prompt-input': 17969, 'shadcn.tabs + shadcn.questionnaire': 17053, 'shadcn.tabs + shadcn.ai.model-selector': 19184, 'shadcn.tabs + shadcn.ai.prompt-input': 19184, 'shadcn.toggle + shadcn.ai.model-selector': 16764, 'shadcn.toggle + shadcn.ai.prompt-input': 16764, 'shadcn.toggle-group + shadcn.questionnaire': 16030, 'shadcn.toggle-group + shadcn.ai.model-selector': 18067, 'shadcn.toggle-group + shadcn.ai.prompt-input': 18067, 'shadcn.trace + shadcn.ai.model-selector': 17494, 'shadcn.trace + shadcn.ai.prompt-input': 17494, 'shadcn.code-block + shadcn.questionnaire': 17126, 'shadcn.code-block + shadcn.ai.model-selector': 19153, 'shadcn.code-block + shadcn.ai.prompt-input': 19153, 'shadcn.questionnaire + shadcn.hover-card': 16293, 'shadcn.questionnaire + shadcn.dropdown-menu': 19477, 'shadcn.questionnaire + shadcn.ai.tool': 17168, 'shadcn.questionnaire + shadcn.ai.sources': 16053, 'shadcn.questionnaire + shadcn.ai.plan': 16211, 'shadcn.questionnaire + shadcn.ai.queue': 16656, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 19748, 'shadcn.questionnaire + shadcn.ai.terminal': 17575, 'shadcn.questionnaire + shadcn.ai.file-tree': 17487, 'shadcn.questionnaire + shadcn.ai.context': 16931, 'shadcn.questionnaire + shadcn.ai.inline-citation': 17415, 'shadcn.questionnaire + shadcn.ai.test-results': 19285, 'shadcn.questionnaire + shadcn.ai.subagent': 17295, 'shadcn.questionnaire + shadcn.ai.model-selector': 24674, 'shadcn.questionnaire + shadcn.ai.prompt-input': 24674, 'shadcn.popover + shadcn.ai.model-selector': 17477, 'shadcn.popover + shadcn.ai.prompt-input': 17477, 'shadcn.hover-card + shadcn.ai.model-selector': 17486, 'shadcn.hover-card + shadcn.ai.prompt-input': 17486, 'shadcn.tooltip + shadcn.ai.model-selector': 17538, 'shadcn.tooltip + shadcn.ai.prompt-input': 17538, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16792, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16332, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19866, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19866, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16816, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16816, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17742, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17742, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17098, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17098, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17716, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17716, 'shadcn.ai.tool + shadcn.ai.model-selector': 19167, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19167, 'shadcn.ai.sources + shadcn.ai.model-selector': 18052, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18052, 'shadcn.ai.plan + shadcn.ai.model-selector': 18216, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18216, 'shadcn.ai.task + shadcn.ai.model-selector': 17807, 'shadcn.ai.task + shadcn.ai.prompt-input': 17807, 'shadcn.ai.queue + shadcn.ai.model-selector': 18656, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18656, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21773, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21773, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19577, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19577, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19440, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19440, 'shadcn.ai.context + shadcn.ai.model-selector': 18250, 'shadcn.ai.context + shadcn.ai.prompt-input': 18250, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18661, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18661, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21303, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21303, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19323, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19323, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19377, 'shadcn.button + shadcn.ai.chat': 23709, 'shadcn.card + shadcn.ai.chat': 24201, 'shadcn.dialog + shadcn.ai.chat': 27673, 'shadcn.alert-dialog + shadcn.ai.chat': 27016, 'shadcn.badge + shadcn.ai.chat': 23846, 'shadcn.alert + shadcn.ai.chat': 23571, 'shadcn.button-group + shadcn.ai.chat': 25717, 'shadcn.breadcrumb + shadcn.ai.chat': 24297, 'shadcn.pagination + shadcn.ai.chat': 28447, 'shadcn.accordion + shadcn.ai.chat': 26937, 'shadcn.collapsible + shadcn.ai.chat': 25314, 'shadcn.navigation-menu + shadcn.ai.chat': 27301, 'shadcn.menubar + shadcn.ai.chat': 26858, 'shadcn.drawer + shadcn.ai.chat': 28676, 'shadcn.table + shadcn.ai.chat': 24294, 'shadcn.aspect-ratio + shadcn.ai.chat': 23577, 'shadcn.avatar + shadcn.ai.chat': 24039, 'shadcn.avatar-group + shadcn.ai.chat': 24134, 'shadcn.empty + shadcn.ai.chat': 24632, 'shadcn.item + shadcn.ai.chat': 25036, 'shadcn.item-group + shadcn.ai.chat': 24771, 'shadcn.progress + shadcn.ai.chat': 23598, 'shadcn.typography + shadcn.ai.chat': 23709, 'shadcn.bubble + shadcn.ai.chat': 24978, 'shadcn.kbd + shadcn.ai.chat': 23598, 'shadcn.label + shadcn.ai.chat': 23207, 'shadcn.marker + shadcn.ai.chat': 23691, 'shadcn.message + shadcn.ai.chat': 25298, 'shadcn.attachment + shadcn.ai.chat': 26441, 'shadcn.attachment-group + shadcn.ai.chat': 28012, 'shadcn.separator + shadcn.ai.chat': 23226, 'shadcn.skeleton + shadcn.ai.chat': 23423, 'shadcn.spinner + shadcn.ai.chat': 23345, 'shadcn.field-layout + shadcn.ai.chat': 24311, 'shadcn.field-text + shadcn.ai.chat': 23343, 'shadcn.field-separator + shadcn.ai.chat': 23561, 'shadcn.form + shadcn.ai.chat': 24685, 'shadcn.field + shadcn.ai.chat': 23978, 'shadcn.textarea + shadcn.ai.chat': 23945, 'shadcn.input-group + shadcn.ai.chat': 23935, 'shadcn.input + shadcn.ai.chat': 23943, 'shadcn.native-select + shadcn.ai.chat': 23952, 'shadcn.checkbox + shadcn.ai.chat': 25204, 'shadcn.radio-group + shadcn.ai.chat': 24770, 'shadcn.slider + shadcn.ai.chat': 24451, 'shadcn.switch + shadcn.ai.chat': 25033, 'shadcn.carousel + shadcn.ai.chat': 27640, 'shadcn.toast + shadcn.ai.chat': 26409, 'shadcn.sonner + shadcn.ai.chat': 25605, 'shadcn.tabs + shadcn.ai.chat': 26677, 'shadcn.toggle + shadcn.ai.chat': 24393, 'shadcn.toggle-group + shadcn.ai.chat': 25670, 'shadcn.trace + shadcn.ai.chat': 23356, 'shadcn.code-block + shadcn.ai.chat': 23734, 'shadcn.questionnaire + shadcn.ai.chat': 32187, 'shadcn.popover + shadcn.ai.chat': 25318, 'shadcn.hover-card + shadcn.ai.chat': 25095, 'shadcn.tooltip + shadcn.ai.chat': 24242, 'shadcn.dropdown-menu + shadcn.ai.chat': 28065, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24408, 'shadcn.ai.confirmation + shadcn.ai.chat': 25415, 'shadcn.ai.suggestion + shadcn.ai.chat': 24454, 'shadcn.ai.reasoning + shadcn.ai.chat': 23465, 'shadcn.ai.tool + shadcn.ai.chat': 23306, 'shadcn.ai.sources + shadcn.ai.chat': 23753, 'shadcn.ai.plan + shadcn.ai.chat': 24042, 'shadcn.ai.task + shadcn.ai.chat': 23690, 'shadcn.ai.queue + shadcn.ai.chat': 24262, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25598, 'shadcn.ai.terminal + shadcn.ai.chat': 23473, 'shadcn.ai.file-tree + shadcn.ai.chat': 26860, 'shadcn.ai.context + shadcn.ai.chat': 25723, 'shadcn.ai.inline-citation + shadcn.ai.chat': 26284, 'shadcn.ai.test-results + shadcn.ai.chat': 25226, 'shadcn.ai.subagent + shadcn.ai.chat': 25128, 'shadcn.ai.model-selector + shadcn.ai.chat': 31315, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31315, 'shadcn.drawer + shadcn.ai.stack-trace': 17002, 'shadcn.questionnaire + shadcn.ai.stack-trace': 19938, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16982, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21966, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21966, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25681 },
}
const HEAVIEST_PAIR: Record<StyleName, [string, number]> = {
  'new-york': ['shadcn.breadcrumb + shadcn.ai.model-selector', 15965],
  'nova': ['shadcn.alert + shadcn.ai.model-selector', 15955],
  'rhea': ['shadcn.button + shadcn.ai.model-selector', 15995],
}
// each block's page from `pageOf([id])`: its plain look, or the look `PLAIN` and `CONTROLS` name (a control in the form `pageOf` builds), css bytes
// task M3: the dialog 12,000 to 11,871 and the alert dialog 9,278 to 9,149 (-129 each: the dialog is the panel itself, no full-screen layer and no overlay node)
const BLOCK_BYTES: Record<string, number> = {
  'shadcn.questionnaire': 13324,
  'shadcn.trace': 5293,
  'shadcn.ai.checkpoint': 5444,
  'shadcn.ai.confirmation': 7022,
  'shadcn.ai.reasoning': 5515,
  'shadcn.ai.sources': 5845,
  'shadcn.ai.suggestion': 5621,
  'shadcn.ai.tool': 7078,
  'shadcn.ai.chain-of-thought': 9476,
  'shadcn.ai.context': 7587,
  'shadcn.ai.inline-citation': 6258,
  'shadcn.ai.test-results': 9168,
  'shadcn.ai.subagent': 6805,
  'shadcn.ai.model-selector': 14648,
  'shadcn.ai.prompt-input': 14648,
  'shadcn.ai.chat': 22644,
  'shadcn.ai.plan': 6004,
  'shadcn.ai.file-tree': 6362,
  'shadcn.ai.queue': 6444,
  'shadcn.ai.stack-trace': 9815,
  'shadcn.ai.task': 5606,
  'shadcn.ai.terminal': 7483,

  'shadcn.code-block': 7063,
  'shadcn.button': 3576,
  'shadcn.card': 3461,
  'shadcn.dialog': 8345,
  'shadcn.drawer': 10235,
  'shadcn.menubar': 7893,
  'shadcn.navigation-menu': 8362,
  'shadcn.alert-dialog': 8024,
  'shadcn.badge': 3437,
  'shadcn.alert': 3379,
  'shadcn.button-group': 6449,
  'shadcn.breadcrumb': 4227,
  'shadcn.pagination': 7751,
  'shadcn.accordion': 6815,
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
  'shadcn.carousel': 8329,
  'shadcn.toast': 7828,
  'shadcn.sonner': 7095,
  'shadcn.popover': 6825,
  'shadcn.hover-card': 5562,
  'shadcn.tooltip': 6294,
  'shadcn.dropdown-menu': 9909,
  'shadcn.tabs': 7402,
  'shadcn.toggle': 4699,
  'shadcn.toggle-group': 6028,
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
const ALL_BLOCKS_PAGE = 51791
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
test.todo('gap page-css-ceiling: one page holding every block is 51791 B, 35791 over core\'s 16,000 B per-page css ceiling')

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
const TWO_CARD_PAGE = 24550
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
test.todo('gap page-css-ceiling: the kit page with two cards (with-card-action, with-action) is 24550 B, 8550 over core\'s 16,000 B per-page css ceiling')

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
const QUESTIONNAIRE_PAGES: Record<string, number> = { 'new-york steps': 13_324, 'new-york animated': 13_785, 'nova steps': 13_335, 'nova animated': 13_796, 'rhea steps': 13_377, 'rhea animated': 13_838 }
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
