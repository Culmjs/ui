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

test.todo('gap page-css-ceiling: new-york: shadcn.button + shadcn.ai.chat on one page is 23511 B, 7511 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.card + shadcn.ai.chat on one page is 23962 B, 7962 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.questionnaire on one page is 16309 B, 309 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.model-selector on one page is 18472 B, 2472 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.prompt-input on one page is 18472 B, 2472 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.chat on one page is 26628 B, 10628 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.questionnaire on one page is 16008 B, 8 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 18136 B, 2136 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 18136 B, 2136 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.chat on one page is 26307 B, 10307 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.badge + shadcn.ai.chat on one page is 23566 B, 7566 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert + shadcn.ai.chat on one page is 23613 B, 7613 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.model-selector on one page is 17422 B, 1422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.prompt-input on one page is 17422 B, 1422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.chat on one page is 25546 B, 9546 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.chat on one page is 24158 B, 8158 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.questionnaire on one page is 17054 B, 1054 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.model-selector on one page is 18554 B, 2554 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.prompt-input on one page is 18554 B, 2554 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.chat on one page is 26654 B, 10654 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.questionnaire on one page is 17279 B, 1279 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.model-selector on one page is 18581 B, 2581 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.prompt-input on one page is 18581 B, 2581 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.chat on one page is 26810 B, 10810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.model-selector on one page is 16468 B, 468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.prompt-input on one page is 16468 B, 468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.chat on one page is 24509 B, 8509 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.questionnaire on one page is 18372 B, 2372 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19141 B, 3141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19141 B, 3141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.chat on one page is 27170 B, 11170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.questionnaire on one page is 18087 B, 2087 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.model-selector on one page is 18268 B, 2268 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.prompt-input on one page is 18268 B, 2268 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.chat on one page is 26739 B, 10739 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.questionnaire on one page is 18582 B, 2582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.stack-trace on one page is 16793 B, 793 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.test-results on one page is 16135 B, 135 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.model-selector on one page is 20426 B, 4426 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.prompt-input on one page is 20426 B, 4426 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chat on one page is 28112 B, 12112 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.chat on one page is 24189 B, 8189 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23452 B, 7452 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar + shadcn.ai.chat on one page is 23674 B, 7674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar-group + shadcn.ai.chat on one page is 24799 B, 8799 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.model-selector on one page is 16359 B, 359 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.prompt-input on one page is 16359 B, 359 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.chat on one page is 24434 B, 8434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.model-selector on one page is 16922 B, 922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.prompt-input on one page is 16922 B, 922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.chat on one page is 25148 B, 9148 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.model-selector on one page is 16608 B, 608 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.prompt-input on one page is 16608 B, 608 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.chat on one page is 24691 B, 8691 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.progress + shadcn.ai.chat on one page is 23798 B, 7798 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.typography + shadcn.ai.chat on one page is 23688 B, 7688 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.model-selector on one page is 16627 B, 627 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.prompt-input on one page is 16627 B, 627 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.chat on one page is 24758 B, 8758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.kbd + shadcn.ai.chat on one page is 23500 B, 7500 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.label + shadcn.ai.chat on one page is 23102 B, 7102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.marker + shadcn.ai.chat on one page is 23586 B, 7586 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.model-selector on one page is 16958 B, 958 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.prompt-input on one page is 16958 B, 958 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.chat on one page is 24799 B, 8799 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.questionnaire on one page is 16237 B, 237 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.model-selector on one page is 17817 B, 1817 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.prompt-input on one page is 17817 B, 1817 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.chat on one page is 26810 B, 10810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.questionnaire on one page is 18282 B, 2282 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.model-selector on one page is 19810 B, 3810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 19810 B, 3810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.chat on one page is 27375 B, 11375 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.separator + shadcn.ai.chat on one page is 23121 B, 7121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.skeleton + shadcn.ai.chat on one page is 23319 B, 7319 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.spinner + shadcn.ai.chat on one page is 23240 B, 7240 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.chat on one page is 23892 B, 7892 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-text + shadcn.ai.chat on one page is 23238 B, 7238 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-separator + shadcn.ai.chat on one page is 24275 B, 8275 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.model-selector on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.prompt-input on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.chat on one page is 24472 B, 8472 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field + shadcn.ai.chat on one page is 23824 B, 7824 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.textarea + shadcn.ai.chat on one page is 23791 B, 7791 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.chat on one page is 23681 B, 7681 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input + shadcn.ai.chat on one page is 23789 B, 7789 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.chat on one page is 23798 B, 7798 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.questionnaire on one page is 16081 B, 81 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.model-selector on one page is 17114 B, 1114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17114 B, 1114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.chat on one page is 25528 B, 9528 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.model-selector on one page is 16634 B, 634 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.prompt-input on one page is 16634 B, 634 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.chat on one page is 25116 B, 9116 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.chat on one page is 24284 B, 8284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.model-selector on one page is 16678 B, 678 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.prompt-input on one page is 16678 B, 678 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.chat on one page is 24948 B, 8948 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.questionnaire on one page is 17618 B, 1618 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.model-selector on one page is 19074 B, 3074 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.prompt-input on one page is 19074 B, 3074 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.chat on one page is 27196 B, 11196 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.questionnaire on one page is 16484 B, 484 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.model-selector on one page is 17942 B, 1942 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.prompt-input on one page is 17942 B, 1942 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.chat on one page is 26091 B, 10091 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.model-selector on one page is 17312 B, 1312 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.prompt-input on one page is 17312 B, 1312 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.chat on one page is 25473 B, 9473 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.questionnaire on one page is 17362 B, 1362 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.model-selector on one page is 19053 B, 3053 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.prompt-input on one page is 19053 B, 3053 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.chat on one page is 26975 B, 10975 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.model-selector on one page is 16280 B, 280 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.prompt-input on one page is 16280 B, 280 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.chat on one page is 24338 B, 8338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.questionnaire on one page is 16096 B, 96 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17607 B, 1607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17607 B, 1607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.chat on one page is 25639 B, 9639 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.model-selector on one page is 16976 B, 976 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.prompt-input on one page is 16976 B, 976 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.chat on one page is 23520 B, 7520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.questionnaire on one page is 16983 B, 983 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.model-selector on one page is 18615 B, 2615 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.prompt-input on one page is 18615 B, 2615 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.chat on one page is 23892 B, 7892 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.dropdown-menu on one page is 18673 B, 2673 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.tool on one page is 17027 B, 1027 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.plan on one page is 16070 B, 70 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.queue on one page is 16515 B, 515 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 19456 B, 3456 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.terminal on one page is 17434 B, 1434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 19797 B, 3797 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.file-tree on one page is 16526 B, 526 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.context on one page is 16623 B, 623 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.inline-citation on one page is 16666 B, 666 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.test-results on one page is 19144 B, 3144 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.subagent on one page is 16879 B, 879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.model-selector on one page is 23621 B, 7621 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 23621 B, 7621 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chat on one page is 31328 B, 15328 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.model-selector on one page is 16629 B, 629 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.prompt-input on one page is 16629 B, 629 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.chat on one page is 25121 B, 9121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.model-selector on one page is 16745 B, 745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.prompt-input on one page is 16745 B, 745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.chat on one page is 24790 B, 8790 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.model-selector on one page is 16859 B, 859 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.prompt-input on one page is 16859 B, 859 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.chat on one page is 24110 B, 8110 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16359 B, 359 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16561 B, 561 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19028 B, 3028 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19028 B, 3028 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chat on one page is 27750 B, 11750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16158 B, 158 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16158 B, 158 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24275 B, 8275 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17422 B, 1422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17422 B, 1422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25318 B, 9318 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24322 B, 8322 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17198 B, 1198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17198 B, 1198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23360 B, 7360 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.model-selector on one page is 18728 B, 2728 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 18728 B, 2728 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.chat on one page is 23201 B, 7201 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.model-selector on one page is 17532 B, 1532 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 17532 B, 1532 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.chat on one page is 23648 B, 7648 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.model-selector on one page is 17696 B, 1696 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 17696 B, 1696 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.chat on one page is 23937 B, 7937 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.model-selector on one page is 17289 B, 1289 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17289 B, 1289 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.chat on one page is 23585 B, 7585 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18136 B, 2136 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18136 B, 2136 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.chat on one page is 24165 B, 8165 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21179 B, 5179 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21179 B, 5179 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25342 B, 9342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19138 B, 3138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19138 B, 3138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.chat on one page is 23368 B, 7368 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21523 B, 5523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21523 B, 5523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25576 B, 9576 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 17854 B, 1854 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 17854 B, 1854 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26034 B, 10034 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.model-selector on one page is 17523 B, 1523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.prompt-input on one page is 17523 B, 1523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.chat on one page is 25523 B, 9523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 17454 B, 1454 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 17454 B, 1454 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 25647 B, 9647 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 20860 B, 4860 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 20860 B, 4860 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.chat on one page is 25121 B, 9121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 18524 B, 2524 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 18524 B, 2524 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.chat on one page is 24748 B, 8748 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 18384 B, 2384 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.chat on one page is 30644 B, 14644 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 30644 B, 14644 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button + shadcn.ai.chat on one page is 23632 B, 7632 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.model-selector on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.prompt-input on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.chat on one page is 24185 B, 8185 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.questionnaire on one page is 16948 B, 948 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.model-selector on one page is 19846 B, 3846 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.prompt-input on one page is 19846 B, 3846 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.chat on one page is 27070 B, 11070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.questionnaire on one page is 16629 B, 629 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19255 B, 3255 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19255 B, 3255 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.chat on one page is 26693 B, 10693 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.model-selector on one page is 16228 B, 228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.prompt-input on one page is 16228 B, 228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.chat on one page is 23769 B, 7769 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert + shadcn.ai.chat on one page is 23493 B, 7493 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.model-selector on one page is 18249 B, 2249 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.prompt-input on one page is 18249 B, 2249 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.chat on one page is 25640 B, 9640 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16695 B, 695 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16695 B, 695 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.chat on one page is 24158 B, 8158 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.questionnaire on one page is 18733 B, 2733 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.dropdown-menu on one page is 16004 B, 4 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.model-selector on one page is 21218 B, 5218 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.prompt-input on one page is 21218 B, 5218 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.chat on one page is 28216 B, 12216 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.questionnaire on one page is 17159 B, 1159 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.model-selector on one page is 19299 B, 3299 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.prompt-input on one page is 19299 B, 3299 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.chat on one page is 26975 B, 10975 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.model-selector on one page is 18146 B, 2146 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18146 B, 2146 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.chat on one page is 25083 B, 9083 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.questionnaire on one page is 18200 B, 2200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19850 B, 3850 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19850 B, 3850 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.chat on one page is 27232 B, 11232 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.questionnaire on one page is 18036 B, 2036 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.model-selector on one page is 18826 B, 2826 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.prompt-input on one page is 18826 B, 2826 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.chat on one page is 26667 B, 10667 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.questionnaire on one page is 18919 B, 2919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16594 B, 594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.stack-trace on one page is 16785 B, 785 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.test-results on one page is 16128 B, 128 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.model-selector on one page is 21318 B, 5318 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.prompt-input on one page is 21318 B, 5318 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chat on one page is 28333 B, 12333 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.model-selector on one page is 16629 B, 629 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.prompt-input on one page is 16629 B, 629 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.chat on one page is 24217 B, 8217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23500 B, 7500 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.model-selector on one page is 16492 B, 492 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.prompt-input on one page is 16492 B, 492 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.chat on one page is 23962 B, 7962 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16587 B, 587 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16587 B, 587 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.chat on one page is 24057 B, 8057 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.model-selector on one page is 17005 B, 1005 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.prompt-input on one page is 17005 B, 1005 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.chat on one page is 24639 B, 8639 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.model-selector on one page is 17388 B, 1388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.prompt-input on one page is 17388 B, 1388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.chat on one page is 24944 B, 8944 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.model-selector on one page is 17121 B, 1121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.prompt-input on one page is 17121 B, 1121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.chat on one page is 24679 B, 8679 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.progress + shadcn.ai.chat on one page is 23522 B, 7522 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.typography + shadcn.ai.chat on one page is 23632 B, 7632 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.model-selector on one page is 17262 B, 1262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.prompt-input on one page is 17262 B, 1262 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.chat on one page is 24778 B, 8778 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.kbd + shadcn.ai.chat on one page is 23520 B, 7520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.label + shadcn.ai.chat on one page is 23130 B, 7130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.marker + shadcn.ai.chat on one page is 23613 B, 7613 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.model-selector on one page is 18248 B, 2248 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.prompt-input on one page is 18248 B, 2248 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.chat on one page is 25067 B, 9067 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.questionnaire on one page is 16594 B, 594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.model-selector on one page is 18841 B, 2841 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.prompt-input on one page is 18841 B, 2841 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.chat on one page is 26209 B, 10209 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.questionnaire on one page is 18739 B, 2739 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20972 B, 4972 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20972 B, 4972 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.chat on one page is 27779 B, 11779 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.separator + shadcn.ai.chat on one page is 23149 B, 7149 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.skeleton + shadcn.ai.chat on one page is 23346 B, 7346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.spinner + shadcn.ai.chat on one page is 23268 B, 7268 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.model-selector on one page is 16686 B, 686 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16686 B, 686 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.chat on one page is 24233 B, 8233 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-text + shadcn.ai.chat on one page is 23266 B, 7266 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-separator + shadcn.ai.chat on one page is 23484 B, 7484 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.model-selector on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.prompt-input on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.chat on one page is 24584 B, 8584 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.model-selector on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.prompt-input on one page is 16450 B, 450 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.chat on one page is 23877 B, 7877 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.model-selector on one page is 16269 B, 269 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.prompt-input on one page is 16269 B, 269 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.chat on one page is 23844 B, 7844 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.model-selector on one page is 16441 B, 441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.prompt-input on one page is 16441 B, 441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.chat on one page is 24158 B, 8158 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.model-selector on one page is 16267 B, 267 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.prompt-input on one page is 16267 B, 267 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.chat on one page is 23906 B, 7906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.model-selector on one page is 16526 B, 526 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.prompt-input on one page is 16526 B, 526 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.chat on one page is 23949 B, 7949 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.questionnaire on one page is 16238 B, 238 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.model-selector on one page is 17854 B, 1854 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17854 B, 1854 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.chat on one page is 25437 B, 9437 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.model-selector on one page is 17312 B, 1312 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.prompt-input on one page is 17312 B, 1312 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.chat on one page is 24758 B, 8758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.model-selector on one page is 16727 B, 727 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.prompt-input on one page is 16727 B, 727 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.chat on one page is 24304 B, 8304 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.model-selector on one page is 17325 B, 1325 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.prompt-input on one page is 17325 B, 1325 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.chat on one page is 24907 B, 8907 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.questionnaire on one page is 17469 B, 1469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.model-selector on one page is 19634 B, 3634 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.prompt-input on one page is 19634 B, 3634 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.chat on one page is 27148 B, 11148 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.questionnaire on one page is 16713 B, 713 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.model-selector on one page is 19010 B, 3010 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.prompt-input on one page is 19010 B, 3010 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.chat on one page is 26257 B, 10257 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.model-selector on one page is 18070 B, 2070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.prompt-input on one page is 18070 B, 2070 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.chat on one page is 25528 B, 9528 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.questionnaire on one page is 17377 B, 1377 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.model-selector on one page is 19688 B, 3688 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.prompt-input on one page is 19688 B, 3688 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.chat on one page is 27205 B, 11205 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.model-selector on one page is 16833 B, 833 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.prompt-input on one page is 16833 B, 833 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.chat on one page is 24284 B, 8284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.model-selector on one page is 18072 B, 2072 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 18072 B, 2072 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.chat on one page is 25640 B, 9640 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.model-selector on one page is 17412 B, 1412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.prompt-input on one page is 17412 B, 1412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.chat on one page is 23279 B, 7279 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.questionnaire on one page is 16682 B, 682 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.model-selector on one page is 18852 B, 2852 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.prompt-input on one page is 18852 B, 2852 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.chat on one page is 23657 B, 7657 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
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
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.model-selector on one page is 24403 B, 8403 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 24403 B, 8403 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chat on one page is 31654 B, 15654 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.model-selector on one page is 17526 B, 1526 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.prompt-input on one page is 17526 B, 1526 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.chat on one page is 25219 B, 9219 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.model-selector on one page is 17520 B, 1520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17520 B, 1520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.chat on one page is 24951 B, 8951 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.model-selector on one page is 17638 B, 1638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17638 B, 1638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.chat on one page is 24165 B, 8165 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16503 B, 503 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16692 B, 692 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16043 B, 43 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19909 B, 3909 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19909 B, 3909 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28139 B, 12139 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16915 B, 915 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16915 B, 915 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24329 B, 8329 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17822 B, 1822 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17822 B, 1822 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25317 B, 9317 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17200 B, 1200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17200 B, 1200 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24378 B, 8378 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17815 B, 1815 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17815 B, 1815 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23388 B, 7388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.model-selector on one page is 18991 B, 2991 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 18991 B, 2991 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.chat on one page is 23229 B, 7229 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18239 B, 2239 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18239 B, 2239 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.chat on one page is 23675 B, 7675 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18315 B, 2315 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18315 B, 2315 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.chat on one page is 23906 B, 7906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.model-selector on one page is 17906 B, 1906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17906 B, 1906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.chat on one page is 23613 B, 7613 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18755 B, 2755 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18755 B, 2755 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.chat on one page is 24387 B, 8387 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21594 B, 5594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21594 B, 5594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25520 B, 9520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19401 B, 3401 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19401 B, 3401 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.chat on one page is 23657 B, 7657 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21786 B, 5786 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21786 B, 5786 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25602 B, 9602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19544 B, 3544 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19544 B, 3544 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26632 B, 10632 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.model-selector on one page is 18286 B, 2286 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18286 B, 2286 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.chat on one page is 25581 B, 9581 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18841 B, 2841 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18841 B, 2841 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26068 B, 10068 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21124 B, 5124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21124 B, 5124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.chat on one page is 25148 B, 9148 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19420 B, 3420 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19420 B, 3420 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.chat on one page is 25051 B, 9051 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19348 B, 3348 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31409 B, 15409 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31409 B, 15409 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button + shadcn.ai.chat on one page is 24189 B, 8189 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.model-selector on one page is 16642 B, 642 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.prompt-input on one page is 16642 B, 642 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.chat on one page is 24546 B, 8546 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.questionnaire on one page is 17399 B, 1399 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.model-selector on one page is 20206 B, 4206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.prompt-input on one page is 20206 B, 4206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.chat on one page is 28018 B, 12018 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.questionnaire on one page is 16769 B, 769 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19489 B, 3489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19489 B, 3489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.chat on one page is 27361 B, 11361 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.model-selector on one page is 16216 B, 216 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.prompt-input on one page is 16216 B, 216 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.chat on one page is 24191 B, 8191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.model-selector on one page is 16092 B, 92 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.prompt-input on one page is 16092 B, 92 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.chat on one page is 23916 B, 7916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.model-selector on one page is 18237 B, 2237 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.prompt-input on one page is 18237 B, 2237 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.chat on one page is 26062 B, 10062 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16745 B, 745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16745 B, 745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.chat on one page is 24642 B, 8642 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.questionnaire on one page is 18773 B, 2773 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.dropdown-menu on one page is 16169 B, 169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.model-selector on one page is 21206 B, 5206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.prompt-input on one page is 21206 B, 5206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.chat on one page is 28792 B, 12792 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.questionnaire on one page is 17191 B, 1191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.model-selector on one page is 19277 B, 3277 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.prompt-input on one page is 19277 B, 3277 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.chat on one page is 27282 B, 11282 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.model-selector on one page is 18134 B, 2134 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18134 B, 2134 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.chat on one page is 25659 B, 9659 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.questionnaire on one page is 18556 B, 2556 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19830 B, 3830 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19830 B, 3830 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.chat on one page is 27646 B, 11646 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.questionnaire on one page is 18549 B, 2549 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.model-selector on one page is 18928 B, 2928 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.prompt-input on one page is 18928 B, 2928 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.chat on one page is 27203 B, 11203 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.questionnaire on one page is 19225 B, 3225 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.dropdown-menu on one page is 16271 B, 271 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16810 B, 810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.stack-trace on one page is 17002 B, 1002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.test-results on one page is 16492 B, 492 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.model-selector on one page is 21574 B, 5574 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.prompt-input on one page is 21574 B, 5574 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chat on one page is 29021 B, 13021 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.model-selector on one page is 16617 B, 617 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.prompt-input on one page is 16617 B, 617 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.chat on one page is 24639 B, 8639 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23922 B, 7922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.model-selector on one page is 16480 B, 480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.prompt-input on one page is 16480 B, 480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.chat on one page is 24384 B, 8384 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16575 B, 575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16575 B, 575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.chat on one page is 24479 B, 8479 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.model-selector on one page is 16993 B, 993 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.prompt-input on one page is 16993 B, 993 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.chat on one page is 24977 B, 8977 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.model-selector on one page is 17391 B, 1391 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.prompt-input on one page is 17391 B, 1391 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.chat on one page is 25256 B, 9256 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.model-selector on one page is 17124 B, 1124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.prompt-input on one page is 17124 B, 1124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.chat on one page is 25116 B, 9116 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.progress + shadcn.ai.chat on one page is 23943 B, 7943 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.typography + shadcn.ai.chat on one page is 24189 B, 8189 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.model-selector on one page is 17251 B, 1251 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.prompt-input on one page is 17251 B, 1251 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.chat on one page is 25201 B, 9201 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.kbd + shadcn.ai.chat on one page is 23943 B, 7943 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.label + shadcn.ai.chat on one page is 23552 B, 7552 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.marker + shadcn.ai.chat on one page is 24035 B, 8035 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.model-selector on one page is 18239 B, 2239 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.prompt-input on one page is 18239 B, 2239 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.chat on one page is 25643 B, 9643 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.questionnaire on one page is 16714 B, 714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.model-selector on one page is 18919 B, 2919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.prompt-input on one page is 18919 B, 2919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.chat on one page is 26786 B, 10786 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.questionnaire on one page is 18781 B, 2781 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20964 B, 4964 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20964 B, 4964 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.chat on one page is 28357 B, 12357 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.separator + shadcn.ai.chat on one page is 23571 B, 7571 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.skeleton + shadcn.ai.chat on one page is 23768 B, 7768 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.spinner + shadcn.ai.chat on one page is 23690 B, 7690 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.model-selector on one page is 16675 B, 675 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16675 B, 675 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.chat on one page is 24656 B, 8656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-text + shadcn.ai.chat on one page is 23688 B, 7688 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-separator + shadcn.ai.chat on one page is 23906 B, 7906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.model-selector on one page is 16922 B, 922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.prompt-input on one page is 16922 B, 922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.chat on one page is 25342 B, 9342 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.model-selector on one page is 16161 B, 161 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.prompt-input on one page is 16161 B, 161 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.chat on one page is 24201 B, 8201 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.model-selector on one page is 16161 B, 161 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.prompt-input on one page is 16161 B, 161 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.chat on one page is 24168 B, 8168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.model-selector on one page is 16392 B, 392 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.prompt-input on one page is 16392 B, 392 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.chat on one page is 24402 B, 8402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.model-selector on one page is 16159 B, 159 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.prompt-input on one page is 16159 B, 159 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.chat on one page is 24166 B, 8166 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.model-selector on one page is 16168 B, 168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.prompt-input on one page is 16168 B, 168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.chat on one page is 24175 B, 8175 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.model-selector on one page is 17412 B, 1412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17412 B, 1412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.chat on one page is 25427 B, 9427 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.model-selector on one page is 16974 B, 974 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.prompt-input on one page is 16974 B, 974 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.chat on one page is 24993 B, 8993 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.model-selector on one page is 16785 B, 785 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.prompt-input on one page is 16785 B, 785 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.chat on one page is 24796 B, 8796 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.model-selector on one page is 17388 B, 1388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.prompt-input on one page is 17388 B, 1388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.chat on one page is 25256 B, 9256 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.questionnaire on one page is 18072 B, 2072 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.model-selector on one page is 20039 B, 4039 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.prompt-input on one page is 20039 B, 4039 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.chat on one page is 27985 B, 11985 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.questionnaire on one page is 16756 B, 756 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.model-selector on one page is 18919 B, 2919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.prompt-input on one page is 18919 B, 2919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.chat on one page is 26754 B, 10754 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.model-selector on one page is 18058 B, 2058 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.prompt-input on one page is 18058 B, 2058 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.chat on one page is 25950 B, 9950 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.questionnaire on one page is 17053 B, 1053 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.model-selector on one page is 19273 B, 3273 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.prompt-input on one page is 19273 B, 3273 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.chat on one page is 27022 B, 11022 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.model-selector on one page is 16853 B, 853 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.prompt-input on one page is 16853 B, 853 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.chat on one page is 24738 B, 8738 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.questionnaire on one page is 16030 B, 30 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.model-selector on one page is 18156 B, 2156 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 18156 B, 2156 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.chat on one page is 26015 B, 10015 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.model-selector on one page is 17583 B, 1583 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.prompt-input on one page is 17583 B, 1583 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.chat on one page is 23701 B, 7701 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.questionnaire on one page is 17126 B, 1126 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.model-selector on one page is 19242 B, 3242 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.prompt-input on one page is 19242 B, 3242 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.chat on one page is 24079 B, 8079 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.hover-card on one page is 16293 B, 293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.dropdown-menu on one page is 19477 B, 3477 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.tool on one page is 17168 B, 1168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.sources on one page is 16053 B, 53 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.plan on one page is 16211 B, 211 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.queue on one page is 16745 B, 745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 19748 B, 3748 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.terminal on one page is 17575 B, 1575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 19938 B, 3938 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.file-tree on one page is 17487 B, 1487 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.context on one page is 16931 B, 931 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.inline-citation on one page is 17415 B, 1415 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.test-results on one page is 19285 B, 3285 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.subagent on one page is 17295 B, 1295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.model-selector on one page is 24763 B, 8763 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 24763 B, 8763 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chat on one page is 32532 B, 16532 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.model-selector on one page is 17566 B, 1566 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.prompt-input on one page is 17566 B, 1566 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.chat on one page is 25663 B, 9663 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.model-selector on one page is 17575 B, 1575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17575 B, 1575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.chat on one page is 25440 B, 9440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.model-selector on one page is 17627 B, 1627 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17627 B, 1627 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.chat on one page is 24907 B, 8907 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16792 B, 792 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16982 B, 982 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16332 B, 332 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19955 B, 3955 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19955 B, 3955 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28619 B, 12619 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16922 B, 922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16922 B, 922 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24753 B, 8753 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17831 B, 1831 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17831 B, 1831 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25760 B, 9760 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17187 B, 1187 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17187 B, 1187 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24799 B, 8799 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17805 B, 1805 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17805 B, 1805 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23810 B, 7810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19256 B, 3256 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19256 B, 3256 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.chat on one page is 23651 B, 7651 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18141 B, 2141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18141 B, 2141 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.chat on one page is 24098 B, 8098 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18305 B, 2305 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18305 B, 2305 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.chat on one page is 24387 B, 8387 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.model-selector on one page is 17896 B, 1896 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17896 B, 1896 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.chat on one page is 24035 B, 8035 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18745 B, 2745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18745 B, 2745 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.chat on one page is 24607 B, 8607 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21862 B, 5862 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21862 B, 5862 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25943 B, 9943 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19666 B, 3666 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19666 B, 3666 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.chat on one page is 24079 B, 8079 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 22055 B, 6055 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 22055 B, 6055 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 26026 B, 10026 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19529 B, 3529 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19529 B, 3529 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.chat on one page is 27205 B, 11205 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.model-selector on one page is 18339 B, 2339 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18339 B, 2339 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.chat on one page is 26068 B, 10068 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18750 B, 2750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18750 B, 2750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26629 B, 10629 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21392 B, 5392 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21392 B, 5392 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.chat on one page is 25571 B, 9571 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19412 B, 3412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19412 B, 3412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.chat on one page is 25473 B, 9473 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19466 B, 3466 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31898 B, 15898 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31898 B, 15898 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')

// Task 12 pins, re-measured on beta.9: the three over-ceiling pages above did not move since Task 10's fix round 1 (19,112, 43,327 and 21,115 B). The empty page, the heaviest pair and each block alone are pinned here for the first time. The README quotes only the pins of this file.
const EMPTY_PAGE = 2_430
// Two pairs are over the ceiling since the dialog's fade and its demo fields' transition (task M2): core refuses a page that holds them together. Pinned as the over-ceiling pages are, with a todo each; the heaviest pair under it is below.
const OVER_PAIRS: Record<StyleName, Record<string, number>> = {
  'new-york': { 'shadcn.dialog + shadcn.questionnaire': 16309, 'shadcn.alert-dialog + shadcn.questionnaire': 16008, 'shadcn.pagination + shadcn.questionnaire': 17054, 'shadcn.accordion + shadcn.questionnaire': 17279, 'shadcn.navigation-menu + shadcn.questionnaire': 18372, 'shadcn.menubar + shadcn.questionnaire': 18087, 'shadcn.drawer + shadcn.questionnaire': 18582, 'shadcn.attachment + shadcn.questionnaire': 16237, 'shadcn.attachment-group + shadcn.questionnaire': 18282, 'shadcn.checkbox + shadcn.questionnaire': 16081, 'shadcn.carousel + shadcn.questionnaire': 17618, 'shadcn.toast + shadcn.questionnaire': 16484, 'shadcn.tabs + shadcn.questionnaire': 17362, 'shadcn.toggle-group + shadcn.questionnaire': 16096, 'shadcn.code-block + shadcn.questionnaire': 16983, 'shadcn.questionnaire + shadcn.dropdown-menu': 18673, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16450, 'shadcn.drawer + shadcn.ai.stack-trace': 16793, 'shadcn.drawer + shadcn.ai.test-results': 16135, 'shadcn.questionnaire + shadcn.ai.tool': 17027, 'shadcn.questionnaire + shadcn.ai.plan': 16070, 'shadcn.questionnaire + shadcn.ai.queue': 16515, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 19456, 'shadcn.questionnaire + shadcn.ai.stack-trace': 19797, 'shadcn.questionnaire + shadcn.ai.file-tree': 16500, 'shadcn.questionnaire + shadcn.ai.context': 16623, 'shadcn.questionnaire + shadcn.ai.inline-citation': 16666, 'shadcn.questionnaire + shadcn.ai.test-results': 19144, 'shadcn.questionnaire + shadcn.ai.subagent': 16879, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16220, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16561, 'shadcn.questionnaire + shadcn.ai.terminal': 17434, 'shadcn.button + shadcn.ai.chat': 23511, 'shadcn.card + shadcn.ai.chat': 23693, 'shadcn.dialog + shadcn.ai.model-selector': 18472, 'shadcn.dialog + shadcn.ai.prompt-input': 18472, 'shadcn.dialog + shadcn.ai.chat': 26628, 'shadcn.alert-dialog + shadcn.ai.model-selector': 18136, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 18136, 'shadcn.alert-dialog + shadcn.ai.chat': 26307, 'shadcn.badge + shadcn.ai.chat': 23566, 'shadcn.alert + shadcn.ai.chat': 23605, 'shadcn.button-group + shadcn.ai.model-selector': 17422, 'shadcn.button-group + shadcn.ai.prompt-input': 17422, 'shadcn.button-group + shadcn.ai.chat': 25546, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16104, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16104, 'shadcn.breadcrumb + shadcn.ai.chat': 24158, 'shadcn.pagination + shadcn.ai.model-selector': 18554, 'shadcn.pagination + shadcn.ai.prompt-input': 18554, 'shadcn.pagination + shadcn.ai.chat': 26654, 'shadcn.accordion + shadcn.ai.model-selector': 18581, 'shadcn.accordion + shadcn.ai.prompt-input': 18581, 'shadcn.accordion + shadcn.ai.chat': 26810, 'shadcn.collapsible + shadcn.ai.model-selector': 16468, 'shadcn.collapsible + shadcn.ai.prompt-input': 16468, 'shadcn.collapsible + shadcn.ai.chat': 24509, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19141, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19141, 'shadcn.navigation-menu + shadcn.ai.chat': 27170, 'shadcn.menubar + shadcn.ai.model-selector': 18268, 'shadcn.menubar + shadcn.ai.prompt-input': 18268, 'shadcn.menubar + shadcn.ai.chat': 26739, 'shadcn.drawer + shadcn.ai.model-selector': 20426, 'shadcn.drawer + shadcn.ai.prompt-input': 20426, 'shadcn.drawer + shadcn.ai.chat': 28112, 'shadcn.table + shadcn.ai.chat': 24189, 'shadcn.aspect-ratio + shadcn.ai.chat': 23452, 'shadcn.avatar + shadcn.ai.chat': 23674, 'shadcn.avatar-group + shadcn.ai.chat': 23769, 'shadcn.empty + shadcn.ai.model-selector': 16359, 'shadcn.empty + shadcn.ai.prompt-input': 16359, 'shadcn.empty + shadcn.ai.chat': 24434, 'shadcn.item + shadcn.ai.model-selector': 16922, 'shadcn.item + shadcn.ai.prompt-input': 16922, 'shadcn.item + shadcn.ai.chat': 25005, 'shadcn.item-group + shadcn.ai.model-selector': 16608, 'shadcn.item-group + shadcn.ai.prompt-input': 16608, 'shadcn.item-group + shadcn.ai.chat': 24691, 'shadcn.progress + shadcn.ai.chat': 23537, 'shadcn.typography + shadcn.ai.chat': 23604, 'shadcn.bubble + shadcn.ai.model-selector': 16627, 'shadcn.bubble + shadcn.ai.prompt-input': 16627, 'shadcn.bubble + shadcn.ai.chat': 24750, 'shadcn.kbd + shadcn.ai.chat': 23492, 'shadcn.label + shadcn.ai.chat': 23102, 'shadcn.marker + shadcn.ai.chat': 23586, 'shadcn.message + shadcn.ai.model-selector': 16958, 'shadcn.message + shadcn.ai.prompt-input': 16958, 'shadcn.message + shadcn.ai.chat': 24589, 'shadcn.attachment + shadcn.ai.model-selector': 17817, 'shadcn.attachment + shadcn.ai.prompt-input': 17817, 'shadcn.attachment + shadcn.ai.chat': 25993, 'shadcn.attachment-group + shadcn.ai.model-selector': 19810, 'shadcn.attachment-group + shadcn.ai.prompt-input': 19810, 'shadcn.attachment-group + shadcn.ai.chat': 27375, 'shadcn.separator + shadcn.ai.chat': 23121, 'shadcn.skeleton + shadcn.ai.chat': 23319, 'shadcn.spinner + shadcn.ai.chat': 23240, 'shadcn.field-layout + shadcn.ai.chat': 23892, 'shadcn.field-text + shadcn.ai.chat': 23238, 'shadcn.field-separator + shadcn.ai.chat': 23456, 'shadcn.form + shadcn.ai.model-selector': 16217, 'shadcn.form + shadcn.ai.prompt-input': 16217, 'shadcn.form + shadcn.ai.chat': 24472, 'shadcn.field + shadcn.ai.chat': 23824, 'shadcn.textarea + shadcn.ai.chat': 23791, 'shadcn.input-group + shadcn.ai.chat': 23681, 'shadcn.input + shadcn.ai.chat': 23789, 'shadcn.native-select + shadcn.ai.chat': 23798, 'shadcn.checkbox + shadcn.ai.model-selector': 17114, 'shadcn.checkbox + shadcn.ai.prompt-input': 17114, 'shadcn.checkbox + shadcn.ai.chat': 25385, 'shadcn.radio-group + shadcn.ai.model-selector': 16634, 'shadcn.radio-group + shadcn.ai.prompt-input': 16634, 'shadcn.radio-group + shadcn.ai.chat': 24906, 'shadcn.slider + shadcn.ai.model-selector': 16092, 'shadcn.slider + shadcn.ai.prompt-input': 16092, 'shadcn.slider + shadcn.ai.chat': 24276, 'shadcn.switch + shadcn.ai.model-selector': 16678, 'shadcn.switch + shadcn.ai.prompt-input': 16678, 'shadcn.switch + shadcn.ai.chat': 24948, 'shadcn.carousel + shadcn.ai.model-selector': 19074, 'shadcn.carousel + shadcn.ai.prompt-input': 19074, 'shadcn.carousel + shadcn.ai.chat': 27196, 'shadcn.toast + shadcn.ai.model-selector': 17942, 'shadcn.toast + shadcn.ai.prompt-input': 17942, 'shadcn.toast + shadcn.ai.chat': 26091, 'shadcn.sonner + shadcn.ai.model-selector': 17312, 'shadcn.sonner + shadcn.ai.prompt-input': 17312, 'shadcn.sonner + shadcn.ai.chat': 25473, 'shadcn.tabs + shadcn.ai.model-selector': 19053, 'shadcn.tabs + shadcn.ai.prompt-input': 19053, 'shadcn.tabs + shadcn.ai.chat': 26975, 'shadcn.toggle + shadcn.ai.model-selector': 16280, 'shadcn.toggle + shadcn.ai.prompt-input': 16280, 'shadcn.toggle + shadcn.ai.chat': 24338, 'shadcn.toggle-group + shadcn.ai.model-selector': 17607, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17607, 'shadcn.toggle-group + shadcn.ai.chat': 25639, 'shadcn.trace + shadcn.ai.model-selector': 16976, 'shadcn.trace + shadcn.ai.prompt-input': 16976, 'shadcn.trace + shadcn.ai.chat': 23251, 'shadcn.code-block + shadcn.ai.model-selector': 18615, 'shadcn.code-block + shadcn.ai.prompt-input': 18615, 'shadcn.code-block + shadcn.ai.chat': 23631, 'shadcn.questionnaire + shadcn.ai.model-selector': 23621, 'shadcn.questionnaire + shadcn.ai.prompt-input': 23621, 'shadcn.questionnaire + shadcn.ai.chat': 31328, 'shadcn.popover + shadcn.ai.model-selector': 16620, 'shadcn.popover + shadcn.ai.prompt-input': 16620, 'shadcn.popover + shadcn.ai.chat': 24986, 'shadcn.hover-card + shadcn.ai.model-selector': 16656, 'shadcn.hover-card + shadcn.ai.prompt-input': 16656, 'shadcn.hover-card + shadcn.ai.chat': 24790, 'shadcn.tooltip + shadcn.ai.model-selector': 16859, 'shadcn.tooltip + shadcn.ai.prompt-input': 16859, 'shadcn.tooltip + shadcn.ai.chat': 24110, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19028, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19028, 'shadcn.dropdown-menu + shadcn.ai.chat': 27750, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16158, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16158, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24275, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17283, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17283, 'shadcn.ai.confirmation + shadcn.ai.chat': 25318, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 16441, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 16441, 'shadcn.ai.suggestion + shadcn.ai.chat': 24322, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17198, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17198, 'shadcn.ai.reasoning + shadcn.ai.chat': 23360, 'shadcn.ai.tool + shadcn.ai.model-selector': 18728, 'shadcn.ai.tool + shadcn.ai.prompt-input': 18728, 'shadcn.ai.tool + shadcn.ai.chat': 23201, 'shadcn.ai.sources + shadcn.ai.model-selector': 17532, 'shadcn.ai.sources + shadcn.ai.prompt-input': 17532, 'shadcn.ai.sources + shadcn.ai.chat': 23648, 'shadcn.ai.plan + shadcn.ai.model-selector': 17696, 'shadcn.ai.plan + shadcn.ai.prompt-input': 17696, 'shadcn.ai.plan + shadcn.ai.chat': 23937, 'shadcn.ai.task + shadcn.ai.model-selector': 17289, 'shadcn.ai.task + shadcn.ai.prompt-input': 17289, 'shadcn.ai.task + shadcn.ai.chat': 23585, 'shadcn.ai.queue + shadcn.ai.model-selector': 18136, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18136, 'shadcn.ai.queue + shadcn.ai.chat': 24157, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21179, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21179, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25342, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19138, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19138, 'shadcn.ai.terminal + shadcn.ai.chat': 23368, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21523, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21523, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25576, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 17967, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 17967, 'shadcn.ai.file-tree + shadcn.ai.chat': 26034, 'shadcn.ai.context + shadcn.ai.model-selector': 17523, 'shadcn.ai.context + shadcn.ai.prompt-input': 17523, 'shadcn.ai.context + shadcn.ai.chat': 25523, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 17454, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 17454, 'shadcn.ai.inline-citation + shadcn.ai.chat': 25647, 'shadcn.ai.test-results + shadcn.ai.model-selector': 20860, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 20860, 'shadcn.ai.test-results + shadcn.ai.chat': 25121, 'shadcn.ai.subagent + shadcn.ai.model-selector': 18524, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 18524, 'shadcn.ai.subagent + shadcn.ai.chat': 24748, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 18384, 'shadcn.ai.model-selector + shadcn.ai.chat': 30644, 'shadcn.ai.prompt-input + shadcn.ai.chat': 30644 },
  'nova': { 'shadcn.dialog + shadcn.questionnaire': 16948, 'shadcn.alert-dialog + shadcn.questionnaire': 16481, 'shadcn.pagination + shadcn.questionnaire': 18733, 'shadcn.pagination + shadcn.dropdown-menu': 16004, 'shadcn.accordion + shadcn.questionnaire': 17159, 'shadcn.navigation-menu + shadcn.questionnaire': 18200, 'shadcn.menubar + shadcn.questionnaire': 18036, 'shadcn.drawer + shadcn.questionnaire': 18919, 'shadcn.attachment + shadcn.questionnaire': 16594, 'shadcn.attachment-group + shadcn.questionnaire': 18739, 'shadcn.checkbox + shadcn.questionnaire': 16238, 'shadcn.carousel + shadcn.questionnaire': 17469, 'shadcn.toast + shadcn.questionnaire': 16713, 'shadcn.tabs + shadcn.questionnaire': 17377, 'shadcn.code-block + shadcn.questionnaire': 16682, 'shadcn.questionnaire + shadcn.dropdown-menu': 19092, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16594, 'shadcn.drawer + shadcn.ai.stack-trace': 16785, 'shadcn.drawer + shadcn.ai.test-results': 16128, 'shadcn.questionnaire + shadcn.ai.tool': 16763, 'shadcn.questionnaire + shadcn.ai.plan': 16081, 'shadcn.questionnaire + shadcn.ai.queue': 16526, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 19342, 'shadcn.questionnaire + shadcn.ai.stack-trace': 19531, 'shadcn.questionnaire + shadcn.ai.file-tree': 17448, 'shadcn.questionnaire + shadcn.ai.context': 16578, 'shadcn.questionnaire + shadcn.ai.inline-citation': 17058, 'shadcn.questionnaire + shadcn.ai.test-results': 18879, 'shadcn.questionnaire + shadcn.ai.subagent': 17165, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16503, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16692, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16043, 'shadcn.questionnaire + shadcn.ai.terminal': 17170, 'shadcn.button + shadcn.ai.model-selector': 16096, 'shadcn.button + shadcn.ai.prompt-input': 16096, 'shadcn.button + shadcn.ai.chat': 23632, 'shadcn.card + shadcn.ai.model-selector': 16450, 'shadcn.card + shadcn.ai.prompt-input': 16450, 'shadcn.card + shadcn.ai.chat': 23924, 'shadcn.dialog + shadcn.ai.model-selector': 19846, 'shadcn.dialog + shadcn.ai.prompt-input': 19846, 'shadcn.dialog + shadcn.ai.chat': 27070, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19255, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19255, 'shadcn.alert-dialog + shadcn.ai.chat': 26693, 'shadcn.badge + shadcn.ai.model-selector': 16228, 'shadcn.badge + shadcn.ai.prompt-input': 16228, 'shadcn.badge + shadcn.ai.chat': 23769, 'shadcn.alert + shadcn.ai.model-selector': 16103, 'shadcn.alert + shadcn.ai.prompt-input': 16103, 'shadcn.alert + shadcn.ai.chat': 23493, 'shadcn.button-group + shadcn.ai.model-selector': 18249, 'shadcn.button-group + shadcn.ai.prompt-input': 18249, 'shadcn.button-group + shadcn.ai.chat': 25640, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16695, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16695, 'shadcn.breadcrumb + shadcn.ai.chat': 24158, 'shadcn.pagination + shadcn.ai.model-selector': 21218, 'shadcn.pagination + shadcn.ai.prompt-input': 21218, 'shadcn.pagination + shadcn.ai.chat': 28216, 'shadcn.accordion + shadcn.ai.model-selector': 19299, 'shadcn.accordion + shadcn.ai.prompt-input': 19299, 'shadcn.accordion + shadcn.ai.chat': 26840, 'shadcn.collapsible + shadcn.ai.model-selector': 18146, 'shadcn.collapsible + shadcn.ai.prompt-input': 18146, 'shadcn.collapsible + shadcn.ai.chat': 25083, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19850, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19850, 'shadcn.navigation-menu + shadcn.ai.chat': 27232, 'shadcn.menubar + shadcn.ai.model-selector': 18826, 'shadcn.menubar + shadcn.ai.prompt-input': 18826, 'shadcn.menubar + shadcn.ai.chat': 26667, 'shadcn.drawer + shadcn.ai.model-selector': 21318, 'shadcn.drawer + shadcn.ai.prompt-input': 21318, 'shadcn.drawer + shadcn.ai.chat': 28333, 'shadcn.table + shadcn.ai.model-selector': 16629, 'shadcn.table + shadcn.ai.prompt-input': 16629, 'shadcn.table + shadcn.ai.chat': 24217, 'shadcn.aspect-ratio + shadcn.ai.chat': 23500, 'shadcn.avatar + shadcn.ai.model-selector': 16492, 'shadcn.avatar + shadcn.ai.prompt-input': 16492, 'shadcn.avatar + shadcn.ai.chat': 23962, 'shadcn.avatar-group + shadcn.ai.model-selector': 16587, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16587, 'shadcn.avatar-group + shadcn.ai.chat': 24057, 'shadcn.empty + shadcn.ai.model-selector': 17005, 'shadcn.empty + shadcn.ai.prompt-input': 17005, 'shadcn.empty + shadcn.ai.chat': 24555, 'shadcn.item + shadcn.ai.model-selector': 17388, 'shadcn.item + shadcn.ai.prompt-input': 17388, 'shadcn.item + shadcn.ai.chat': 24944, 'shadcn.item-group + shadcn.ai.model-selector': 17121, 'shadcn.item-group + shadcn.ai.prompt-input': 17121, 'shadcn.item-group + shadcn.ai.chat': 24679, 'shadcn.progress + shadcn.ai.model-selector': 16052, 'shadcn.progress + shadcn.ai.prompt-input': 16052, 'shadcn.progress + shadcn.ai.chat': 23522, 'shadcn.typography + shadcn.ai.model-selector': 16052, 'shadcn.typography + shadcn.ai.prompt-input': 16052, 'shadcn.typography + shadcn.ai.chat': 23632, 'shadcn.bubble + shadcn.ai.model-selector': 17262, 'shadcn.bubble + shadcn.ai.prompt-input': 17262, 'shadcn.bubble + shadcn.ai.chat': 24778, 'shadcn.kbd + shadcn.ai.chat': 23520, 'shadcn.label + shadcn.ai.chat': 23130, 'shadcn.marker + shadcn.ai.model-selector': 16041, 'shadcn.marker + shadcn.ai.prompt-input': 16041, 'shadcn.marker + shadcn.ai.chat': 23614, 'shadcn.message + shadcn.ai.model-selector': 18248, 'shadcn.message + shadcn.ai.prompt-input': 18248, 'shadcn.message + shadcn.ai.chat': 25067, 'shadcn.attachment + shadcn.ai.model-selector': 18841, 'shadcn.attachment + shadcn.ai.prompt-input': 18841, 'shadcn.attachment + shadcn.ai.chat': 26209, 'shadcn.attachment-group + shadcn.ai.model-selector': 20972, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20972, 'shadcn.attachment-group + shadcn.ai.chat': 27779, 'shadcn.separator + shadcn.ai.chat': 23149, 'shadcn.skeleton + shadcn.ai.chat': 23346, 'shadcn.spinner + shadcn.ai.chat': 23268, 'shadcn.field-layout + shadcn.ai.model-selector': 16686, 'shadcn.field-layout + shadcn.ai.prompt-input': 16686, 'shadcn.field-layout + shadcn.ai.chat': 24233, 'shadcn.field-text + shadcn.ai.chat': 23266, 'shadcn.field-separator + shadcn.ai.chat': 23484, 'shadcn.form + shadcn.ai.model-selector': 17030, 'shadcn.form + shadcn.ai.prompt-input': 17030, 'shadcn.form + shadcn.ai.chat': 24584, 'shadcn.field + shadcn.ai.model-selector': 16302, 'shadcn.field + shadcn.ai.prompt-input': 16302, 'shadcn.field + shadcn.ai.chat': 23877, 'shadcn.textarea + shadcn.ai.model-selector': 16269, 'shadcn.textarea + shadcn.ai.prompt-input': 16269, 'shadcn.textarea + shadcn.ai.chat': 23844, 'shadcn.input-group + shadcn.ai.model-selector': 16441, 'shadcn.input-group + shadcn.ai.prompt-input': 16441, 'shadcn.input-group + shadcn.ai.chat': 24019, 'shadcn.input + shadcn.ai.model-selector': 16267, 'shadcn.input + shadcn.ai.prompt-input': 16267, 'shadcn.input + shadcn.ai.chat': 23842, 'shadcn.native-select + shadcn.ai.model-selector': 16526, 'shadcn.native-select + shadcn.ai.prompt-input': 16526, 'shadcn.native-select + shadcn.ai.chat': 23949, 'shadcn.checkbox + shadcn.ai.model-selector': 17854, 'shadcn.checkbox + shadcn.ai.prompt-input': 17854, 'shadcn.checkbox + shadcn.ai.chat': 25437, 'shadcn.radio-group + shadcn.ai.model-selector': 17173, 'shadcn.radio-group + shadcn.ai.prompt-input': 17173, 'shadcn.radio-group + shadcn.ai.chat': 24758, 'shadcn.slider + shadcn.ai.model-selector': 16727, 'shadcn.slider + shadcn.ai.prompt-input': 16727, 'shadcn.slider + shadcn.ai.chat': 24304, 'shadcn.switch + shadcn.ai.model-selector': 17325, 'shadcn.switch + shadcn.ai.prompt-input': 17325, 'shadcn.switch + shadcn.ai.chat': 24907, 'shadcn.carousel + shadcn.ai.model-selector': 19634, 'shadcn.carousel + shadcn.ai.prompt-input': 19634, 'shadcn.carousel + shadcn.ai.chat': 27148, 'shadcn.toast + shadcn.ai.model-selector': 19010, 'shadcn.toast + shadcn.ai.prompt-input': 19010, 'shadcn.toast + shadcn.ai.chat': 26257, 'shadcn.sonner + shadcn.ai.model-selector': 18070, 'shadcn.sonner + shadcn.ai.prompt-input': 18070, 'shadcn.sonner + shadcn.ai.chat': 25528, 'shadcn.tabs + shadcn.ai.model-selector': 19688, 'shadcn.tabs + shadcn.ai.prompt-input': 19688, 'shadcn.tabs + shadcn.ai.chat': 27003, 'shadcn.toggle + shadcn.ai.model-selector': 16833, 'shadcn.toggle + shadcn.ai.prompt-input': 16833, 'shadcn.toggle + shadcn.ai.chat': 24284, 'shadcn.toggle-group + shadcn.ai.model-selector': 18072, 'shadcn.toggle-group + shadcn.ai.prompt-input': 18072, 'shadcn.toggle-group + shadcn.ai.chat': 25497, 'shadcn.trace + shadcn.ai.model-selector': 17593, 'shadcn.trace + shadcn.ai.prompt-input': 17593, 'shadcn.trace + shadcn.ai.chat': 23279, 'shadcn.code-block + shadcn.ai.model-selector': 18852, 'shadcn.code-block + shadcn.ai.prompt-input': 18852, 'shadcn.code-block + shadcn.ai.chat': 23657, 'shadcn.questionnaire + shadcn.ai.model-selector': 24403, 'shadcn.questionnaire + shadcn.ai.prompt-input': 24403, 'shadcn.questionnaire + shadcn.ai.chat': 31654, 'shadcn.popover + shadcn.ai.model-selector': 17526, 'shadcn.popover + shadcn.ai.prompt-input': 17526, 'shadcn.popover + shadcn.ai.chat': 25219, 'shadcn.hover-card + shadcn.ai.model-selector': 17520, 'shadcn.hover-card + shadcn.ai.prompt-input': 17520, 'shadcn.hover-card + shadcn.ai.chat': 24951, 'shadcn.tooltip + shadcn.ai.model-selector': 17638, 'shadcn.tooltip + shadcn.ai.prompt-input': 17638, 'shadcn.tooltip + shadcn.ai.chat': 24165, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19909, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19909, 'shadcn.dropdown-menu + shadcn.ai.chat': 28139, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16915, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16915, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24329, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17822, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17822, 'shadcn.ai.confirmation + shadcn.ai.chat': 25317, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17200, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17200, 'shadcn.ai.suggestion + shadcn.ai.chat': 24378, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17815, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17815, 'shadcn.ai.reasoning + shadcn.ai.chat': 23388, 'shadcn.ai.tool + shadcn.ai.model-selector': 18991, 'shadcn.ai.tool + shadcn.ai.prompt-input': 18991, 'shadcn.ai.tool + shadcn.ai.chat': 23229, 'shadcn.ai.sources + shadcn.ai.model-selector': 18150, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18150, 'shadcn.ai.sources + shadcn.ai.chat': 23675, 'shadcn.ai.plan + shadcn.ai.model-selector': 18315, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18315, 'shadcn.ai.plan + shadcn.ai.chat': 23965, 'shadcn.ai.task + shadcn.ai.model-selector': 17906, 'shadcn.ai.task + shadcn.ai.prompt-input': 17906, 'shadcn.ai.task + shadcn.ai.chat': 23613, 'shadcn.ai.queue + shadcn.ai.model-selector': 18755, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18755, 'shadcn.ai.queue + shadcn.ai.chat': 24185, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21594, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21594, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25520, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19401, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19401, 'shadcn.ai.terminal + shadcn.ai.chat': 23396, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21786, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21786, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25602, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19544, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19544, 'shadcn.ai.file-tree + shadcn.ai.chat': 26632, 'shadcn.ai.context + shadcn.ai.model-selector': 18286, 'shadcn.ai.context + shadcn.ai.prompt-input': 18286, 'shadcn.ai.context + shadcn.ai.chat': 25581, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18693, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18693, 'shadcn.ai.inline-citation + shadcn.ai.chat': 25984, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21124, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21124, 'shadcn.ai.test-results + shadcn.ai.chat': 25148, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19420, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19420, 'shadcn.ai.subagent + shadcn.ai.chat': 25051, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19348, 'shadcn.ai.model-selector + shadcn.ai.chat': 31409, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31409 },
  'rhea': { 'shadcn.dialog + shadcn.questionnaire': 17399, 'shadcn.alert-dialog + shadcn.questionnaire': 16769, 'shadcn.pagination + shadcn.questionnaire': 18773, 'shadcn.pagination + shadcn.dropdown-menu': 16169, 'shadcn.accordion + shadcn.questionnaire': 17191, 'shadcn.navigation-menu + shadcn.questionnaire': 18556, 'shadcn.menubar + shadcn.questionnaire': 18549, 'shadcn.drawer + shadcn.questionnaire': 19225, 'shadcn.drawer + shadcn.dropdown-menu': 16271, 'shadcn.attachment + shadcn.questionnaire': 16714, 'shadcn.attachment-group + shadcn.questionnaire': 18781, 'shadcn.carousel + shadcn.questionnaire': 17924, 'shadcn.toast + shadcn.questionnaire': 16756, 'shadcn.tabs + shadcn.questionnaire': 17053, 'shadcn.toggle-group + shadcn.questionnaire': 16030, 'shadcn.code-block + shadcn.questionnaire': 17126, 'shadcn.questionnaire + shadcn.hover-card': 16293, 'shadcn.questionnaire + shadcn.dropdown-menu': 19477, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16810, 'shadcn.drawer + shadcn.ai.stack-trace': 17002, 'shadcn.drawer + shadcn.ai.test-results': 16344, 'shadcn.questionnaire + shadcn.ai.tool': 17168, 'shadcn.questionnaire + shadcn.ai.sources': 16053, 'shadcn.questionnaire + shadcn.ai.plan': 16211, 'shadcn.questionnaire + shadcn.ai.queue': 16656, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 19748, 'shadcn.questionnaire + shadcn.ai.stack-trace': 19938, 'shadcn.questionnaire + shadcn.ai.file-tree': 17487, 'shadcn.questionnaire + shadcn.ai.context': 16931, 'shadcn.questionnaire + shadcn.ai.inline-citation': 17415, 'shadcn.questionnaire + shadcn.ai.test-results': 19285, 'shadcn.questionnaire + shadcn.ai.subagent': 17295, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16792, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16982, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16332, 'shadcn.questionnaire + shadcn.ai.terminal': 17575, 'shadcn.button + shadcn.ai.model-selector': 16084, 'shadcn.button + shadcn.ai.prompt-input': 16084, 'shadcn.button + shadcn.ai.chat': 24054, 'shadcn.card + shadcn.ai.model-selector': 16642, 'shadcn.card + shadcn.ai.prompt-input': 16642, 'shadcn.card + shadcn.ai.chat': 24546, 'shadcn.dialog + shadcn.ai.model-selector': 20206, 'shadcn.dialog + shadcn.ai.prompt-input': 20206, 'shadcn.dialog + shadcn.ai.chat': 28018, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19489, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19489, 'shadcn.alert-dialog + shadcn.ai.chat': 27361, 'shadcn.badge + shadcn.ai.model-selector': 16216, 'shadcn.badge + shadcn.ai.prompt-input': 16216, 'shadcn.badge + shadcn.ai.chat': 24191, 'shadcn.alert + shadcn.ai.model-selector': 16092, 'shadcn.alert + shadcn.ai.prompt-input': 16092, 'shadcn.alert + shadcn.ai.chat': 23916, 'shadcn.button-group + shadcn.ai.model-selector': 18237, 'shadcn.button-group + shadcn.ai.prompt-input': 18237, 'shadcn.button-group + shadcn.ai.chat': 26062, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16745, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16745, 'shadcn.breadcrumb + shadcn.ai.chat': 24642, 'shadcn.pagination + shadcn.ai.model-selector': 21206, 'shadcn.pagination + shadcn.ai.prompt-input': 21206, 'shadcn.pagination + shadcn.ai.chat': 28792, 'shadcn.accordion + shadcn.ai.model-selector': 19277, 'shadcn.accordion + shadcn.ai.prompt-input': 19277, 'shadcn.accordion + shadcn.ai.chat': 27282, 'shadcn.collapsible + shadcn.ai.model-selector': 18134, 'shadcn.collapsible + shadcn.ai.prompt-input': 18134, 'shadcn.collapsible + shadcn.ai.chat': 25659, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19830, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19830, 'shadcn.navigation-menu + shadcn.ai.chat': 27646, 'shadcn.menubar + shadcn.ai.model-selector': 18928, 'shadcn.menubar + shadcn.ai.prompt-input': 18928, 'shadcn.menubar + shadcn.ai.chat': 27203, 'shadcn.drawer + shadcn.ai.model-selector': 21574, 'shadcn.drawer + shadcn.ai.prompt-input': 21574, 'shadcn.drawer + shadcn.ai.chat': 29021, 'shadcn.table + shadcn.ai.model-selector': 16617, 'shadcn.table + shadcn.ai.prompt-input': 16617, 'shadcn.table + shadcn.ai.chat': 24639, 'shadcn.aspect-ratio + shadcn.ai.chat': 23922, 'shadcn.avatar + shadcn.ai.model-selector': 16480, 'shadcn.avatar + shadcn.ai.prompt-input': 16480, 'shadcn.avatar + shadcn.ai.chat': 24384, 'shadcn.avatar-group + shadcn.ai.model-selector': 16575, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16575, 'shadcn.avatar-group + shadcn.ai.chat': 24479, 'shadcn.empty + shadcn.ai.model-selector': 16993, 'shadcn.empty + shadcn.ai.prompt-input': 16993, 'shadcn.empty + shadcn.ai.chat': 24977, 'shadcn.item + shadcn.ai.model-selector': 17391, 'shadcn.item + shadcn.ai.prompt-input': 17391, 'shadcn.item + shadcn.ai.chat': 25381, 'shadcn.item-group + shadcn.ai.model-selector': 17124, 'shadcn.item-group + shadcn.ai.prompt-input': 17124, 'shadcn.item-group + shadcn.ai.chat': 25116, 'shadcn.progress + shadcn.ai.model-selector': 16039, 'shadcn.progress + shadcn.ai.prompt-input': 16039, 'shadcn.progress + shadcn.ai.chat': 23943, 'shadcn.typography + shadcn.ai.model-selector': 16040, 'shadcn.typography + shadcn.ai.prompt-input': 16040, 'shadcn.typography + shadcn.ai.chat': 24054, 'shadcn.bubble + shadcn.ai.model-selector': 17251, 'shadcn.bubble + shadcn.ai.prompt-input': 17251, 'shadcn.bubble + shadcn.ai.chat': 25201, 'shadcn.kbd + shadcn.ai.chat': 23943, 'shadcn.label + shadcn.ai.chat': 23552, 'shadcn.marker + shadcn.ai.model-selector': 16029, 'shadcn.marker + shadcn.ai.prompt-input': 16029, 'shadcn.marker + shadcn.ai.chat': 24036, 'shadcn.message + shadcn.ai.model-selector': 18239, 'shadcn.message + shadcn.ai.prompt-input': 18239, 'shadcn.message + shadcn.ai.chat': 25643, 'shadcn.attachment + shadcn.ai.model-selector': 18830, 'shadcn.attachment + shadcn.ai.prompt-input': 18830, 'shadcn.attachment + shadcn.ai.chat': 26786, 'shadcn.attachment-group + shadcn.ai.model-selector': 20964, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20964, 'shadcn.attachment-group + shadcn.ai.chat': 28357, 'shadcn.separator + shadcn.ai.chat': 23571, 'shadcn.skeleton + shadcn.ai.chat': 23768, 'shadcn.spinner + shadcn.ai.chat': 23690, 'shadcn.field-layout + shadcn.ai.model-selector': 16675, 'shadcn.field-layout + shadcn.ai.prompt-input': 16675, 'shadcn.field-layout + shadcn.ai.chat': 24656, 'shadcn.field-text + shadcn.ai.chat': 23688, 'shadcn.field-separator + shadcn.ai.chat': 23906, 'shadcn.form + shadcn.ai.model-selector': 16922, 'shadcn.form + shadcn.ai.prompt-input': 16922, 'shadcn.form + shadcn.ai.chat': 24908, 'shadcn.field + shadcn.ai.model-selector': 16194, 'shadcn.field + shadcn.ai.prompt-input': 16194, 'shadcn.field + shadcn.ai.chat': 24201, 'shadcn.textarea + shadcn.ai.model-selector': 16161, 'shadcn.textarea + shadcn.ai.prompt-input': 16161, 'shadcn.textarea + shadcn.ai.chat': 24168, 'shadcn.input-group + shadcn.ai.model-selector': 16392, 'shadcn.input-group + shadcn.ai.prompt-input': 16392, 'shadcn.input-group + shadcn.ai.chat': 24402, 'shadcn.input + shadcn.ai.model-selector': 16159, 'shadcn.input + shadcn.ai.prompt-input': 16159, 'shadcn.input + shadcn.ai.chat': 24166, 'shadcn.native-select + shadcn.ai.model-selector': 16168, 'shadcn.native-select + shadcn.ai.prompt-input': 16168, 'shadcn.native-select + shadcn.ai.chat': 24175, 'shadcn.checkbox + shadcn.ai.model-selector': 17412, 'shadcn.checkbox + shadcn.ai.prompt-input': 17412, 'shadcn.checkbox + shadcn.ai.chat': 25427, 'shadcn.radio-group + shadcn.ai.model-selector': 16974, 'shadcn.radio-group + shadcn.ai.prompt-input': 16974, 'shadcn.radio-group + shadcn.ai.chat': 24993, 'shadcn.slider + shadcn.ai.model-selector': 16785, 'shadcn.slider + shadcn.ai.prompt-input': 16785, 'shadcn.slider + shadcn.ai.chat': 24796, 'shadcn.switch + shadcn.ai.model-selector': 17240, 'shadcn.switch + shadcn.ai.prompt-input': 17240, 'shadcn.switch + shadcn.ai.chat': 25256, 'shadcn.carousel + shadcn.ai.model-selector': 20039, 'shadcn.carousel + shadcn.ai.prompt-input': 20039, 'shadcn.carousel + shadcn.ai.chat': 27985, 'shadcn.toast + shadcn.ai.model-selector': 18919, 'shadcn.toast + shadcn.ai.prompt-input': 18919, 'shadcn.toast + shadcn.ai.chat': 26754, 'shadcn.sonner + shadcn.ai.model-selector': 18058, 'shadcn.sonner + shadcn.ai.prompt-input': 18058, 'shadcn.sonner + shadcn.ai.chat': 25950, 'shadcn.tabs + shadcn.ai.model-selector': 19273, 'shadcn.tabs + shadcn.ai.prompt-input': 19273, 'shadcn.tabs + shadcn.ai.chat': 27022, 'shadcn.toggle + shadcn.ai.model-selector': 16853, 'shadcn.toggle + shadcn.ai.prompt-input': 16853, 'shadcn.toggle + shadcn.ai.chat': 24738, 'shadcn.toggle-group + shadcn.ai.model-selector': 18156, 'shadcn.toggle-group + shadcn.ai.prompt-input': 18156, 'shadcn.toggle-group + shadcn.ai.chat': 26015, 'shadcn.trace + shadcn.ai.model-selector': 17583, 'shadcn.trace + shadcn.ai.prompt-input': 17583, 'shadcn.trace + shadcn.ai.chat': 23701, 'shadcn.code-block + shadcn.ai.model-selector': 19242, 'shadcn.code-block + shadcn.ai.prompt-input': 19242, 'shadcn.code-block + shadcn.ai.chat': 24079, 'shadcn.questionnaire + shadcn.ai.model-selector': 24763, 'shadcn.questionnaire + shadcn.ai.prompt-input': 24763, 'shadcn.questionnaire + shadcn.ai.chat': 32532, 'shadcn.popover + shadcn.ai.model-selector': 17566, 'shadcn.popover + shadcn.ai.prompt-input': 17566, 'shadcn.popover + shadcn.ai.chat': 25663, 'shadcn.hover-card + shadcn.ai.model-selector': 17575, 'shadcn.hover-card + shadcn.ai.prompt-input': 17575, 'shadcn.hover-card + shadcn.ai.chat': 25440, 'shadcn.tooltip + shadcn.ai.model-selector': 17627, 'shadcn.tooltip + shadcn.ai.prompt-input': 17627, 'shadcn.tooltip + shadcn.ai.chat': 24587, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19955, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19955, 'shadcn.dropdown-menu + shadcn.ai.chat': 28619, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16905, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16905, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24753, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17831, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17831, 'shadcn.ai.confirmation + shadcn.ai.chat': 25760, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17187, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17187, 'shadcn.ai.suggestion + shadcn.ai.chat': 24799, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17805, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17805, 'shadcn.ai.reasoning + shadcn.ai.chat': 23810, 'shadcn.ai.tool + shadcn.ai.model-selector': 19256, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19256, 'shadcn.ai.tool + shadcn.ai.chat': 23651, 'shadcn.ai.sources + shadcn.ai.model-selector': 18141, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18141, 'shadcn.ai.sources + shadcn.ai.chat': 24098, 'shadcn.ai.plan + shadcn.ai.model-selector': 18305, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18305, 'shadcn.ai.plan + shadcn.ai.chat': 24387, 'shadcn.ai.task + shadcn.ai.model-selector': 17896, 'shadcn.ai.task + shadcn.ai.prompt-input': 17896, 'shadcn.ai.task + shadcn.ai.chat': 24035, 'shadcn.ai.queue + shadcn.ai.model-selector': 18745, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18745, 'shadcn.ai.queue + shadcn.ai.chat': 24607, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21862, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21862, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25943, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19666, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19666, 'shadcn.ai.terminal + shadcn.ai.chat': 23818, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 22055, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 22055, 'shadcn.ai.stack-trace + shadcn.ai.chat': 26026, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19529, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19529, 'shadcn.ai.file-tree + shadcn.ai.chat': 27205, 'shadcn.ai.context + shadcn.ai.model-selector': 18339, 'shadcn.ai.context + shadcn.ai.prompt-input': 18339, 'shadcn.ai.context + shadcn.ai.chat': 26068, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18750, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18750, 'shadcn.ai.inline-citation + shadcn.ai.chat': 26629, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21392, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21392, 'shadcn.ai.test-results + shadcn.ai.chat': 25571, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19412, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19412, 'shadcn.ai.subagent + shadcn.ai.chat': 25473, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19466, 'shadcn.ai.model-selector + shadcn.ai.chat': 31898, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31898 },
}
const HEAVIEST_PAIR: Record<StyleName, [string, number]> = {
  'new-york': ['shadcn.table + shadcn.ai.model-selector', 15994],
  'nova': ['shadcn.kbd + shadcn.ai.model-selector', 15951],
  'rhea': ['shadcn.message + shadcn.questionnaire', 15986],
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
  'shadcn.ai.model-selector': 14787,
  'shadcn.ai.prompt-input': 14787,
  'shadcn.ai.chat': 23040,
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
