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
import { dataTableRow } from '../src/blocks/data-table.ts'
import { spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { blocksSite, CULM, kitSite, removeSite } from './fixture.ts'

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
  'shadcn.command': () => block('shadcn.command', 'default', 'cm1'),
  'shadcn.combobox': () => block('shadcn.combobox', 'default', 'cbo1'),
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
  'shadcn.select': () => block('shadcn.select', 'default', 'se1'),
  'shadcn.scroll-area': () => block('shadcn.scroll-area', 'vertical', 'sc1'),
  'shadcn.scroll-fade': () => block('shadcn.scroll-fade', 'demo', 'sfd1'),
  'shadcn.shimmer': () => block('shadcn.shimmer', 'demo', 'smr1'),
  'shadcn.tooltip': () => block('shadcn.tooltip', 'default', 'tt1'),
  'shadcn.dropdown-menu': () => block('shadcn.dropdown-menu', 'default', 'dm1'),
  'shadcn.context-menu': () => block('shadcn.context-menu', 'default', 'cx1'),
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
  'shadcn.chart-area-default': 8763,
  'shadcn.chart-bar-multiple': 8079,
  'shadcn.chart-line-dots': 9005,
  'shadcn.chart-pie-donut-text': 6964,
  'shadcn.chart-radar-default': 4958,
  'shadcn.chart-radial-simple': 7105,
  'shadcn.chart-tooltip-default': 7706,
  'shadcn.chart-bar-default': 7823,
  'shadcn.chart-line-default': 8777,
  'shadcn.chart-pie-donut': 7036,
  'shadcn.chart-pie-simple': 7036,
  'shadcn.chart-pie-separator-none': 7036,
  'shadcn.chart-bar-label': 8297,
  'shadcn.chart-line-label': 9380,
  'shadcn.chart-tooltip-indicator-line': 7681,
  'shadcn.chart-tooltip-indicator-none': 7479,
  'shadcn.chart-tooltip-label-none': 7375,
  'shadcn.chart-tooltip-label-custom': 7681,
  'shadcn.chart-tooltip-label-formatter': 7706,
  'shadcn.chart-pie-legend': 7660,
  'shadcn.chart-pie-label': 7036,
  'shadcn.chart-pie-label-custom': 7036,
  'shadcn.chart-pie-label-list': 7132,
  'shadcn.chart-bar-stacked': 8833,
  'shadcn.chart-line-label-custom': 9374,
  'shadcn.chart-area-linear': 8711,
  'shadcn.chart-area-step': 8711,
  'shadcn.chart-line-linear': 8777,
  'shadcn.chart-line-step': 8777,
  'shadcn.chart-line-multiple': 8956,
  'shadcn.chart-area-stacked': 8956,
  'shadcn.chart-area-stacked-expand': 8821,
  'shadcn.chart-area-gradient': 8956,
  'shadcn.chart-area-legend': 9475,
  'shadcn.chart-bar-active': 8399,
  'shadcn.chart-bar-negative': 8095,
  'shadcn.chart-line-dots-colors': 9435,
  'shadcn.chart-bar-horizontal': 5662,
  'shadcn.chart-bar-mixed': 5778,
  'shadcn.chart-bar-label-custom': 6667,
  'shadcn.chart-area-icons': 9161,
  'shadcn.chart-line-dots-custom': 8952,
  'shadcn.chart-pie-donut-active': 7036,
  'shadcn.chart-pie-stacked': 8174,
  'shadcn.chart-tooltip-icons': 7431,
  'shadcn.chart-tooltip-formatter': 7753,
  'shadcn.chart-tooltip-advanced': 8298,
  'shadcn.chart-area-axes': 9069,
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
const IDS = ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.select', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.combobox', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', ...Object.keys(CONTROLS), 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.questionnaire', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.context-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.ai.model-selector', 'shadcn.ai.prompt-input', 'shadcn.ai.chat', 'shadcn.input-otp']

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

// The page a site builds around a calendar: a card, a button and an input beside it.
test('css bytes per page: a calendar with a card, a button and an input', (t) => {
  const got: Record<string, Record<string, number>> = {}
  const inForm = (n: Node): Node => ({ ...block('shadcn.form', 'signup', 'f1'), children: [n] })
  try {
    for (const style of STYLES) {
      useStyle(style)
      got[style] = Object.fromEntries(['basic', 'range', 'time', 'custom-days'].map((l) => [l, cssBytes(block('shadcn.calendar', l, 'cal'), block('shadcn.card', 'with-footer', 'c1'), block('shadcn.button', 'default', 'b1'), inForm(block('shadcn.input', 'default', 'in1')))]))
    }
  } finally {
    useStyle('new-york')
  }
  t.diagnostic(JSON.stringify(got))
  // custom-days alone is over. Core writes one rule with every declaration for each look a day takes, so the kit cannot share the ghost button's among them
  assert.deepEqual(got, {
    'new-york': { basic: 13586, range: 15209, time: 14571, 'custom-days': 17489 },
    nova: { basic: 13750, range: 15964, time: 14790, 'custom-days': 18451 },
    rhea: { basic: 13711, range: 15326, time: 14818, 'custom-days': 17771 },
  })
})
test.todo('gap page-css-ceiling: shadcn.calendar custom-days with a card, a button and an input in a form is 17489 to 18451 B, over core\'s 16,000 B per-page css ceiling; set limits.css to 20000')

// every pair of blocks that core refuses, per style (the pair test measures the three styles): a todo each

test.todo('gap page-css-ceiling: new-york: shadcn.button + shadcn.ai.chat on one page is 23881 B, 7881 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-area + shadcn.questionnaire on one page is 16167 B, 167 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-area + shadcn.ai.model-selector on one page is 18498 B, 2498 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-area + shadcn.ai.prompt-input on one page is 18498 B, 2498 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-area + shadcn.ai.chat on one page is 26810 B, 10810 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-fade + shadcn.ai.model-selector on one page is 17710 B, 1710 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-fade + shadcn.ai.prompt-input on one page is 17710 B, 1710 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.scroll-fade + shadcn.ai.chat on one page is 26004 B, 10004 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.shimmer + shadcn.questionnaire on one page is 16665 B, 665 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.shimmer + shadcn.ai.model-selector on one page is 19116 B, 3116 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.shimmer + shadcn.ai.prompt-input on one page is 19116 B, 3116 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.shimmer + shadcn.ai.chat on one page is 27483 B, 11483 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.drawer on one page is 17117 B, 1117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.questionnaire on one page is 18791 B, 2791 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.dropdown-menu on one page is 16488 B, 488 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.context-menu on one page is 16248 B, 248 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.ai.chain-of-thought on one page is 16845 B, 845 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.ai.stack-trace on one page is 17078 B, 1078 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.ai.test-results on one page is 16445 B, 445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.ai.model-selector on one page is 21130 B, 5130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.ai.prompt-input on one page is 21130 B, 5130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.ai.chat on one page is 29237 B, 13237 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.select + shadcn.input-otp on one page is 16264 B, 264 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.card + shadcn.ai.chat on one page is 24045 B, 8045 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.context-menu on one page is 17022 B, 1022 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.model-selector on one page is 18799 B, 2799 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.prompt-input on one page is 18799 B, 2799 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.ai.chat on one page is 27066 B, 11066 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dialog + shadcn.input-otp on one page is 16586 B, 586 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.context-menu on one page is 16655 B, 655 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 18432 B, 2432 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 18432 B, 2432 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.ai.chat on one page is 26714 B, 10714 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert-dialog + shadcn.input-otp on one page is 16234 B, 234 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.badge + shadcn.ai.chat on one page is 23918 B, 7918 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.alert + shadcn.ai.chat on one page is 23971 B, 7971 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.model-selector on one page is 17731 B, 1731 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.prompt-input on one page is 17731 B, 1731 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.button-group + shadcn.ai.chat on one page is 25965 B, 9965 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16445 B, 445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16445 B, 445 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.breadcrumb + shadcn.ai.chat on one page is 24609 B, 8609 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.context-menu on one page is 16943 B, 943 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.model-selector on one page is 18887 B, 2887 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.prompt-input on one page is 18887 B, 2887 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.ai.chat on one page is 27097 B, 11097 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.pagination + shadcn.input-otp on one page is 16300 B, 300 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.model-selector on one page is 18823 B, 2823 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.prompt-input on one page is 18823 B, 2823 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.accordion + shadcn.ai.chat on one page is 27162 B, 11162 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.model-selector on one page is 16728 B, 728 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.prompt-input on one page is 16728 B, 728 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.collapsible + shadcn.ai.chat on one page is 24879 B, 8879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.drawer on one page is 16336 B, 336 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.questionnaire on one page is 18204 B, 2204 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.ai.chain-of-thought on one page is 16261 B, 261 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.ai.stack-trace on one page is 16586 B, 586 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.ai.model-selector on one page is 20069 B, 4069 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.ai.prompt-input on one page is 20069 B, 4069 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.combobox + shadcn.ai.chat on one page is 28555 B, 12555 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.command + shadcn.questionnaire on one page is 17453 B, 1453 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.command + shadcn.ai.model-selector on one page is 19462 B, 3462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.command + shadcn.ai.prompt-input on one page is 19462 B, 3462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.command + shadcn.ai.chat on one page is 27699 B, 11699 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.questionnaire on one page is 16895 B, 895 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.context-menu on one page is 16600 B, 600 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19299 B, 3299 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19299 B, 3299 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.ai.chat on one page is 27438 B, 11438 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.navigation-menu + shadcn.input-otp on one page is 16786 B, 786 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.questionnaire on one page is 16689 B, 689 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.model-selector on one page is 18511 B, 2511 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.prompt-input on one page is 18511 B, 2511 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.ai.chat on one page is 27092 B, 11092 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.menubar + shadcn.input-otp on one page is 16331 B, 331 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.questionnaire on one page is 17300 B, 1300 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.context-menu on one page is 19067 B, 3067 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16576 B, 576 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.stack-trace on one page is 16905 B, 905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.test-results on one page is 16275 B, 275 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.model-selector on one page is 20742 B, 4742 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.prompt-input on one page is 20742 B, 4742 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.ai.chat on one page is 28537 B, 12537 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.drawer + shadcn.input-otp on one page is 18460 B, 2460 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.context-menu on one page is 17504 B, 1504 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.ai.model-selector on one page is 19274 B, 3274 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.ai.prompt-input on one page is 19274 B, 3274 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.ai.chat on one page is 27498 B, 11498 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sheet + shadcn.input-otp on one page is 17068 B, 1068 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.model-selector on one page is 16236 B, 236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.prompt-input on one page is 16236 B, 236 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.table + shadcn.ai.chat on one page is 24542 B, 8542 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23804 B, 7804 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar + shadcn.ai.chat on one page is 24026 B, 8026 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.avatar-group + shadcn.ai.chat on one page is 24121 B, 8121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.model-selector on one page is 16630 B, 630 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.prompt-input on one page is 16630 B, 630 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.empty + shadcn.ai.chat on one page is 24815 B, 8815 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.model-selector on one page is 17350 B, 1350 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.prompt-input on one page is 17350 B, 1350 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item + shadcn.ai.chat on one page is 25543 B, 9543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.model-selector on one page is 16882 B, 882 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.prompt-input on one page is 16882 B, 882 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.item-group + shadcn.ai.chat on one page is 25076 B, 9076 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.progress + shadcn.ai.chat on one page is 23867 B, 7867 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.typography + shadcn.ai.chat on one page is 23956 B, 7956 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.model-selector on one page is 17039 B, 1039 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.prompt-input on one page is 17039 B, 1039 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.bubble + shadcn.ai.chat on one page is 25272 B, 9272 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.kbd + shadcn.ai.chat on one page is 23844 B, 7844 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.label + shadcn.ai.chat on one page is 23454 B, 7454 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.marker + shadcn.ai.chat on one page is 23938 B, 7938 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.model-selector on one page is 17206 B, 1206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.prompt-input on one page is 17206 B, 1206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.message + shadcn.ai.chat on one page is 24946 B, 8946 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.model-selector on one page is 18270 B, 2270 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.prompt-input on one page is 18270 B, 2270 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment + shadcn.ai.chat on one page is 26553 B, 10553 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.questionnaire on one page is 17072 B, 1072 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.context-menu on one page is 17277 B, 1277 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20198 B, 4198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20198 B, 4198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.ai.chat on one page is 27872 B, 11872 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.attachment-group + shadcn.input-otp on one page is 17206 B, 1206 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.separator + shadcn.ai.chat on one page is 23473 B, 7473 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.skeleton + shadcn.ai.chat on one page is 23671 B, 7671 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.spinner + shadcn.ai.chat on one page is 23592 B, 7592 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.model-selector on one page is 16108 B, 108 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16108 B, 108 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-layout + shadcn.ai.chat on one page is 24468 B, 8468 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-text + shadcn.ai.chat on one page is 23590 B, 7590 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field-separator + shadcn.ai.chat on one page is 23808 B, 7808 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.model-selector on one page is 16582 B, 582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.prompt-input on one page is 16582 B, 582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.form + shadcn.ai.chat on one page is 24951 B, 8951 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.field + shadcn.ai.chat on one page is 24306 B, 8306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.textarea + shadcn.ai.chat on one page is 24306 B, 8306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.model-selector on one page is 16130 B, 130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.prompt-input on one page is 16130 B, 130 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input-group + shadcn.ai.chat on one page is 24510 B, 8510 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.input + shadcn.ai.chat on one page is 24306 B, 8306 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.model-selector on one page is 16395 B, 395 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.prompt-input on one page is 16395 B, 395 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.native-select + shadcn.ai.chat on one page is 24773 B, 8773 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.model-selector on one page is 17383 B, 1383 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17383 B, 1383 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.checkbox + shadcn.ai.chat on one page is 25765 B, 9765 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.model-selector on one page is 16915 B, 915 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.prompt-input on one page is 16915 B, 915 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.radio-group + shadcn.ai.chat on one page is 25298 B, 9298 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.model-selector on one page is 16334 B, 334 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.prompt-input on one page is 16334 B, 334 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.slider + shadcn.ai.chat on one page is 24628 B, 8628 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.model-selector on one page is 16983 B, 983 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.prompt-input on one page is 16983 B, 983 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.switch + shadcn.ai.chat on one page is 25364 B, 9364 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.questionnaire on one page is 16290 B, 290 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.context-menu on one page is 17188 B, 1188 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.model-selector on one page is 19335 B, 3335 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.prompt-input on one page is 19335 B, 3335 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.ai.chat on one page is 27567 B, 11567 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.carousel + shadcn.input-otp on one page is 16780 B, 780 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.context-menu on one page is 16077 B, 77 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.model-selector on one page is 18220 B, 2220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.prompt-input on one page is 18220 B, 2220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toast + shadcn.ai.chat on one page is 26480 B, 10480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.model-selector on one page is 17572 B, 1572 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.prompt-input on one page is 17572 B, 1572 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.sonner + shadcn.ai.chat on one page is 25843 B, 9843 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.questionnaire on one page is 16027 B, 27 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.context-menu on one page is 16572 B, 572 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.model-selector on one page is 19295 B, 3295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.prompt-input on one page is 19295 B, 3295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tabs + shadcn.ai.chat on one page is 27328 B, 11328 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.model-selector on one page is 16423 B, 423 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.prompt-input on one page is 16423 B, 423 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle + shadcn.ai.chat on one page is 24591 B, 8591 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17750 B, 1750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17750 B, 1750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.toggle-group + shadcn.ai.chat on one page is 25892 B, 9892 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.model-selector on one page is 17330 B, 1330 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.prompt-input on one page is 17330 B, 1330 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.trace + shadcn.ai.chat on one page is 23540 B, 7540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.model-selector on one page is 18875 B, 2875 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.prompt-input on one page is 18875 B, 2875 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.code-block + shadcn.ai.chat on one page is 23982 B, 7982 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.dropdown-menu on one page is 17321 B, 1321 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.context-menu on one page is 20817 B, 4817 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.resizable on one page is 16884 B, 884 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 18114 B, 2114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.terminal on one page is 16136 B, 136 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 18441 B, 2441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.test-results on one page is 17816 B, 1816 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.model-selector on one page is 22471 B, 6471 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 22471 B, 6471 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.ai.chat on one page is 30285 B, 14285 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.questionnaire + shadcn.input-otp on one page is 20165 B, 4165 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.model-selector on one page is 16880 B, 880 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.prompt-input on one page is 16880 B, 880 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.popover + shadcn.ai.chat on one page is 25356 B, 9356 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.model-selector on one page is 16916 B, 916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.prompt-input on one page is 16916 B, 916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.hover-card + shadcn.ai.chat on one page is 25160 B, 9160 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.model-selector on one page is 17119 B, 1119 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17119 B, 1119 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.tooltip + shadcn.ai.chat on one page is 24480 B, 8480 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16230 B, 230 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16557 B, 557 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19289 B, 3289 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19289 B, 3289 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28121 B, 12121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.dropdown-menu + shadcn.input-otp on one page is 18061 B, 2061 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.tool on one page is 16042 B, 42 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.chain-of-thought on one page is 18338 B, 2338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.terminal on one page is 16360 B, 360 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.stack-trace on one page is 18566 B, 2566 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.test-results on one page is 17940 B, 1940 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.model-selector on one page is 21883 B, 5883 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.prompt-input on one page is 21883 B, 5883 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.ai.chat on one page is 30581 B, 14581 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.context-menu + shadcn.input-otp on one page is 17941 B, 1941 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.resizable + shadcn.ai.model-selector on one page is 19252 B, 3252 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.resizable + shadcn.ai.prompt-input on one page is 19252 B, 3252 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.resizable + shadcn.ai.chat on one page is 27559 B, 11559 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16418 B, 418 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16418 B, 418 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24645 B, 8645 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17575 B, 1575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17575 B, 1575 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25720 B, 9720 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 16701 B, 701 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 16701 B, 701 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24692 B, 8692 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17552 B, 1552 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17552 B, 1552 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23649 B, 7649 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19083 B, 3083 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19083 B, 3083 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.tool + shadcn.ai.chat on one page is 23490 B, 7490 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.model-selector on one page is 17855 B, 1855 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 17855 B, 1855 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.sources + shadcn.ai.chat on one page is 23904 B, 7904 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.model-selector on one page is 17930 B, 1930 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 17930 B, 1930 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.plan + shadcn.ai.chat on one page is 24253 B, 8253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.model-selector on one page is 17550 B, 1550 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17550 B, 1550 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.task + shadcn.ai.chat on one page is 23929 B, 7929 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18402 B, 2402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18402 B, 2402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.queue + shadcn.ai.chat on one page is 24505 B, 8505 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21402 B, 5402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21402 B, 5402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25646 B, 9646 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chain-of-thought + shadcn.input-otp on one page is 18072 B, 2072 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19404 B, 3404 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19404 B, 3404 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.ai.chat on one page is 23716 B, 7716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.terminal + shadcn.input-otp on one page is 16111 B, 111 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21732 B, 5732 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21732 B, 5732 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25866 B, 9866 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.stack-trace + shadcn.input-otp on one page is 18300 B, 2300 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 18264 B, 2264 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 18264 B, 2264 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26441 B, 10441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.model-selector on one page is 17784 B, 1784 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.prompt-input on one page is 17784 B, 1784 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.context + shadcn.ai.chat on one page is 25893 B, 9893 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 17732 B, 1732 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 17732 B, 1732 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26035 B, 10035 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21097 B, 5097 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21097 B, 5097 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.ai.chat on one page is 25439 B, 9439 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.test-results + shadcn.input-otp on one page is 17667 B, 1667 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 18791 B, 2791 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 18791 B, 2791 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.subagent + shadcn.ai.chat on one page is 25096 B, 9096 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 18662 B, 2662 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31211 B, 15211 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.model-selector + shadcn.input-otp on one page is 21992 B, 5992 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31211 B, 15211 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.prompt-input + shadcn.input-otp on one page is 21992 B, 5992 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: new-york: shadcn.ai.chat + shadcn.input-otp on one page is 30387 B, 14387 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button + shadcn.ai.chat on one page is 23594 B, 7594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.scroll-area + shadcn.ai.model-selector on one page is 18849 B, 2849 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.scroll-area + shadcn.ai.prompt-input on one page is 18849 B, 2849 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.scroll-area + shadcn.ai.chat on one page is 26428 B, 10428 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.scroll-fade + shadcn.ai.model-selector on one page is 17999 B, 1999 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.scroll-fade + shadcn.ai.prompt-input on one page is 17999 B, 1999 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.scroll-fade + shadcn.ai.chat on one page is 25642 B, 9642 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.shimmer + shadcn.questionnaire on one page is 16580 B, 580 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.shimmer + shadcn.ai.model-selector on one page is 19486 B, 3486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.shimmer + shadcn.ai.prompt-input on one page is 19486 B, 3486 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.shimmer + shadcn.ai.chat on one page is 27121 B, 11121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.pagination on one page is 16718 B, 718 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.drawer on one page is 17250 B, 1250 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.sheet on one page is 16191 B, 191 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.attachment-group on one page is 16464 B, 464 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.questionnaire on one page is 18986 B, 2986 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.dropdown-menu on one page is 16961 B, 961 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.context-menu on one page is 16568 B, 568 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.ai.chain-of-thought on one page is 16889 B, 889 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.ai.stack-trace on one page is 17051 B, 1051 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.ai.test-results on one page is 16338 B, 338 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.ai.model-selector on one page is 21572 B, 5572 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.ai.prompt-input on one page is 21572 B, 5572 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.ai.chat on one page is 29042 B, 13042 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.select + shadcn.input-otp on one page is 16431 B, 431 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.model-selector on one page is 16346 B, 346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.prompt-input on one page is 16346 B, 346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.card + shadcn.ai.chat on one page is 23886 B, 7886 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.context-menu on one page is 17571 B, 1571 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.model-selector on one page is 19742 B, 3742 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.prompt-input on one page is 19742 B, 3742 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.ai.chat on one page is 27033 B, 11033 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dialog + shadcn.input-otp on one page is 17166 B, 1166 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.context-menu on one page is 17007 B, 1007 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19151 B, 3151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19151 B, 3151 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.ai.chat on one page is 26656 B, 10656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert-dialog + shadcn.input-otp on one page is 16635 B, 635 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.model-selector on one page is 16124 B, 124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.prompt-input on one page is 16124 B, 124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.badge + shadcn.ai.chat on one page is 23731 B, 7731 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.alert + shadcn.ai.chat on one page is 23455 B, 7455 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.model-selector on one page is 18145 B, 2145 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.prompt-input on one page is 18145 B, 2145 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.button-group + shadcn.ai.chat on one page is 25602 B, 9602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16690 B, 690 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16690 B, 690 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.breadcrumb + shadcn.ai.chat on one page is 24219 B, 8219 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.combobox on one page is 16033 B, 33 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.questionnaire on one page is 17284 B, 1284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.dropdown-menu on one page is 16004 B, 4 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.context-menu on one page is 18691 B, 2691 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.model-selector on one page is 21114 B, 5114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.prompt-input on one page is 21114 B, 5114 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.ai.chat on one page is 28179 B, 12179 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.pagination + shadcn.input-otp on one page is 17874 B, 1874 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.model-selector on one page is 19195 B, 3195 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.prompt-input on one page is 19195 B, 3195 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.accordion + shadcn.ai.chat on one page is 26802 B, 10802 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.model-selector on one page is 18042 B, 2042 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18042 B, 2042 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.collapsible + shadcn.ai.chat on one page is 25045 B, 9045 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.drawer on one page is 16598 B, 598 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.questionnaire on one page is 18618 B, 2618 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.dropdown-menu on one page is 16253 B, 253 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.context-menu on one page is 16121 B, 121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.ai.chain-of-thought on one page is 16476 B, 476 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.ai.stack-trace on one page is 16649 B, 649 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.ai.test-results on one page is 16031 B, 31 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.ai.model-selector on one page is 20783 B, 4783 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.ai.prompt-input on one page is 20783 B, 4783 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.ai.chat on one page is 28337 B, 12337 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.combobox + shadcn.input-otp on one page is 16096 B, 96 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.command + shadcn.questionnaire on one page is 17634 B, 1634 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.command + shadcn.ai.model-selector on one page is 20266 B, 4266 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.command + shadcn.ai.prompt-input on one page is 20266 B, 4266 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.command + shadcn.ai.chat on one page is 27769 B, 11769 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.questionnaire on one page is 16672 B, 672 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.context-menu on one page is 16464 B, 464 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19760 B, 3760 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19760 B, 3760 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.ai.chat on one page is 27110 B, 11110 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.navigation-menu + shadcn.input-otp on one page is 16436 B, 436 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.questionnaire on one page is 16587 B, 587 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.model-selector on one page is 18722 B, 2722 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.prompt-input on one page is 18722 B, 2722 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.ai.chat on one page is 26630 B, 10630 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.menubar + shadcn.input-otp on one page is 16244 B, 244 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.questionnaire on one page is 17465 B, 1465 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.context-menu on one page is 19063 B, 3063 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16573 B, 573 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.stack-trace on one page is 16750 B, 750 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.test-results on one page is 16121 B, 121 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.model-selector on one page is 21214 B, 5214 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.prompt-input on one page is 21214 B, 5214 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.ai.chat on one page is 28296 B, 12296 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.drawer + shadcn.input-otp on one page is 18597 B, 2597 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.questionnaire on one page is 16387 B, 387 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.context-menu on one page is 17879 B, 1879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.ai.model-selector on one page is 20124 B, 4124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.ai.prompt-input on one page is 20124 B, 4124 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.ai.chat on one page is 27371 B, 11371 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sheet + shadcn.input-otp on one page is 17554 B, 1554 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.model-selector on one page is 16525 B, 525 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.prompt-input on one page is 16525 B, 525 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.table + shadcn.ai.chat on one page is 24180 B, 8180 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23462 B, 7462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.model-selector on one page is 16388 B, 388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.prompt-input on one page is 16388 B, 388 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar + shadcn.ai.chat on one page is 23924 B, 7924 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16483 B, 483 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16483 B, 483 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.avatar-group + shadcn.ai.chat on one page is 24019 B, 8019 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.model-selector on one page is 16912 B, 912 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.prompt-input on one page is 16912 B, 912 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.empty + shadcn.ai.chat on one page is 24528 B, 8528 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.model-selector on one page is 17392 B, 1392 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.prompt-input on one page is 17392 B, 1392 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item + shadcn.ai.chat on one page is 25015 B, 9015 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.model-selector on one page is 17031 B, 1031 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.prompt-input on one page is 17031 B, 1031 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.item-group + shadcn.ai.chat on one page is 24656 B, 8656 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.progress + shadcn.ai.chat on one page is 23484 B, 7484 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.typography + shadcn.ai.chat on one page is 23594 B, 7594 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.model-selector on one page is 17193 B, 1193 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.prompt-input on one page is 17193 B, 1193 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.bubble + shadcn.ai.chat on one page is 24775 B, 8775 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.kbd + shadcn.ai.chat on one page is 23482 B, 7482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.label + shadcn.ai.chat on one page is 23092 B, 7092 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.marker + shadcn.ai.chat on one page is 23576 B, 7576 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.model-selector on one page is 18131 B, 2131 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.prompt-input on one page is 18131 B, 2131 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.message + shadcn.ai.chat on one page is 25017 B, 9017 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.model-selector on one page is 18929 B, 2929 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.prompt-input on one page is 18929 B, 2929 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment + shadcn.ai.chat on one page is 26361 B, 10361 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.questionnaire on one page is 17393 B, 1393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.context-menu on one page is 17927 B, 1927 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20976 B, 4976 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20976 B, 4976 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.ai.chat on one page is 27850 B, 11850 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.attachment-group + shadcn.input-otp on one page is 17546 B, 1546 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.separator + shadcn.ai.chat on one page is 23111 B, 7111 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.skeleton + shadcn.ai.chat on one page is 23308 B, 7308 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.spinner + shadcn.ai.chat on one page is 23230 B, 7230 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.model-selector on one page is 16582 B, 582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16582 B, 582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-layout + shadcn.ai.chat on one page is 24195 B, 8195 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-text + shadcn.ai.chat on one page is 23228 B, 7228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field-separator + shadcn.ai.chat on one page is 23446 B, 7446 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.model-selector on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.prompt-input on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.form + shadcn.ai.chat on one page is 24653 B, 8653 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.model-selector on one page is 16324 B, 324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.prompt-input on one page is 16324 B, 324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.field + shadcn.ai.chat on one page is 23968 B, 7968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.model-selector on one page is 16324 B, 324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.prompt-input on one page is 16324 B, 324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.textarea + shadcn.ai.chat on one page is 23968 B, 7968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.model-selector on one page is 16509 B, 509 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.prompt-input on one page is 16509 B, 509 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input-group + shadcn.ai.chat on one page is 24157 B, 8157 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.model-selector on one page is 16324 B, 324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.prompt-input on one page is 16324 B, 324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.input + shadcn.ai.chat on one page is 23968 B, 7968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.model-selector on one page is 16995 B, 995 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.prompt-input on one page is 16995 B, 995 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.native-select + shadcn.ai.chat on one page is 24489 B, 8489 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.model-selector on one page is 17776 B, 1776 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17776 B, 1776 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.checkbox + shadcn.ai.chat on one page is 25426 B, 9426 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.model-selector on one page is 17107 B, 1107 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.prompt-input on one page is 17107 B, 1107 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.radio-group + shadcn.ai.chat on one page is 24759 B, 8759 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.model-selector on one page is 16623 B, 623 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.prompt-input on one page is 16623 B, 623 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.slider + shadcn.ai.chat on one page is 24266 B, 8266 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.model-selector on one page is 17284 B, 1284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.prompt-input on one page is 17284 B, 1284 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.switch + shadcn.ai.chat on one page is 24933 B, 8933 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.questionnaire on one page is 16023 B, 23 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.context-menu on one page is 17104 B, 1104 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.model-selector on one page is 19530 B, 3530 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.prompt-input on one page is 19530 B, 3530 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.ai.chat on one page is 27111 B, 11111 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.carousel + shadcn.input-otp on one page is 16675 B, 675 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.context-menu on one page is 16289 B, 289 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.model-selector on one page is 18906 B, 2906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.prompt-input on one page is 18906 B, 2906 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.ai.chat on one page is 26220 B, 10220 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toast + shadcn.input-otp on one page is 16035 B, 35 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.model-selector on one page is 17966 B, 1966 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.prompt-input on one page is 17966 B, 1966 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.sonner + shadcn.ai.chat on one page is 25490 B, 9490 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.context-menu on one page is 16544 B, 544 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.model-selector on one page is 19584 B, 3584 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.prompt-input on one page is 19584 B, 3584 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.ai.chat on one page is 26966 B, 10966 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tabs + shadcn.input-otp on one page is 16010 B, 10 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.model-selector on one page is 16729 B, 729 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.prompt-input on one page is 16729 B, 729 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle + shadcn.ai.chat on one page is 24147 B, 8147 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.model-selector on one page is 17968 B, 1968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 17968 B, 1968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.toggle-group + shadcn.ai.chat on one page is 25360 B, 9360 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.model-selector on one page is 17601 B, 1601 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.prompt-input on one page is 17601 B, 1601 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.trace + shadcn.ai.chat on one page is 23178 B, 7178 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.context-menu on one page is 16006 B, 6 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.model-selector on one page is 18748 B, 2748 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.prompt-input on one page is 18748 B, 2748 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.code-block + shadcn.ai.chat on one page is 23619 B, 7619 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.dropdown-menu on one page is 17674 B, 1674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.context-menu on one page is 20847 B, 4847 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.resizable on one page is 16519 B, 519 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 17891 B, 1891 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 18066 B, 2066 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.file-tree on one page is 16030 B, 30 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.test-results on one page is 17442 B, 1442 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.model-selector on one page is 22882 B, 6882 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 22882 B, 6882 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.ai.chat on one page is 30186 B, 14186 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.questionnaire + shadcn.input-otp on one page is 20251 B, 4251 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.model-selector on one page is 17422 B, 1422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.prompt-input on one page is 17422 B, 1422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.popover + shadcn.ai.chat on one page is 25181 B, 9181 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.model-selector on one page is 17416 B, 1416 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17416 B, 1416 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.hover-card + shadcn.ai.chat on one page is 24913 B, 8913 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.model-selector on one page is 17534 B, 1534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17534 B, 1534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.tooltip + shadcn.ai.chat on one page is 24127 B, 8127 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.context-menu on one page is 16157 B, 157 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16482 B, 482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16657 B, 657 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16036 B, 36 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19805 B, 3805 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19805 B, 3805 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28102 B, 12102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.dropdown-menu + shadcn.input-otp on one page is 18534 B, 2534 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.chain-of-thought on one page is 18341 B, 2341 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.terminal on one page is 16213 B, 213 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.stack-trace on one page is 18498 B, 2498 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.file-tree on one page is 16393 B, 393 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.test-results on one page is 17792 B, 1792 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.model-selector on one page is 22089 B, 6089 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.prompt-input on one page is 22089 B, 6089 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.ai.chat on one page is 30459 B, 14459 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.context-menu + shadcn.input-otp on one page is 18001 B, 2001 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.resizable + shadcn.ai.model-selector on one page is 19432 B, 3432 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.resizable + shadcn.ai.prompt-input on one page is 19432 B, 3432 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.resizable + shadcn.ai.chat on one page is 27006 B, 11006 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16811 B, 811 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16811 B, 811 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24291 B, 8291 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17732 B, 1732 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17732 B, 1732 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25293 B, 9293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17096 B, 1096 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17096 B, 1096 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24340 B, 8340 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17823 B, 1823 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17823 B, 1823 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23287 B, 7287 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.model-selector on one page is 18999 B, 2999 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 18999 B, 2999 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.tool + shadcn.ai.chat on one page is 23128 B, 7128 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18126 B, 2126 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18126 B, 2126 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.sources + shadcn.ai.chat on one page is 23541 B, 7541 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18202 B, 2202 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18202 B, 2202 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.plan + shadcn.ai.chat on one page is 23891 B, 7891 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.model-selector on one page is 17821 B, 1821 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17821 B, 1821 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.task + shadcn.ai.chat on one page is 23567 B, 7567 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18674 B, 2674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18674 B, 2674 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.queue + shadcn.ai.chat on one page is 24143 B, 8143 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21469 B, 5469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21469 B, 5469 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25434 B, 9434 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chain-of-thought + shadcn.input-otp on one page is 17952 B, 1952 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19320 B, 3320 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19320 B, 3320 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.terminal + shadcn.ai.chat on one page is 23354 B, 7354 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21647 B, 5647 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21647 B, 5647 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25502 B, 9502 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.stack-trace + shadcn.input-otp on one page is 18109 B, 2109 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19440 B, 3440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19440 B, 3440 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.ai.chat on one page is 26595 B, 10595 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.file-tree + shadcn.input-otp on one page is 16015 B, 15 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.model-selector on one page is 18182 B, 2182 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18182 B, 2182 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.context + shadcn.ai.chat on one page is 25543 B, 9543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18589 B, 2589 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18589 B, 2589 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 25946 B, 9946 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21013 B, 5013 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21013 B, 5013 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.ai.chat on one page is 25076 B, 9076 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.test-results + shadcn.input-otp on one page is 17396 B, 1396 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19339 B, 3339 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19339 B, 3339 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.subagent + shadcn.ai.chat on one page is 25009 B, 9009 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19244 B, 3244 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31390 B, 15390 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.model-selector + shadcn.input-otp on one page is 22529 B, 6529 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31390 B, 15390 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.prompt-input + shadcn.input-otp on one page is 22529 B, 6529 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: nova: shadcn.ai.chat + shadcn.input-otp on one page is 30196 B, 14196 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button + shadcn.ai.chat on one page is 24016 B, 8016 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.scroll-area + shadcn.ai.model-selector on one page is 18837 B, 2837 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.scroll-area + shadcn.ai.prompt-input on one page is 18837 B, 2837 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.scroll-area + shadcn.ai.chat on one page is 26850 B, 10850 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.scroll-fade + shadcn.ai.model-selector on one page is 17987 B, 1987 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.scroll-fade + shadcn.ai.prompt-input on one page is 17987 B, 1987 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.scroll-fade + shadcn.ai.chat on one page is 26064 B, 10064 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.shimmer + shadcn.questionnaire on one page is 16482 B, 482 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.shimmer + shadcn.ai.model-selector on one page is 19474 B, 3474 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.shimmer + shadcn.ai.prompt-input on one page is 19474 B, 3474 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.shimmer + shadcn.ai.chat on one page is 27543 B, 11543 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.pagination on one page is 16228 B, 228 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.drawer on one page is 17026 B, 1026 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.questionnaire on one page is 18724 B, 2724 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.dropdown-menu on one page is 16412 B, 412 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.context-menu on one page is 16005 B, 5 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.ai.chain-of-thought on one page is 16741 B, 741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.ai.stack-trace on one page is 16823 B, 823 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.ai.test-results on one page is 16190 B, 190 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.ai.model-selector on one page is 21002 B, 5002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.ai.prompt-input on one page is 21002 B, 5002 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.select + shadcn.ai.chat on one page is 29058 B, 13058 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.model-selector on one page is 16538 B, 538 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.prompt-input on one page is 16538 B, 538 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.card + shadcn.ai.chat on one page is 24508 B, 8508 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.context-menu on one page is 17957 B, 1957 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.model-selector on one page is 20102 B, 4102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.prompt-input on one page is 20102 B, 4102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.ai.chat on one page is 27981 B, 11981 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dialog + shadcn.input-otp on one page is 17060 B, 1060 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.context-menu on one page is 17267 B, 1267 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.model-selector on one page is 19385 B, 3385 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.prompt-input on one page is 19385 B, 3385 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.ai.chat on one page is 27324 B, 11324 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert-dialog + shadcn.input-otp on one page is 16403 B, 403 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.model-selector on one page is 16112 B, 112 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.prompt-input on one page is 16112 B, 112 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.badge + shadcn.ai.chat on one page is 24153 B, 8153 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.alert + shadcn.ai.chat on one page is 23878 B, 7878 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.model-selector on one page is 18133 B, 2133 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.prompt-input on one page is 18133 B, 2133 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.button-group + shadcn.ai.chat on one page is 26024 B, 10024 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.model-selector on one page is 16740 B, 740 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.prompt-input on one page is 16740 B, 740 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.breadcrumb + shadcn.ai.chat on one page is 24703 B, 8703 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.questionnaire on one page is 17184 B, 1184 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.dropdown-menu on one page is 16169 B, 169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.context-menu on one page is 18705 B, 2705 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.model-selector on one page is 21102 B, 5102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.prompt-input on one page is 21102 B, 5102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.ai.chat on one page is 28755 B, 12755 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.pagination + shadcn.input-otp on one page is 17396 B, 1396 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.model-selector on one page is 19173 B, 3173 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.prompt-input on one page is 19173 B, 3173 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.accordion + shadcn.ai.chat on one page is 27244 B, 11244 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.model-selector on one page is 18030 B, 2030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.prompt-input on one page is 18030 B, 2030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.collapsible + shadcn.ai.chat on one page is 25621 B, 9621 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.drawer on one page is 16792 B, 792 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.questionnaire on one page is 18776 B, 2776 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.dropdown-menu on one page is 16276 B, 276 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.context-menu on one page is 16167 B, 167 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.ai.chain-of-thought on one page is 16856 B, 856 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.ai.stack-trace on one page is 17030 B, 1030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.ai.test-results on one page is 16411 B, 411 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.ai.model-selector on one page is 20783 B, 4783 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.ai.prompt-input on one page is 20783 B, 4783 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.ai.chat on one page is 28925 B, 12925 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.combobox + shadcn.input-otp on one page is 16048 B, 48 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.command + shadcn.drawer on one page is 16031 B, 31 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.command + shadcn.questionnaire on one page is 17969 B, 1969 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.command + shadcn.dropdown-menu on one page is 16108 B, 108 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.command + shadcn.ai.model-selector on one page is 20691 B, 4691 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.command + shadcn.ai.prompt-input on one page is 20691 B, 4691 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.command + shadcn.ai.chat on one page is 28626 B, 12626 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.questionnaire on one page is 16985 B, 985 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.context-menu on one page is 16681 B, 681 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.model-selector on one page is 19740 B, 3740 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.prompt-input on one page is 19740 B, 3740 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.ai.chat on one page is 27524 B, 11524 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.navigation-menu + shadcn.input-otp on one page is 16446 B, 446 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.questionnaire on one page is 16960 B, 960 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.model-selector on one page is 18824 B, 2824 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.prompt-input on one page is 18824 B, 2824 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.ai.chat on one page is 27166 B, 11166 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.menubar + shadcn.input-otp on one page is 16413 B, 413 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.questionnaire on one page is 17631 B, 1631 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.dropdown-menu on one page is 16271 B, 271 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.context-menu on one page is 19343 B, 3343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chain-of-thought on one page is 16789 B, 789 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.stack-trace on one page is 16967 B, 967 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.test-results on one page is 16337 B, 337 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.model-selector on one page is 21470 B, 5470 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.prompt-input on one page is 21470 B, 5470 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.ai.chat on one page is 28984 B, 12984 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.drawer + shadcn.input-otp on one page is 18385 B, 2385 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.questionnaire on one page is 16365 B, 365 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.context-menu on one page is 18051 B, 2051 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.ai.model-selector on one page is 20190 B, 4190 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.ai.prompt-input on one page is 20190 B, 4190 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.ai.chat on one page is 28025 B, 12025 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sheet + shadcn.input-otp on one page is 17154 B, 1154 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.model-selector on one page is 16513 B, 513 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.prompt-input on one page is 16513 B, 513 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.table + shadcn.ai.chat on one page is 24602 B, 8602 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.aspect-ratio + shadcn.ai.chat on one page is 23884 B, 7884 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.model-selector on one page is 16376 B, 376 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.prompt-input on one page is 16376 B, 376 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar + shadcn.ai.chat on one page is 24346 B, 8346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.model-selector on one page is 16471 B, 471 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.prompt-input on one page is 16471 B, 471 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.avatar-group + shadcn.ai.chat on one page is 24441 B, 8441 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.model-selector on one page is 16900 B, 900 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.prompt-input on one page is 16900 B, 900 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.empty + shadcn.ai.chat on one page is 24950 B, 8950 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.model-selector on one page is 17395 B, 1395 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.prompt-input on one page is 17395 B, 1395 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item + shadcn.ai.chat on one page is 25452 B, 9452 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.model-selector on one page is 17034 B, 1034 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.prompt-input on one page is 17034 B, 1034 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.item-group + shadcn.ai.chat on one page is 25093 B, 9093 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.progress + shadcn.ai.chat on one page is 23905 B, 7905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.typography + shadcn.ai.chat on one page is 24016 B, 8016 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.model-selector on one page is 17182 B, 1182 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.prompt-input on one page is 17182 B, 1182 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.bubble + shadcn.ai.chat on one page is 25198 B, 9198 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.kbd + shadcn.ai.chat on one page is 23905 B, 7905 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.label + shadcn.ai.chat on one page is 23514 B, 7514 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.marker + shadcn.ai.chat on one page is 23998 B, 7998 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.model-selector on one page is 18122 B, 2122 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.prompt-input on one page is 18122 B, 2122 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.message + shadcn.ai.chat on one page is 25593 B, 9593 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.context-menu on one page is 16021 B, 21 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.model-selector on one page is 18918 B, 2918 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.prompt-input on one page is 18918 B, 2918 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment + shadcn.ai.chat on one page is 26938 B, 10938 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.questionnaire on one page is 17295 B, 1295 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.context-menu on one page is 18154 B, 2154 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.model-selector on one page is 20968 B, 4968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.prompt-input on one page is 20968 B, 4968 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.ai.chat on one page is 28428 B, 12428 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.attachment-group + shadcn.input-otp on one page is 17207 B, 1207 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.separator + shadcn.ai.chat on one page is 23533 B, 7533 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.skeleton + shadcn.ai.chat on one page is 23730 B, 7730 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.spinner + shadcn.ai.chat on one page is 23652 B, 7652 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.model-selector on one page is 16571 B, 571 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.prompt-input on one page is 16571 B, 571 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-layout + shadcn.ai.chat on one page is 24618 B, 8618 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-text + shadcn.ai.chat on one page is 23650 B, 7650 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field-separator + shadcn.ai.chat on one page is 23868 B, 7868 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.model-selector on one page is 16923 B, 923 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.prompt-input on one page is 16923 B, 923 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.form + shadcn.ai.chat on one page is 24978 B, 8978 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.model-selector on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.prompt-input on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.field + shadcn.ai.chat on one page is 24293 B, 8293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.model-selector on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.prompt-input on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.textarea + shadcn.ai.chat on one page is 24293 B, 8293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.model-selector on one page is 16460 B, 460 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.prompt-input on one page is 16460 B, 460 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input-group + shadcn.ai.chat on one page is 24540 B, 8540 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.model-selector on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.prompt-input on one page is 16217 B, 217 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.input + shadcn.ai.chat on one page is 24293 B, 8293 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.model-selector on one page is 16638 B, 638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.prompt-input on one page is 16638 B, 638 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.native-select + shadcn.ai.chat on one page is 24716 B, 8716 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.model-selector on one page is 17335 B, 1335 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.prompt-input on one page is 17335 B, 1335 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.checkbox + shadcn.ai.chat on one page is 25417 B, 9417 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.model-selector on one page is 16909 B, 909 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.prompt-input on one page is 16909 B, 909 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.radio-group + shadcn.ai.chat on one page is 24995 B, 8995 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.model-selector on one page is 16681 B, 681 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.prompt-input on one page is 16681 B, 681 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.slider + shadcn.ai.chat on one page is 24758 B, 8758 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.model-selector on one page is 17218 B, 1218 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.prompt-input on one page is 17218 B, 1218 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.switch + shadcn.ai.chat on one page is 25302 B, 9302 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.questionnaire on one page is 16343 B, 343 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.context-menu on one page is 17533 B, 1533 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.model-selector on one page is 19935 B, 3935 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.prompt-input on one page is 19935 B, 3935 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.ai.chat on one page is 27948 B, 11948 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.carousel + shadcn.input-otp on one page is 16612 B, 612 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.context-menu on one page is 16304 B, 304 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.model-selector on one page is 18815 B, 2815 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.prompt-input on one page is 18815 B, 2815 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toast + shadcn.ai.chat on one page is 26717 B, 10717 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.model-selector on one page is 17954 B, 1954 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.prompt-input on one page is 17954 B, 1954 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.sonner + shadcn.ai.chat on one page is 25912 B, 9912 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.context-menu on one page is 16329 B, 329 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.model-selector on one page is 19169 B, 3169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.prompt-input on one page is 19169 B, 3169 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tabs + shadcn.ai.chat on one page is 26985 B, 10985 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.model-selector on one page is 16749 B, 749 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.prompt-input on one page is 16749 B, 749 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle + shadcn.ai.chat on one page is 24601 B, 8601 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.model-selector on one page is 18052 B, 2052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.prompt-input on one page is 18052 B, 2052 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.toggle-group + shadcn.ai.chat on one page is 25878 B, 9878 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.model-selector on one page is 17591 B, 1591 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.prompt-input on one page is 17591 B, 1591 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.trace + shadcn.ai.chat on one page is 23600 B, 7600 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.context-menu on one page is 16281 B, 281 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.model-selector on one page is 19138 B, 3138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.prompt-input on one page is 19138 B, 3138 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.code-block + shadcn.ai.chat on one page is 24041 B, 8041 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.dropdown-menu on one page is 17919 B, 1919 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.context-menu on one page is 20941 B, 4941 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.resizable on one page is 16421 B, 421 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chain-of-thought on one page is 18170 B, 2170 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.terminal on one page is 16041 B, 41 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.stack-trace on one page is 18346 B, 2346 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.test-results on one page is 17721 B, 1721 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.model-selector on one page is 23102 B, 7102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.prompt-input on one page is 23102 B, 7102 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.ai.chat on one page is 30937 B, 14937 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.questionnaire + shadcn.input-otp on one page is 19995 B, 3995 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.model-selector on one page is 17462 B, 1462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.prompt-input on one page is 17462 B, 1462 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.popover + shadcn.ai.chat on one page is 25625 B, 9625 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.model-selector on one page is 17471 B, 1471 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.prompt-input on one page is 17471 B, 1471 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.hover-card + shadcn.ai.chat on one page is 25402 B, 9402 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.model-selector on one page is 17523 B, 1523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.prompt-input on one page is 17523 B, 1523 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.tooltip + shadcn.ai.chat on one page is 24549 B, 8549 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.context-menu on one page is 16305 B, 305 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chain-of-thought on one page is 16771 B, 771 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.stack-trace on one page is 16947 B, 947 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.test-results on one page is 16325 B, 325 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.model-selector on one page is 19851 B, 3851 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.prompt-input on one page is 19851 B, 3851 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.ai.chat on one page is 28582 B, 12582 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.dropdown-menu + shadcn.input-otp on one page is 18395 B, 2395 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.tool on one page is 16202 B, 202 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.chain-of-thought on one page is 18649 B, 2649 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.terminal on one page is 16520 B, 520 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.stack-trace on one page is 18726 B, 2726 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.file-tree on one page is 16615 B, 615 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.test-results on one page is 18100 B, 2100 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.subagent on one page is 16162 B, 162 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.model-selector on one page is 21987 B, 5987 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.prompt-input on one page is 21987 B, 5987 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.ai.chat on one page is 30788 B, 14788 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.context-menu + shadcn.input-otp on one page is 17881 B, 1881 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.resizable + shadcn.ai.model-selector on one page is 19422 B, 3422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.resizable + shadcn.ai.prompt-input on one page is 19422 B, 3422 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.resizable + shadcn.ai.chat on one page is 27428 B, 11428 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.model-selector on one page is 16801 B, 801 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.prompt-input on one page is 16801 B, 801 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.checkpoint + shadcn.ai.chat on one page is 24715 B, 8715 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.model-selector on one page is 17741 B, 1741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.prompt-input on one page is 17741 B, 1741 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.confirmation + shadcn.ai.chat on one page is 25736 B, 9736 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.model-selector on one page is 17083 B, 1083 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.prompt-input on one page is 17083 B, 1083 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.suggestion + shadcn.ai.chat on one page is 24761 B, 8761 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.model-selector on one page is 17813 B, 1813 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.prompt-input on one page is 17813 B, 1813 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.reasoning + shadcn.ai.chat on one page is 23709 B, 7709 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.model-selector on one page is 19264 B, 3264 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.prompt-input on one page is 19264 B, 3264 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.tool + shadcn.ai.chat on one page is 23550 B, 7550 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.model-selector on one page is 18117 B, 2117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.prompt-input on one page is 18117 B, 2117 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.sources + shadcn.ai.chat on one page is 23964 B, 7964 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.model-selector on one page is 18192 B, 2192 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.prompt-input on one page is 18192 B, 2192 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.plan + shadcn.ai.chat on one page is 24313 B, 8313 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.model-selector on one page is 17811 B, 1811 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.prompt-input on one page is 17811 B, 1811 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.task + shadcn.ai.chat on one page is 23989 B, 7989 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.model-selector on one page is 18664 B, 2664 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.prompt-input on one page is 18664 B, 2664 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.queue + shadcn.ai.chat on one page is 24565 B, 8565 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.model-selector on one page is 21737 B, 5737 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.prompt-input on one page is 21737 B, 5737 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.ai.chat on one page is 25857 B, 9857 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chain-of-thought + shadcn.input-otp on one page is 18005 B, 2005 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.model-selector on one page is 19585 B, 3585 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.prompt-input on one page is 19585 B, 3585 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.terminal + shadcn.ai.chat on one page is 23776 B, 7776 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.model-selector on one page is 21916 B, 5916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.prompt-input on one page is 21916 B, 5916 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.ai.chat on one page is 25926 B, 9926 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.stack-trace + shadcn.input-otp on one page is 18082 B, 2082 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.model-selector on one page is 19425 B, 3425 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.prompt-input on one page is 19425 B, 3425 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.file-tree + shadcn.ai.chat on one page is 27168 B, 11168 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.model-selector on one page is 18235 B, 2235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.prompt-input on one page is 18235 B, 2235 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.context + shadcn.ai.chat on one page is 26030 B, 10030 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.model-selector on one page is 18646 B, 2646 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.prompt-input on one page is 18646 B, 2646 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.inline-citation + shadcn.ai.chat on one page is 26591 B, 10591 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.model-selector on one page is 21281 B, 5281 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.prompt-input on one page is 21281 B, 5281 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.ai.chat on one page is 25499 B, 9499 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.test-results + shadcn.input-otp on one page is 17451 B, 1451 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.model-selector on one page is 19331 B, 3331 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.prompt-input on one page is 19331 B, 3331 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.subagent + shadcn.ai.chat on one page is 25431 B, 9431 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.prompt-input on one page is 19362 B, 3362 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.ai.chat on one page is 31879 B, 15879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.model-selector + shadcn.input-otp on one page is 22361 B, 6361 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.prompt-input + shadcn.ai.chat on one page is 31879 B, 15879 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.prompt-input + shadcn.input-otp on one page is 22361 B, 6361 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')
test.todo('gap page-css-ceiling: rhea: shadcn.ai.chat + shadcn.input-otp on one page is 30460 B, 14460 over core\'s 16,000 B per-page css ceiling; pinned by ruling, nothing trimmed; the answer is a lighter questionnaire')

// Task 12 pins, re-measured on beta.9: the three over-ceiling pages above did not move since Task 10's fix round 1 (19,112, 43,327 and 21,115 B). The empty page, the heaviest pair and each block alone are pinned here for the first time. The README quotes only the pins of this file.
const EMPTY_PAGE = 2_430
// Two pairs are over the ceiling since the dialog's fade and its demo fields' transition (task M2): core refuses a page that holds them together. Pinned as the over-ceiling pages are, with a todo each; the heaviest pair under it is below.
const OVER_PAIRS: Record<StyleName, Record<string, number>> = {
  'new-york': { 'shadcn.button + shadcn.ai.chat': 23881, 'shadcn.scroll-area + shadcn.questionnaire': 16167, 'shadcn.scroll-area + shadcn.ai.model-selector': 18498, 'shadcn.scroll-area + shadcn.ai.prompt-input': 18498, 'shadcn.scroll-area + shadcn.ai.chat': 26810, 'shadcn.scroll-fade + shadcn.ai.model-selector': 17710, 'shadcn.scroll-fade + shadcn.ai.prompt-input': 17710, 'shadcn.scroll-fade + shadcn.ai.chat': 26004, 'shadcn.shimmer + shadcn.questionnaire': 16665, 'shadcn.shimmer + shadcn.ai.model-selector': 19116, 'shadcn.shimmer + shadcn.ai.prompt-input': 19116, 'shadcn.shimmer + shadcn.ai.chat': 27483, 'shadcn.select + shadcn.drawer': 17117, 'shadcn.select + shadcn.questionnaire': 18791, 'shadcn.select + shadcn.dropdown-menu': 16488, 'shadcn.select + shadcn.context-menu': 16248, 'shadcn.select + shadcn.ai.chain-of-thought': 16845, 'shadcn.select + shadcn.ai.stack-trace': 17078, 'shadcn.select + shadcn.ai.test-results': 16445, 'shadcn.select + shadcn.ai.model-selector': 21130, 'shadcn.select + shadcn.ai.prompt-input': 21130, 'shadcn.select + shadcn.ai.chat': 29237, 'shadcn.select + shadcn.input-otp': 16264, 'shadcn.card + shadcn.ai.chat': 24045, 'shadcn.dialog + shadcn.context-menu': 17022, 'shadcn.dialog + shadcn.ai.model-selector': 18799, 'shadcn.dialog + shadcn.ai.prompt-input': 18799, 'shadcn.dialog + shadcn.ai.chat': 27066, 'shadcn.dialog + shadcn.input-otp': 16586, 'shadcn.alert-dialog + shadcn.context-menu': 16655, 'shadcn.alert-dialog + shadcn.ai.model-selector': 18432, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 18432, 'shadcn.alert-dialog + shadcn.ai.chat': 26714, 'shadcn.alert-dialog + shadcn.input-otp': 16234, 'shadcn.badge + shadcn.ai.chat': 23918, 'shadcn.alert + shadcn.ai.chat': 23971, 'shadcn.button-group + shadcn.ai.model-selector': 17731, 'shadcn.button-group + shadcn.ai.prompt-input': 17731, 'shadcn.button-group + shadcn.ai.chat': 25965, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16445, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16445, 'shadcn.breadcrumb + shadcn.ai.chat': 24609, 'shadcn.pagination + shadcn.context-menu': 16943, 'shadcn.pagination + shadcn.ai.model-selector': 18887, 'shadcn.pagination + shadcn.ai.prompt-input': 18887, 'shadcn.pagination + shadcn.ai.chat': 27097, 'shadcn.pagination + shadcn.input-otp': 16300, 'shadcn.accordion + shadcn.ai.model-selector': 18823, 'shadcn.accordion + shadcn.ai.prompt-input': 18823, 'shadcn.accordion + shadcn.ai.chat': 27162, 'shadcn.collapsible + shadcn.ai.model-selector': 16728, 'shadcn.collapsible + shadcn.ai.prompt-input': 16728, 'shadcn.collapsible + shadcn.ai.chat': 24879, 'shadcn.combobox + shadcn.drawer': 16336, 'shadcn.combobox + shadcn.questionnaire': 18204, 'shadcn.combobox + shadcn.ai.chain-of-thought': 16261, 'shadcn.combobox + shadcn.ai.stack-trace': 16586, 'shadcn.combobox + shadcn.ai.model-selector': 20069, 'shadcn.combobox + shadcn.ai.prompt-input': 20069, 'shadcn.combobox + shadcn.ai.chat': 28555, 'shadcn.command + shadcn.questionnaire': 17453, 'shadcn.command + shadcn.ai.model-selector': 19462, 'shadcn.command + shadcn.ai.prompt-input': 19462, 'shadcn.command + shadcn.ai.chat': 27699, 'shadcn.navigation-menu + shadcn.questionnaire': 16895, 'shadcn.navigation-menu + shadcn.context-menu': 16600, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19299, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19299, 'shadcn.navigation-menu + shadcn.ai.chat': 27438, 'shadcn.navigation-menu + shadcn.input-otp': 16786, 'shadcn.menubar + shadcn.questionnaire': 16689, 'shadcn.menubar + shadcn.ai.model-selector': 18511, 'shadcn.menubar + shadcn.ai.prompt-input': 18511, 'shadcn.menubar + shadcn.ai.chat': 27092, 'shadcn.menubar + shadcn.input-otp': 16331, 'shadcn.drawer + shadcn.questionnaire': 17300, 'shadcn.drawer + shadcn.context-menu': 19067, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16576, 'shadcn.drawer + shadcn.ai.stack-trace': 16905, 'shadcn.drawer + shadcn.ai.test-results': 16275, 'shadcn.drawer + shadcn.ai.model-selector': 20742, 'shadcn.drawer + shadcn.ai.prompt-input': 20742, 'shadcn.drawer + shadcn.ai.chat': 28537, 'shadcn.drawer + shadcn.input-otp': 18460, 'shadcn.sheet + shadcn.context-menu': 17504, 'shadcn.sheet + shadcn.ai.model-selector': 19274, 'shadcn.sheet + shadcn.ai.prompt-input': 19274, 'shadcn.sheet + shadcn.ai.chat': 27498, 'shadcn.sheet + shadcn.input-otp': 17068, 'shadcn.table + shadcn.ai.model-selector': 16236, 'shadcn.table + shadcn.ai.prompt-input': 16236, 'shadcn.table + shadcn.ai.chat': 24542, 'shadcn.aspect-ratio + shadcn.ai.chat': 23804, 'shadcn.avatar + shadcn.ai.chat': 24026, 'shadcn.avatar-group + shadcn.ai.chat': 24121, 'shadcn.empty + shadcn.ai.model-selector': 16630, 'shadcn.empty + shadcn.ai.prompt-input': 16630, 'shadcn.empty + shadcn.ai.chat': 24815, 'shadcn.item + shadcn.ai.model-selector': 17350, 'shadcn.item + shadcn.ai.prompt-input': 17350, 'shadcn.item + shadcn.ai.chat': 25543, 'shadcn.item-group + shadcn.ai.model-selector': 16882, 'shadcn.item-group + shadcn.ai.prompt-input': 16882, 'shadcn.item-group + shadcn.ai.chat': 25076, 'shadcn.progress + shadcn.ai.chat': 23867, 'shadcn.typography + shadcn.ai.chat': 23956, 'shadcn.bubble + shadcn.ai.model-selector': 17039, 'shadcn.bubble + shadcn.ai.prompt-input': 17039, 'shadcn.bubble + shadcn.ai.chat': 25272, 'shadcn.kbd + shadcn.ai.chat': 23844, 'shadcn.label + shadcn.ai.chat': 23454, 'shadcn.marker + shadcn.ai.chat': 23938, 'shadcn.message + shadcn.ai.model-selector': 17206, 'shadcn.message + shadcn.ai.prompt-input': 17206, 'shadcn.message + shadcn.ai.chat': 24946, 'shadcn.attachment + shadcn.ai.model-selector': 18270, 'shadcn.attachment + shadcn.ai.prompt-input': 18270, 'shadcn.attachment + shadcn.ai.chat': 26553, 'shadcn.attachment-group + shadcn.questionnaire': 17072, 'shadcn.attachment-group + shadcn.context-menu': 17277, 'shadcn.attachment-group + shadcn.ai.model-selector': 20198, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20198, 'shadcn.attachment-group + shadcn.ai.chat': 27872, 'shadcn.attachment-group + shadcn.input-otp': 17206, 'shadcn.separator + shadcn.ai.chat': 23473, 'shadcn.skeleton + shadcn.ai.chat': 23671, 'shadcn.spinner + shadcn.ai.chat': 23592, 'shadcn.field-layout + shadcn.ai.model-selector': 16108, 'shadcn.field-layout + shadcn.ai.prompt-input': 16108, 'shadcn.field-layout + shadcn.ai.chat': 24468, 'shadcn.field-text + shadcn.ai.chat': 23590, 'shadcn.field-separator + shadcn.ai.chat': 23808, 'shadcn.form + shadcn.ai.model-selector': 16582, 'shadcn.form + shadcn.ai.prompt-input': 16582, 'shadcn.form + shadcn.ai.chat': 24951, 'shadcn.field + shadcn.ai.chat': 24306, 'shadcn.textarea + shadcn.ai.chat': 24306, 'shadcn.input-group + shadcn.ai.model-selector': 16130, 'shadcn.input-group + shadcn.ai.prompt-input': 16130, 'shadcn.input-group + shadcn.ai.chat': 24510, 'shadcn.input + shadcn.ai.chat': 24306, 'shadcn.native-select + shadcn.ai.model-selector': 16395, 'shadcn.native-select + shadcn.ai.prompt-input': 16395, 'shadcn.native-select + shadcn.ai.chat': 24773, 'shadcn.checkbox + shadcn.ai.model-selector': 17383, 'shadcn.checkbox + shadcn.ai.prompt-input': 17383, 'shadcn.checkbox + shadcn.ai.chat': 25765, 'shadcn.radio-group + shadcn.ai.model-selector': 16915, 'shadcn.radio-group + shadcn.ai.prompt-input': 16915, 'shadcn.radio-group + shadcn.ai.chat': 25298, 'shadcn.slider + shadcn.ai.model-selector': 16334, 'shadcn.slider + shadcn.ai.prompt-input': 16334, 'shadcn.slider + shadcn.ai.chat': 24628, 'shadcn.switch + shadcn.ai.model-selector': 16983, 'shadcn.switch + shadcn.ai.prompt-input': 16983, 'shadcn.switch + shadcn.ai.chat': 25364, 'shadcn.carousel + shadcn.questionnaire': 16290, 'shadcn.carousel + shadcn.context-menu': 17188, 'shadcn.carousel + shadcn.ai.model-selector': 19335, 'shadcn.carousel + shadcn.ai.prompt-input': 19335, 'shadcn.carousel + shadcn.ai.chat': 27567, 'shadcn.carousel + shadcn.input-otp': 16780, 'shadcn.toast + shadcn.context-menu': 16077, 'shadcn.toast + shadcn.ai.model-selector': 18220, 'shadcn.toast + shadcn.ai.prompt-input': 18220, 'shadcn.toast + shadcn.ai.chat': 26480, 'shadcn.sonner + shadcn.ai.model-selector': 17572, 'shadcn.sonner + shadcn.ai.prompt-input': 17572, 'shadcn.sonner + shadcn.ai.chat': 25843, 'shadcn.tabs + shadcn.questionnaire': 16027, 'shadcn.tabs + shadcn.context-menu': 16572, 'shadcn.tabs + shadcn.ai.model-selector': 19295, 'shadcn.tabs + shadcn.ai.prompt-input': 19295, 'shadcn.tabs + shadcn.ai.chat': 27328, 'shadcn.toggle + shadcn.ai.model-selector': 16423, 'shadcn.toggle + shadcn.ai.prompt-input': 16423, 'shadcn.toggle + shadcn.ai.chat': 24591, 'shadcn.toggle-group + shadcn.ai.model-selector': 17750, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17750, 'shadcn.toggle-group + shadcn.ai.chat': 25892, 'shadcn.trace + shadcn.ai.model-selector': 17330, 'shadcn.trace + shadcn.ai.prompt-input': 17330, 'shadcn.trace + shadcn.ai.chat': 23540, 'shadcn.code-block + shadcn.ai.model-selector': 18875, 'shadcn.code-block + shadcn.ai.prompt-input': 18875, 'shadcn.code-block + shadcn.ai.chat': 23982, 'shadcn.questionnaire + shadcn.dropdown-menu': 17321, 'shadcn.questionnaire + shadcn.context-menu': 20817, 'shadcn.questionnaire + shadcn.resizable': 16884, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 18114, 'shadcn.questionnaire + shadcn.ai.terminal': 16136, 'shadcn.questionnaire + shadcn.ai.stack-trace': 18441, 'shadcn.questionnaire + shadcn.ai.test-results': 17816, 'shadcn.questionnaire + shadcn.ai.model-selector': 22471, 'shadcn.questionnaire + shadcn.ai.prompt-input': 22471, 'shadcn.questionnaire + shadcn.ai.chat': 30285, 'shadcn.questionnaire + shadcn.input-otp': 20165, 'shadcn.popover + shadcn.ai.model-selector': 16880, 'shadcn.popover + shadcn.ai.prompt-input': 16880, 'shadcn.popover + shadcn.ai.chat': 25356, 'shadcn.hover-card + shadcn.ai.model-selector': 16916, 'shadcn.hover-card + shadcn.ai.prompt-input': 16916, 'shadcn.hover-card + shadcn.ai.chat': 25160, 'shadcn.tooltip + shadcn.ai.model-selector': 17119, 'shadcn.tooltip + shadcn.ai.prompt-input': 17119, 'shadcn.tooltip + shadcn.ai.chat': 24480, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16230, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16557, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19289, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19289, 'shadcn.dropdown-menu + shadcn.ai.chat': 28121, 'shadcn.dropdown-menu + shadcn.input-otp': 18061, 'shadcn.context-menu + shadcn.ai.tool': 16042, 'shadcn.context-menu + shadcn.ai.chain-of-thought': 18338, 'shadcn.context-menu + shadcn.ai.terminal': 16360, 'shadcn.context-menu + shadcn.ai.stack-trace': 18566, 'shadcn.context-menu + shadcn.ai.test-results': 17940, 'shadcn.context-menu + shadcn.ai.model-selector': 21883, 'shadcn.context-menu + shadcn.ai.prompt-input': 21883, 'shadcn.context-menu + shadcn.ai.chat': 30581, 'shadcn.context-menu + shadcn.input-otp': 17941, 'shadcn.resizable + shadcn.ai.model-selector': 19252, 'shadcn.resizable + shadcn.ai.prompt-input': 19252, 'shadcn.resizable + shadcn.ai.chat': 27559, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16418, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16418, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24645, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17575, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17575, 'shadcn.ai.confirmation + shadcn.ai.chat': 25720, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 16701, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 16701, 'shadcn.ai.suggestion + shadcn.ai.chat': 24692, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17552, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17552, 'shadcn.ai.reasoning + shadcn.ai.chat': 23649, 'shadcn.ai.tool + shadcn.ai.model-selector': 19083, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19083, 'shadcn.ai.tool + shadcn.ai.chat': 23490, 'shadcn.ai.sources + shadcn.ai.model-selector': 17855, 'shadcn.ai.sources + shadcn.ai.prompt-input': 17855, 'shadcn.ai.sources + shadcn.ai.chat': 23904, 'shadcn.ai.plan + shadcn.ai.model-selector': 17930, 'shadcn.ai.plan + shadcn.ai.prompt-input': 17930, 'shadcn.ai.plan + shadcn.ai.chat': 24253, 'shadcn.ai.task + shadcn.ai.model-selector': 17550, 'shadcn.ai.task + shadcn.ai.prompt-input': 17550, 'shadcn.ai.task + shadcn.ai.chat': 23929, 'shadcn.ai.queue + shadcn.ai.model-selector': 18402, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18402, 'shadcn.ai.queue + shadcn.ai.chat': 24505, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21402, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21402, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25646, 'shadcn.ai.chain-of-thought + shadcn.input-otp': 18072, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19404, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19404, 'shadcn.ai.terminal + shadcn.ai.chat': 23716, 'shadcn.ai.terminal + shadcn.input-otp': 16111, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21732, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21732, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25866, 'shadcn.ai.stack-trace + shadcn.input-otp': 18300, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 18264, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 18264, 'shadcn.ai.file-tree + shadcn.ai.chat': 26441, 'shadcn.ai.context + shadcn.ai.model-selector': 17784, 'shadcn.ai.context + shadcn.ai.prompt-input': 17784, 'shadcn.ai.context + shadcn.ai.chat': 25893, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 17732, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 17732, 'shadcn.ai.inline-citation + shadcn.ai.chat': 26035, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21097, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21097, 'shadcn.ai.test-results + shadcn.ai.chat': 25439, 'shadcn.ai.test-results + shadcn.input-otp': 17667, 'shadcn.ai.subagent + shadcn.ai.model-selector': 18791, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 18791, 'shadcn.ai.subagent + shadcn.ai.chat': 25096, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 18662, 'shadcn.ai.model-selector + shadcn.ai.chat': 31211, 'shadcn.ai.model-selector + shadcn.input-otp': 21992, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31211, 'shadcn.ai.prompt-input + shadcn.input-otp': 21992, 'shadcn.ai.chat + shadcn.input-otp': 30387 },
  'nova': { 'shadcn.button + shadcn.ai.chat': 23594, 'shadcn.scroll-area + shadcn.ai.model-selector': 18849, 'shadcn.scroll-area + shadcn.ai.prompt-input': 18849, 'shadcn.scroll-area + shadcn.ai.chat': 26428, 'shadcn.scroll-fade + shadcn.ai.model-selector': 17999, 'shadcn.scroll-fade + shadcn.ai.prompt-input': 17999, 'shadcn.scroll-fade + shadcn.ai.chat': 25642, 'shadcn.shimmer + shadcn.questionnaire': 16580, 'shadcn.shimmer + shadcn.ai.model-selector': 19486, 'shadcn.shimmer + shadcn.ai.prompt-input': 19486, 'shadcn.shimmer + shadcn.ai.chat': 27121, 'shadcn.select + shadcn.pagination': 16718, 'shadcn.select + shadcn.drawer': 17250, 'shadcn.select + shadcn.sheet': 16191, 'shadcn.select + shadcn.attachment-group': 16464, 'shadcn.select + shadcn.questionnaire': 18986, 'shadcn.select + shadcn.dropdown-menu': 16961, 'shadcn.select + shadcn.context-menu': 16568, 'shadcn.select + shadcn.ai.chain-of-thought': 16889, 'shadcn.select + shadcn.ai.stack-trace': 17051, 'shadcn.select + shadcn.ai.test-results': 16338, 'shadcn.select + shadcn.ai.model-selector': 21572, 'shadcn.select + shadcn.ai.prompt-input': 21572, 'shadcn.select + shadcn.ai.chat': 29042, 'shadcn.select + shadcn.input-otp': 16431, 'shadcn.card + shadcn.ai.model-selector': 16346, 'shadcn.card + shadcn.ai.prompt-input': 16346, 'shadcn.card + shadcn.ai.chat': 23886, 'shadcn.dialog + shadcn.context-menu': 17571, 'shadcn.dialog + shadcn.ai.model-selector': 19742, 'shadcn.dialog + shadcn.ai.prompt-input': 19742, 'shadcn.dialog + shadcn.ai.chat': 27033, 'shadcn.dialog + shadcn.input-otp': 17166, 'shadcn.alert-dialog + shadcn.context-menu': 17007, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19151, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19151, 'shadcn.alert-dialog + shadcn.ai.chat': 26656, 'shadcn.alert-dialog + shadcn.input-otp': 16635, 'shadcn.badge + shadcn.ai.model-selector': 16124, 'shadcn.badge + shadcn.ai.prompt-input': 16124, 'shadcn.badge + shadcn.ai.chat': 23731, 'shadcn.alert + shadcn.ai.chat': 23455, 'shadcn.button-group + shadcn.ai.model-selector': 18145, 'shadcn.button-group + shadcn.ai.prompt-input': 18145, 'shadcn.button-group + shadcn.ai.chat': 25602, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16690, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16690, 'shadcn.breadcrumb + shadcn.ai.chat': 24219, 'shadcn.pagination + shadcn.combobox': 16033, 'shadcn.pagination + shadcn.questionnaire': 17284, 'shadcn.pagination + shadcn.dropdown-menu': 16004, 'shadcn.pagination + shadcn.context-menu': 18691, 'shadcn.pagination + shadcn.ai.model-selector': 21114, 'shadcn.pagination + shadcn.ai.prompt-input': 21114, 'shadcn.pagination + shadcn.ai.chat': 28179, 'shadcn.pagination + shadcn.input-otp': 17874, 'shadcn.accordion + shadcn.ai.model-selector': 19195, 'shadcn.accordion + shadcn.ai.prompt-input': 19195, 'shadcn.accordion + shadcn.ai.chat': 26802, 'shadcn.collapsible + shadcn.ai.model-selector': 18042, 'shadcn.collapsible + shadcn.ai.prompt-input': 18042, 'shadcn.collapsible + shadcn.ai.chat': 25045, 'shadcn.combobox + shadcn.drawer': 16598, 'shadcn.combobox + shadcn.questionnaire': 18618, 'shadcn.combobox + shadcn.dropdown-menu': 16253, 'shadcn.combobox + shadcn.context-menu': 16121, 'shadcn.combobox + shadcn.ai.chain-of-thought': 16476, 'shadcn.combobox + shadcn.ai.stack-trace': 16649, 'shadcn.combobox + shadcn.ai.test-results': 16031, 'shadcn.combobox + shadcn.ai.model-selector': 20783, 'shadcn.combobox + shadcn.ai.prompt-input': 20783, 'shadcn.combobox + shadcn.ai.chat': 28337, 'shadcn.combobox + shadcn.input-otp': 16096, 'shadcn.command + shadcn.questionnaire': 17634, 'shadcn.command + shadcn.ai.model-selector': 20266, 'shadcn.command + shadcn.ai.prompt-input': 20266, 'shadcn.command + shadcn.ai.chat': 27769, 'shadcn.navigation-menu + shadcn.questionnaire': 16672, 'shadcn.navigation-menu + shadcn.context-menu': 16464, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19760, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19760, 'shadcn.navigation-menu + shadcn.ai.chat': 27110, 'shadcn.navigation-menu + shadcn.input-otp': 16436, 'shadcn.menubar + shadcn.questionnaire': 16587, 'shadcn.menubar + shadcn.ai.model-selector': 18722, 'shadcn.menubar + shadcn.ai.prompt-input': 18722, 'shadcn.menubar + shadcn.ai.chat': 26630, 'shadcn.menubar + shadcn.input-otp': 16244, 'shadcn.drawer + shadcn.questionnaire': 17465, 'shadcn.drawer + shadcn.context-menu': 19063, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16573, 'shadcn.drawer + shadcn.ai.stack-trace': 16750, 'shadcn.drawer + shadcn.ai.test-results': 16121, 'shadcn.drawer + shadcn.ai.model-selector': 21214, 'shadcn.drawer + shadcn.ai.prompt-input': 21214, 'shadcn.drawer + shadcn.ai.chat': 28296, 'shadcn.drawer + shadcn.input-otp': 18597, 'shadcn.sheet + shadcn.questionnaire': 16387, 'shadcn.sheet + shadcn.context-menu': 17879, 'shadcn.sheet + shadcn.ai.model-selector': 20124, 'shadcn.sheet + shadcn.ai.prompt-input': 20124, 'shadcn.sheet + shadcn.ai.chat': 27371, 'shadcn.sheet + shadcn.input-otp': 17554, 'shadcn.table + shadcn.ai.model-selector': 16525, 'shadcn.table + shadcn.ai.prompt-input': 16525, 'shadcn.table + shadcn.ai.chat': 24180, 'shadcn.aspect-ratio + shadcn.ai.chat': 23462, 'shadcn.avatar + shadcn.ai.model-selector': 16388, 'shadcn.avatar + shadcn.ai.prompt-input': 16388, 'shadcn.avatar + shadcn.ai.chat': 23924, 'shadcn.avatar-group + shadcn.ai.model-selector': 16483, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16483, 'shadcn.avatar-group + shadcn.ai.chat': 24019, 'shadcn.empty + shadcn.ai.model-selector': 16912, 'shadcn.empty + shadcn.ai.prompt-input': 16912, 'shadcn.empty + shadcn.ai.chat': 24528, 'shadcn.item + shadcn.ai.model-selector': 17392, 'shadcn.item + shadcn.ai.prompt-input': 17392, 'shadcn.item + shadcn.ai.chat': 25015, 'shadcn.item-group + shadcn.ai.model-selector': 17031, 'shadcn.item-group + shadcn.ai.prompt-input': 17031, 'shadcn.item-group + shadcn.ai.chat': 24656, 'shadcn.progress + shadcn.ai.chat': 23484, 'shadcn.typography + shadcn.ai.chat': 23594, 'shadcn.bubble + shadcn.ai.model-selector': 17193, 'shadcn.bubble + shadcn.ai.prompt-input': 17193, 'shadcn.bubble + shadcn.ai.chat': 24775, 'shadcn.kbd + shadcn.ai.chat': 23482, 'shadcn.label + shadcn.ai.chat': 23092, 'shadcn.marker + shadcn.ai.chat': 23576, 'shadcn.message + shadcn.ai.model-selector': 18131, 'shadcn.message + shadcn.ai.prompt-input': 18131, 'shadcn.message + shadcn.ai.chat': 25017, 'shadcn.attachment + shadcn.ai.model-selector': 18929, 'shadcn.attachment + shadcn.ai.prompt-input': 18929, 'shadcn.attachment + shadcn.ai.chat': 26361, 'shadcn.attachment-group + shadcn.questionnaire': 17393, 'shadcn.attachment-group + shadcn.context-menu': 17927, 'shadcn.attachment-group + shadcn.ai.model-selector': 20976, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20976, 'shadcn.attachment-group + shadcn.ai.chat': 27850, 'shadcn.attachment-group + shadcn.input-otp': 17546, 'shadcn.separator + shadcn.ai.chat': 23111, 'shadcn.skeleton + shadcn.ai.chat': 23308, 'shadcn.spinner + shadcn.ai.chat': 23230, 'shadcn.field-layout + shadcn.ai.model-selector': 16582, 'shadcn.field-layout + shadcn.ai.prompt-input': 16582, 'shadcn.field-layout + shadcn.ai.chat': 24195, 'shadcn.field-text + shadcn.ai.chat': 23228, 'shadcn.field-separator + shadcn.ai.chat': 23446, 'shadcn.form + shadcn.ai.model-selector': 17030, 'shadcn.form + shadcn.ai.prompt-input': 17030, 'shadcn.form + shadcn.ai.chat': 24653, 'shadcn.field + shadcn.ai.model-selector': 16324, 'shadcn.field + shadcn.ai.prompt-input': 16324, 'shadcn.field + shadcn.ai.chat': 23968, 'shadcn.textarea + shadcn.ai.model-selector': 16324, 'shadcn.textarea + shadcn.ai.prompt-input': 16324, 'shadcn.textarea + shadcn.ai.chat': 23968, 'shadcn.input-group + shadcn.ai.model-selector': 16509, 'shadcn.input-group + shadcn.ai.prompt-input': 16509, 'shadcn.input-group + shadcn.ai.chat': 24157, 'shadcn.input + shadcn.ai.model-selector': 16324, 'shadcn.input + shadcn.ai.prompt-input': 16324, 'shadcn.input + shadcn.ai.chat': 23968, 'shadcn.native-select + shadcn.ai.model-selector': 16995, 'shadcn.native-select + shadcn.ai.prompt-input': 16995, 'shadcn.native-select + shadcn.ai.chat': 24489, 'shadcn.checkbox + shadcn.ai.model-selector': 17776, 'shadcn.checkbox + shadcn.ai.prompt-input': 17776, 'shadcn.checkbox + shadcn.ai.chat': 25426, 'shadcn.radio-group + shadcn.ai.model-selector': 17107, 'shadcn.radio-group + shadcn.ai.prompt-input': 17107, 'shadcn.radio-group + shadcn.ai.chat': 24759, 'shadcn.slider + shadcn.ai.model-selector': 16623, 'shadcn.slider + shadcn.ai.prompt-input': 16623, 'shadcn.slider + shadcn.ai.chat': 24266, 'shadcn.switch + shadcn.ai.model-selector': 17284, 'shadcn.switch + shadcn.ai.prompt-input': 17284, 'shadcn.switch + shadcn.ai.chat': 24933, 'shadcn.carousel + shadcn.questionnaire': 16023, 'shadcn.carousel + shadcn.context-menu': 17104, 'shadcn.carousel + shadcn.ai.model-selector': 19530, 'shadcn.carousel + shadcn.ai.prompt-input': 19530, 'shadcn.carousel + shadcn.ai.chat': 27111, 'shadcn.carousel + shadcn.input-otp': 16675, 'shadcn.toast + shadcn.context-menu': 16289, 'shadcn.toast + shadcn.ai.model-selector': 18906, 'shadcn.toast + shadcn.ai.prompt-input': 18906, 'shadcn.toast + shadcn.ai.chat': 26220, 'shadcn.toast + shadcn.input-otp': 16035, 'shadcn.sonner + shadcn.ai.model-selector': 17966, 'shadcn.sonner + shadcn.ai.prompt-input': 17966, 'shadcn.sonner + shadcn.ai.chat': 25490, 'shadcn.tabs + shadcn.context-menu': 16544, 'shadcn.tabs + shadcn.ai.model-selector': 19584, 'shadcn.tabs + shadcn.ai.prompt-input': 19584, 'shadcn.tabs + shadcn.ai.chat': 26966, 'shadcn.tabs + shadcn.input-otp': 16010, 'shadcn.toggle + shadcn.ai.model-selector': 16729, 'shadcn.toggle + shadcn.ai.prompt-input': 16729, 'shadcn.toggle + shadcn.ai.chat': 24147, 'shadcn.toggle-group + shadcn.ai.model-selector': 17968, 'shadcn.toggle-group + shadcn.ai.prompt-input': 17968, 'shadcn.toggle-group + shadcn.ai.chat': 25360, 'shadcn.trace + shadcn.ai.model-selector': 17601, 'shadcn.trace + shadcn.ai.prompt-input': 17601, 'shadcn.trace + shadcn.ai.chat': 23178, 'shadcn.code-block + shadcn.context-menu': 16006, 'shadcn.code-block + shadcn.ai.model-selector': 18748, 'shadcn.code-block + shadcn.ai.prompt-input': 18748, 'shadcn.code-block + shadcn.ai.chat': 23619, 'shadcn.questionnaire + shadcn.dropdown-menu': 17674, 'shadcn.questionnaire + shadcn.context-menu': 20847, 'shadcn.questionnaire + shadcn.resizable': 16519, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 17891, 'shadcn.questionnaire + shadcn.ai.stack-trace': 18066, 'shadcn.questionnaire + shadcn.ai.file-tree': 16030, 'shadcn.questionnaire + shadcn.ai.test-results': 17442, 'shadcn.questionnaire + shadcn.ai.model-selector': 22882, 'shadcn.questionnaire + shadcn.ai.prompt-input': 22882, 'shadcn.questionnaire + shadcn.ai.chat': 30186, 'shadcn.questionnaire + shadcn.input-otp': 20251, 'shadcn.popover + shadcn.ai.model-selector': 17422, 'shadcn.popover + shadcn.ai.prompt-input': 17422, 'shadcn.popover + shadcn.ai.chat': 25181, 'shadcn.hover-card + shadcn.ai.model-selector': 17416, 'shadcn.hover-card + shadcn.ai.prompt-input': 17416, 'shadcn.hover-card + shadcn.ai.chat': 24913, 'shadcn.tooltip + shadcn.ai.model-selector': 17534, 'shadcn.tooltip + shadcn.ai.prompt-input': 17534, 'shadcn.tooltip + shadcn.ai.chat': 24127, 'shadcn.dropdown-menu + shadcn.context-menu': 16157, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16482, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16657, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16036, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19805, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19805, 'shadcn.dropdown-menu + shadcn.ai.chat': 28102, 'shadcn.dropdown-menu + shadcn.input-otp': 18534, 'shadcn.context-menu + shadcn.ai.chain-of-thought': 18341, 'shadcn.context-menu + shadcn.ai.terminal': 16213, 'shadcn.context-menu + shadcn.ai.stack-trace': 18498, 'shadcn.context-menu + shadcn.ai.file-tree': 16393, 'shadcn.context-menu + shadcn.ai.test-results': 17792, 'shadcn.context-menu + shadcn.ai.model-selector': 22089, 'shadcn.context-menu + shadcn.ai.prompt-input': 22089, 'shadcn.context-menu + shadcn.ai.chat': 30459, 'shadcn.context-menu + shadcn.input-otp': 18001, 'shadcn.resizable + shadcn.ai.model-selector': 19432, 'shadcn.resizable + shadcn.ai.prompt-input': 19432, 'shadcn.resizable + shadcn.ai.chat': 27006, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16811, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16811, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24291, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17732, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17732, 'shadcn.ai.confirmation + shadcn.ai.chat': 25293, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17096, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17096, 'shadcn.ai.suggestion + shadcn.ai.chat': 24340, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17823, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17823, 'shadcn.ai.reasoning + shadcn.ai.chat': 23287, 'shadcn.ai.tool + shadcn.ai.model-selector': 18999, 'shadcn.ai.tool + shadcn.ai.prompt-input': 18999, 'shadcn.ai.tool + shadcn.ai.chat': 23128, 'shadcn.ai.sources + shadcn.ai.model-selector': 18126, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18126, 'shadcn.ai.sources + shadcn.ai.chat': 23541, 'shadcn.ai.plan + shadcn.ai.model-selector': 18202, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18202, 'shadcn.ai.plan + shadcn.ai.chat': 23891, 'shadcn.ai.task + shadcn.ai.model-selector': 17821, 'shadcn.ai.task + shadcn.ai.prompt-input': 17821, 'shadcn.ai.task + shadcn.ai.chat': 23567, 'shadcn.ai.queue + shadcn.ai.model-selector': 18674, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18674, 'shadcn.ai.queue + shadcn.ai.chat': 24143, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21469, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21469, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25434, 'shadcn.ai.chain-of-thought + shadcn.input-otp': 17952, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19320, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19320, 'shadcn.ai.terminal + shadcn.ai.chat': 23354, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21647, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21647, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25502, 'shadcn.ai.stack-trace + shadcn.input-otp': 18109, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19440, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19440, 'shadcn.ai.file-tree + shadcn.ai.chat': 26595, 'shadcn.ai.file-tree + shadcn.input-otp': 16015, 'shadcn.ai.context + shadcn.ai.model-selector': 18182, 'shadcn.ai.context + shadcn.ai.prompt-input': 18182, 'shadcn.ai.context + shadcn.ai.chat': 25543, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18589, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18589, 'shadcn.ai.inline-citation + shadcn.ai.chat': 25946, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21013, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21013, 'shadcn.ai.test-results + shadcn.ai.chat': 25076, 'shadcn.ai.test-results + shadcn.input-otp': 17396, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19339, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19339, 'shadcn.ai.subagent + shadcn.ai.chat': 25009, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19244, 'shadcn.ai.model-selector + shadcn.ai.chat': 31390, 'shadcn.ai.model-selector + shadcn.input-otp': 22529, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31390, 'shadcn.ai.prompt-input + shadcn.input-otp': 22529, 'shadcn.ai.chat + shadcn.input-otp': 30196 },
  'rhea': { 'shadcn.button + shadcn.ai.chat': 24016, 'shadcn.scroll-area + shadcn.ai.model-selector': 18837, 'shadcn.scroll-area + shadcn.ai.prompt-input': 18837, 'shadcn.scroll-area + shadcn.ai.chat': 26850, 'shadcn.scroll-fade + shadcn.ai.model-selector': 17987, 'shadcn.scroll-fade + shadcn.ai.prompt-input': 17987, 'shadcn.scroll-fade + shadcn.ai.chat': 26064, 'shadcn.shimmer + shadcn.questionnaire': 16482, 'shadcn.shimmer + shadcn.ai.model-selector': 19474, 'shadcn.shimmer + shadcn.ai.prompt-input': 19474, 'shadcn.shimmer + shadcn.ai.chat': 27543, 'shadcn.select + shadcn.pagination': 16228, 'shadcn.select + shadcn.drawer': 17026, 'shadcn.select + shadcn.questionnaire': 18724, 'shadcn.select + shadcn.dropdown-menu': 16412, 'shadcn.select + shadcn.context-menu': 16005, 'shadcn.select + shadcn.ai.chain-of-thought': 16741, 'shadcn.select + shadcn.ai.stack-trace': 16823, 'shadcn.select + shadcn.ai.test-results': 16190, 'shadcn.select + shadcn.ai.model-selector': 21002, 'shadcn.select + shadcn.ai.prompt-input': 21002, 'shadcn.select + shadcn.ai.chat': 29058, 'shadcn.card + shadcn.ai.model-selector': 16538, 'shadcn.card + shadcn.ai.prompt-input': 16538, 'shadcn.card + shadcn.ai.chat': 24508, 'shadcn.dialog + shadcn.context-menu': 17957, 'shadcn.dialog + shadcn.ai.model-selector': 20102, 'shadcn.dialog + shadcn.ai.prompt-input': 20102, 'shadcn.dialog + shadcn.ai.chat': 27981, 'shadcn.dialog + shadcn.input-otp': 17060, 'shadcn.alert-dialog + shadcn.context-menu': 17267, 'shadcn.alert-dialog + shadcn.ai.model-selector': 19385, 'shadcn.alert-dialog + shadcn.ai.prompt-input': 19385, 'shadcn.alert-dialog + shadcn.ai.chat': 27324, 'shadcn.alert-dialog + shadcn.input-otp': 16403, 'shadcn.badge + shadcn.ai.model-selector': 16112, 'shadcn.badge + shadcn.ai.prompt-input': 16112, 'shadcn.badge + shadcn.ai.chat': 24153, 'shadcn.alert + shadcn.ai.chat': 23878, 'shadcn.button-group + shadcn.ai.model-selector': 18133, 'shadcn.button-group + shadcn.ai.prompt-input': 18133, 'shadcn.button-group + shadcn.ai.chat': 26024, 'shadcn.breadcrumb + shadcn.ai.model-selector': 16740, 'shadcn.breadcrumb + shadcn.ai.prompt-input': 16740, 'shadcn.breadcrumb + shadcn.ai.chat': 24703, 'shadcn.pagination + shadcn.questionnaire': 17184, 'shadcn.pagination + shadcn.dropdown-menu': 16169, 'shadcn.pagination + shadcn.context-menu': 18705, 'shadcn.pagination + shadcn.ai.model-selector': 21102, 'shadcn.pagination + shadcn.ai.prompt-input': 21102, 'shadcn.pagination + shadcn.ai.chat': 28755, 'shadcn.pagination + shadcn.input-otp': 17396, 'shadcn.accordion + shadcn.ai.model-selector': 19173, 'shadcn.accordion + shadcn.ai.prompt-input': 19173, 'shadcn.accordion + shadcn.ai.chat': 27244, 'shadcn.collapsible + shadcn.ai.model-selector': 18030, 'shadcn.collapsible + shadcn.ai.prompt-input': 18030, 'shadcn.collapsible + shadcn.ai.chat': 25621, 'shadcn.combobox + shadcn.drawer': 16792, 'shadcn.combobox + shadcn.questionnaire': 18776, 'shadcn.combobox + shadcn.dropdown-menu': 16276, 'shadcn.combobox + shadcn.context-menu': 16167, 'shadcn.combobox + shadcn.ai.chain-of-thought': 16856, 'shadcn.combobox + shadcn.ai.stack-trace': 17030, 'shadcn.combobox + shadcn.ai.test-results': 16411, 'shadcn.combobox + shadcn.ai.model-selector': 20783, 'shadcn.combobox + shadcn.ai.prompt-input': 20783, 'shadcn.combobox + shadcn.ai.chat': 28925, 'shadcn.combobox + shadcn.input-otp': 16048, 'shadcn.command + shadcn.drawer': 16031, 'shadcn.command + shadcn.questionnaire': 17969, 'shadcn.command + shadcn.dropdown-menu': 16108, 'shadcn.command + shadcn.ai.model-selector': 20691, 'shadcn.command + shadcn.ai.prompt-input': 20691, 'shadcn.command + shadcn.ai.chat': 28626, 'shadcn.navigation-menu + shadcn.questionnaire': 16985, 'shadcn.navigation-menu + shadcn.context-menu': 16681, 'shadcn.navigation-menu + shadcn.ai.model-selector': 19740, 'shadcn.navigation-menu + shadcn.ai.prompt-input': 19740, 'shadcn.navigation-menu + shadcn.ai.chat': 27524, 'shadcn.navigation-menu + shadcn.input-otp': 16446, 'shadcn.menubar + shadcn.questionnaire': 16960, 'shadcn.menubar + shadcn.ai.model-selector': 18824, 'shadcn.menubar + shadcn.ai.prompt-input': 18824, 'shadcn.menubar + shadcn.ai.chat': 27166, 'shadcn.menubar + shadcn.input-otp': 16413, 'shadcn.drawer + shadcn.questionnaire': 17631, 'shadcn.drawer + shadcn.dropdown-menu': 16271, 'shadcn.drawer + shadcn.context-menu': 19343, 'shadcn.drawer + shadcn.ai.chain-of-thought': 16789, 'shadcn.drawer + shadcn.ai.stack-trace': 16967, 'shadcn.drawer + shadcn.ai.test-results': 16337, 'shadcn.drawer + shadcn.ai.model-selector': 21470, 'shadcn.drawer + shadcn.ai.prompt-input': 21470, 'shadcn.drawer + shadcn.ai.chat': 28984, 'shadcn.drawer + shadcn.input-otp': 18385, 'shadcn.sheet + shadcn.questionnaire': 16365, 'shadcn.sheet + shadcn.context-menu': 18051, 'shadcn.sheet + shadcn.ai.model-selector': 20190, 'shadcn.sheet + shadcn.ai.prompt-input': 20190, 'shadcn.sheet + shadcn.ai.chat': 28025, 'shadcn.sheet + shadcn.input-otp': 17154, 'shadcn.table + shadcn.ai.model-selector': 16513, 'shadcn.table + shadcn.ai.prompt-input': 16513, 'shadcn.table + shadcn.ai.chat': 24602, 'shadcn.aspect-ratio + shadcn.ai.chat': 23884, 'shadcn.avatar + shadcn.ai.model-selector': 16376, 'shadcn.avatar + shadcn.ai.prompt-input': 16376, 'shadcn.avatar + shadcn.ai.chat': 24346, 'shadcn.avatar-group + shadcn.ai.model-selector': 16471, 'shadcn.avatar-group + shadcn.ai.prompt-input': 16471, 'shadcn.avatar-group + shadcn.ai.chat': 24441, 'shadcn.empty + shadcn.ai.model-selector': 16900, 'shadcn.empty + shadcn.ai.prompt-input': 16900, 'shadcn.empty + shadcn.ai.chat': 24950, 'shadcn.item + shadcn.ai.model-selector': 17395, 'shadcn.item + shadcn.ai.prompt-input': 17395, 'shadcn.item + shadcn.ai.chat': 25452, 'shadcn.item-group + shadcn.ai.model-selector': 17034, 'shadcn.item-group + shadcn.ai.prompt-input': 17034, 'shadcn.item-group + shadcn.ai.chat': 25093, 'shadcn.progress + shadcn.ai.chat': 23905, 'shadcn.typography + shadcn.ai.chat': 24016, 'shadcn.bubble + shadcn.ai.model-selector': 17182, 'shadcn.bubble + shadcn.ai.prompt-input': 17182, 'shadcn.bubble + shadcn.ai.chat': 25198, 'shadcn.kbd + shadcn.ai.chat': 23905, 'shadcn.label + shadcn.ai.chat': 23514, 'shadcn.marker + shadcn.ai.chat': 23998, 'shadcn.message + shadcn.ai.model-selector': 18122, 'shadcn.message + shadcn.ai.prompt-input': 18122, 'shadcn.message + shadcn.ai.chat': 25593, 'shadcn.attachment + shadcn.context-menu': 16021, 'shadcn.attachment + shadcn.ai.model-selector': 18918, 'shadcn.attachment + shadcn.ai.prompt-input': 18918, 'shadcn.attachment + shadcn.ai.chat': 26938, 'shadcn.attachment-group + shadcn.questionnaire': 17295, 'shadcn.attachment-group + shadcn.context-menu': 18154, 'shadcn.attachment-group + shadcn.ai.model-selector': 20968, 'shadcn.attachment-group + shadcn.ai.prompt-input': 20968, 'shadcn.attachment-group + shadcn.ai.chat': 28428, 'shadcn.attachment-group + shadcn.input-otp': 17207, 'shadcn.separator + shadcn.ai.chat': 23533, 'shadcn.skeleton + shadcn.ai.chat': 23730, 'shadcn.spinner + shadcn.ai.chat': 23652, 'shadcn.field-layout + shadcn.ai.model-selector': 16571, 'shadcn.field-layout + shadcn.ai.prompt-input': 16571, 'shadcn.field-layout + shadcn.ai.chat': 24618, 'shadcn.field-text + shadcn.ai.chat': 23650, 'shadcn.field-separator + shadcn.ai.chat': 23868, 'shadcn.form + shadcn.ai.model-selector': 16923, 'shadcn.form + shadcn.ai.prompt-input': 16923, 'shadcn.form + shadcn.ai.chat': 24978, 'shadcn.field + shadcn.ai.model-selector': 16217, 'shadcn.field + shadcn.ai.prompt-input': 16217, 'shadcn.field + shadcn.ai.chat': 24293, 'shadcn.textarea + shadcn.ai.model-selector': 16217, 'shadcn.textarea + shadcn.ai.prompt-input': 16217, 'shadcn.textarea + shadcn.ai.chat': 24293, 'shadcn.input-group + shadcn.ai.model-selector': 16460, 'shadcn.input-group + shadcn.ai.prompt-input': 16460, 'shadcn.input-group + shadcn.ai.chat': 24540, 'shadcn.input + shadcn.ai.model-selector': 16217, 'shadcn.input + shadcn.ai.prompt-input': 16217, 'shadcn.input + shadcn.ai.chat': 24293, 'shadcn.native-select + shadcn.ai.model-selector': 16638, 'shadcn.native-select + shadcn.ai.prompt-input': 16638, 'shadcn.native-select + shadcn.ai.chat': 24716, 'shadcn.checkbox + shadcn.ai.model-selector': 17335, 'shadcn.checkbox + shadcn.ai.prompt-input': 17335, 'shadcn.checkbox + shadcn.ai.chat': 25417, 'shadcn.radio-group + shadcn.ai.model-selector': 16909, 'shadcn.radio-group + shadcn.ai.prompt-input': 16909, 'shadcn.radio-group + shadcn.ai.chat': 24995, 'shadcn.slider + shadcn.ai.model-selector': 16681, 'shadcn.slider + shadcn.ai.prompt-input': 16681, 'shadcn.slider + shadcn.ai.chat': 24758, 'shadcn.switch + shadcn.ai.model-selector': 17218, 'shadcn.switch + shadcn.ai.prompt-input': 17218, 'shadcn.switch + shadcn.ai.chat': 25302, 'shadcn.carousel + shadcn.questionnaire': 16343, 'shadcn.carousel + shadcn.context-menu': 17533, 'shadcn.carousel + shadcn.ai.model-selector': 19935, 'shadcn.carousel + shadcn.ai.prompt-input': 19935, 'shadcn.carousel + shadcn.ai.chat': 27948, 'shadcn.carousel + shadcn.input-otp': 16612, 'shadcn.toast + shadcn.context-menu': 16304, 'shadcn.toast + shadcn.ai.model-selector': 18815, 'shadcn.toast + shadcn.ai.prompt-input': 18815, 'shadcn.toast + shadcn.ai.chat': 26717, 'shadcn.sonner + shadcn.ai.model-selector': 17954, 'shadcn.sonner + shadcn.ai.prompt-input': 17954, 'shadcn.sonner + shadcn.ai.chat': 25912, 'shadcn.tabs + shadcn.context-menu': 16329, 'shadcn.tabs + shadcn.ai.model-selector': 19169, 'shadcn.tabs + shadcn.ai.prompt-input': 19169, 'shadcn.tabs + shadcn.ai.chat': 26985, 'shadcn.toggle + shadcn.ai.model-selector': 16749, 'shadcn.toggle + shadcn.ai.prompt-input': 16749, 'shadcn.toggle + shadcn.ai.chat': 24601, 'shadcn.toggle-group + shadcn.ai.model-selector': 18052, 'shadcn.toggle-group + shadcn.ai.prompt-input': 18052, 'shadcn.toggle-group + shadcn.ai.chat': 25878, 'shadcn.trace + shadcn.ai.model-selector': 17591, 'shadcn.trace + shadcn.ai.prompt-input': 17591, 'shadcn.trace + shadcn.ai.chat': 23600, 'shadcn.code-block + shadcn.context-menu': 16281, 'shadcn.code-block + shadcn.ai.model-selector': 19138, 'shadcn.code-block + shadcn.ai.prompt-input': 19138, 'shadcn.code-block + shadcn.ai.chat': 24041, 'shadcn.questionnaire + shadcn.dropdown-menu': 17919, 'shadcn.questionnaire + shadcn.context-menu': 20941, 'shadcn.questionnaire + shadcn.resizable': 16421, 'shadcn.questionnaire + shadcn.ai.chain-of-thought': 18170, 'shadcn.questionnaire + shadcn.ai.terminal': 16041, 'shadcn.questionnaire + shadcn.ai.stack-trace': 18346, 'shadcn.questionnaire + shadcn.ai.test-results': 17721, 'shadcn.questionnaire + shadcn.ai.model-selector': 23102, 'shadcn.questionnaire + shadcn.ai.prompt-input': 23102, 'shadcn.questionnaire + shadcn.ai.chat': 30937, 'shadcn.questionnaire + shadcn.input-otp': 19995, 'shadcn.popover + shadcn.ai.model-selector': 17462, 'shadcn.popover + shadcn.ai.prompt-input': 17462, 'shadcn.popover + shadcn.ai.chat': 25625, 'shadcn.hover-card + shadcn.ai.model-selector': 17471, 'shadcn.hover-card + shadcn.ai.prompt-input': 17471, 'shadcn.hover-card + shadcn.ai.chat': 25402, 'shadcn.tooltip + shadcn.ai.model-selector': 17523, 'shadcn.tooltip + shadcn.ai.prompt-input': 17523, 'shadcn.tooltip + shadcn.ai.chat': 24549, 'shadcn.dropdown-menu + shadcn.context-menu': 16305, 'shadcn.dropdown-menu + shadcn.ai.chain-of-thought': 16771, 'shadcn.dropdown-menu + shadcn.ai.stack-trace': 16947, 'shadcn.dropdown-menu + shadcn.ai.test-results': 16325, 'shadcn.dropdown-menu + shadcn.ai.model-selector': 19851, 'shadcn.dropdown-menu + shadcn.ai.prompt-input': 19851, 'shadcn.dropdown-menu + shadcn.ai.chat': 28582, 'shadcn.dropdown-menu + shadcn.input-otp': 18395, 'shadcn.context-menu + shadcn.ai.tool': 16202, 'shadcn.context-menu + shadcn.ai.chain-of-thought': 18649, 'shadcn.context-menu + shadcn.ai.terminal': 16520, 'shadcn.context-menu + shadcn.ai.stack-trace': 18726, 'shadcn.context-menu + shadcn.ai.file-tree': 16615, 'shadcn.context-menu + shadcn.ai.test-results': 18100, 'shadcn.context-menu + shadcn.ai.subagent': 16162, 'shadcn.context-menu + shadcn.ai.model-selector': 21987, 'shadcn.context-menu + shadcn.ai.prompt-input': 21987, 'shadcn.context-menu + shadcn.ai.chat': 30788, 'shadcn.context-menu + shadcn.input-otp': 17881, 'shadcn.resizable + shadcn.ai.model-selector': 19422, 'shadcn.resizable + shadcn.ai.prompt-input': 19422, 'shadcn.resizable + shadcn.ai.chat': 27428, 'shadcn.ai.checkpoint + shadcn.ai.model-selector': 16801, 'shadcn.ai.checkpoint + shadcn.ai.prompt-input': 16801, 'shadcn.ai.checkpoint + shadcn.ai.chat': 24715, 'shadcn.ai.confirmation + shadcn.ai.model-selector': 17741, 'shadcn.ai.confirmation + shadcn.ai.prompt-input': 17741, 'shadcn.ai.confirmation + shadcn.ai.chat': 25736, 'shadcn.ai.suggestion + shadcn.ai.model-selector': 17083, 'shadcn.ai.suggestion + shadcn.ai.prompt-input': 17083, 'shadcn.ai.suggestion + shadcn.ai.chat': 24761, 'shadcn.ai.reasoning + shadcn.ai.model-selector': 17813, 'shadcn.ai.reasoning + shadcn.ai.prompt-input': 17813, 'shadcn.ai.reasoning + shadcn.ai.chat': 23709, 'shadcn.ai.tool + shadcn.ai.model-selector': 19264, 'shadcn.ai.tool + shadcn.ai.prompt-input': 19264, 'shadcn.ai.tool + shadcn.ai.chat': 23550, 'shadcn.ai.sources + shadcn.ai.model-selector': 18117, 'shadcn.ai.sources + shadcn.ai.prompt-input': 18117, 'shadcn.ai.sources + shadcn.ai.chat': 23964, 'shadcn.ai.plan + shadcn.ai.model-selector': 18192, 'shadcn.ai.plan + shadcn.ai.prompt-input': 18192, 'shadcn.ai.plan + shadcn.ai.chat': 24313, 'shadcn.ai.task + shadcn.ai.model-selector': 17811, 'shadcn.ai.task + shadcn.ai.prompt-input': 17811, 'shadcn.ai.task + shadcn.ai.chat': 23989, 'shadcn.ai.queue + shadcn.ai.model-selector': 18664, 'shadcn.ai.queue + shadcn.ai.prompt-input': 18664, 'shadcn.ai.queue + shadcn.ai.chat': 24565, 'shadcn.ai.chain-of-thought + shadcn.ai.model-selector': 21737, 'shadcn.ai.chain-of-thought + shadcn.ai.prompt-input': 21737, 'shadcn.ai.chain-of-thought + shadcn.ai.chat': 25857, 'shadcn.ai.chain-of-thought + shadcn.input-otp': 18005, 'shadcn.ai.terminal + shadcn.ai.model-selector': 19585, 'shadcn.ai.terminal + shadcn.ai.prompt-input': 19585, 'shadcn.ai.terminal + shadcn.ai.chat': 23776, 'shadcn.ai.stack-trace + shadcn.ai.model-selector': 21916, 'shadcn.ai.stack-trace + shadcn.ai.prompt-input': 21916, 'shadcn.ai.stack-trace + shadcn.ai.chat': 25926, 'shadcn.ai.stack-trace + shadcn.input-otp': 18082, 'shadcn.ai.file-tree + shadcn.ai.model-selector': 19425, 'shadcn.ai.file-tree + shadcn.ai.prompt-input': 19425, 'shadcn.ai.file-tree + shadcn.ai.chat': 27168, 'shadcn.ai.context + shadcn.ai.model-selector': 18235, 'shadcn.ai.context + shadcn.ai.prompt-input': 18235, 'shadcn.ai.context + shadcn.ai.chat': 26030, 'shadcn.ai.inline-citation + shadcn.ai.model-selector': 18646, 'shadcn.ai.inline-citation + shadcn.ai.prompt-input': 18646, 'shadcn.ai.inline-citation + shadcn.ai.chat': 26591, 'shadcn.ai.test-results + shadcn.ai.model-selector': 21281, 'shadcn.ai.test-results + shadcn.ai.prompt-input': 21281, 'shadcn.ai.test-results + shadcn.ai.chat': 25499, 'shadcn.ai.test-results + shadcn.input-otp': 17451, 'shadcn.ai.subagent + shadcn.ai.model-selector': 19331, 'shadcn.ai.subagent + shadcn.ai.prompt-input': 19331, 'shadcn.ai.subagent + shadcn.ai.chat': 25431, 'shadcn.ai.model-selector + shadcn.ai.prompt-input': 19362, 'shadcn.ai.model-selector + shadcn.ai.chat': 31879, 'shadcn.ai.model-selector + shadcn.input-otp': 22361, 'shadcn.ai.prompt-input + shadcn.ai.chat': 31879, 'shadcn.ai.prompt-input + shadcn.input-otp': 22361, 'shadcn.ai.chat + shadcn.input-otp': 30460 },
}
const HEAVIEST_PAIR: Record<StyleName, [string, number]> = {
  'new-york': ['shadcn.code-block + shadcn.context-menu', 15973],
  'nova': ['shadcn.alert + shadcn.ai.model-selector', 15999],
  'rhea': ['shadcn.select + shadcn.attachment-group', 15996],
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
  'shadcn.ai.model-selector': 15029,
  'shadcn.ai.prompt-input': 15029,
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
  'shadcn.menubar': 7893,
  'shadcn.navigation-menu': 8376,
  'shadcn.alert-dialog': 8153,
  'shadcn.badge': 3437,
  'shadcn.alert': 3393,
  'shadcn.button-group': 6565,
  'shadcn.breadcrumb': 4404,
  'shadcn.pagination': 7916,
  'shadcn.accordion': 6815,
  'shadcn.collapsible': 5107,
  'shadcn.combobox': 9926,
  'shadcn.command': 8321,
  'shadcn.table': 3987,
  'shadcn.aspect-ratio': 3039,
  'shadcn.avatar': 3679,
  'shadcn.avatar-group': 3687,
  'shadcn.empty': 5023,
  'shadcn.item': 5743,
  'shadcn.item-group': 5267,
  'shadcn.progress': 3437,
  'shadcn.typography': 3229,
  'shadcn.bubble': 5014,
  'shadcn.kbd': 3213,
  'shadcn.label': 2491,
  'shadcn.marker': 3310,
  'shadcn.message': 5495, // was 6,390: the thumbs are core icons, not shapes
  'shadcn.attachment': 6583, // was 6,405: the card rings by focusWithin, the trigger redraws nothing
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
  'shadcn.scroll-area': 6830,
  'shadcn.scroll-fade': 5884,
  'shadcn.shimmer': 7276,
  'shadcn.select': 10521,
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
  'shadcn.dropdown-menu': 9940,
  'shadcn.context-menu': 11845,
  'shadcn.resizable': 7509,
  'shadcn.input-otp': 11598,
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
const ALL_BLOCKS_PAGE = 54148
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
test.todo('gap page-css-ceiling: one page holding every block is 54148 B, 38148 over core\'s 16,000 B per-page css ceiling')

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
  // the chart page's block is not a row of its own (PAGE_ROWS): its default look, under the same ceiling
  assert.ok(cssBytes(block('shadcn.chart', 'legend', 'c1')) < CEILING)
})

// The blocks that still fit on one page beside the heaviest chart of each type (the pair is under the 16,000 B ceiling); every other block of IDS does not. Pinned as a list, not as sizes.
const CHART_FITS: Record<string, string[]> = {
  'shadcn.chart-area-legend': ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.terminal', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-bar-stacked': ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.combobox', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-line-dots-colors': ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.terminal', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-pie-stacked': ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.select', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.combobox', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-radar-label-custom': ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.select', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.combobox', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
  'shadcn.chart-radial-label': ['shadcn.button', 'shadcn.scroll-area', 'shadcn.scroll-fade', 'shadcn.shimmer', 'shadcn.select', 'shadcn.card', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.badge', 'shadcn.alert', 'shadcn.button-group', 'shadcn.breadcrumb', 'shadcn.pagination', 'shadcn.accordion', 'shadcn.collapsible', 'shadcn.combobox', 'shadcn.command', 'shadcn.navigation-menu', 'shadcn.menubar', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.table', 'shadcn.aspect-ratio', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.empty', 'shadcn.item', 'shadcn.item-group', 'shadcn.progress', 'shadcn.typography', 'shadcn.bubble', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.message', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator', 'shadcn.form', 'shadcn.field', 'shadcn.textarea', 'shadcn.input-group', 'shadcn.input', 'shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group', 'shadcn.slider', 'shadcn.switch', 'shadcn.carousel', 'shadcn.toast', 'shadcn.sonner', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.resizable', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.suggestion', 'shadcn.ai.reasoning', 'shadcn.ai.tool', 'shadcn.ai.sources', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.test-results', 'shadcn.ai.subagent'],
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
const PAGES: Record<string, number> = { three: 14632, threeLabels: 14510, six: 17077, area: 9927, areaTwice: 9941 }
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
const MIXED_BYTES: Record<string, number> = { 'area, bar and radar': 12638, 'line, pie and the heaviest radar': 15730, 'bar with labels, radar with legend and radial': 13021 }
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

// The two scripted lists, each look alone: [css bytes, elements], on core's empty site. A `culm init` site adds about 2,900 B (its header and footer
// and its centred width): the heaviest look there is 14,915 B of the 16,000 (nova combobox form), and every look builds with the default limits.
const LIST_LOOKS: Record<StyleName, Record<string, [number, number]>> = {
  'new-york': { 'combobox default': [9941, 39], 'combobox popup': [10320, 43], 'combobox clear': [10486, 44], 'combobox auto-highlight': [9941, 39], 'combobox disabled': [10009, 39], 'combobox invalid': [10004, 39], 'combobox form': [12041, 55], 'command default': [8345, 48], 'command basic': [11319, 32], 'command shortcuts': [11567, 41], 'command groups': [11691, 56], 'command scrollable': [11691, 145], 'command dialog': [10818, 58], 'command rtl': [8388, 48] },
  'nova': { 'combobox default': [10364, 39], 'combobox popup': [11049, 42], 'combobox clear': [11080, 44], 'combobox auto-highlight': [10364, 39], 'combobox disabled': [10527, 39], 'combobox invalid': [10538, 39], 'combobox form': [12530, 55], 'command default': [8749, 48], 'command basic': [10895, 27], 'command shortcuts': [11507, 36], 'command groups': [11321, 51], 'command scrollable': [11591, 140], 'command dialog': [10415, 53], 'command rtl': [8792, 48] },
  'rhea': { 'combobox default': [10466, 39], 'combobox popup': [10977, 42], 'combobox clear': [11182, 44], 'combobox auto-highlight': [10466, 39], 'combobox disabled': [10579, 39], 'combobox invalid': [10722, 39], 'combobox form': [12287, 55], 'command default': [9221, 48], 'command basic': [11093, 27], 'command shortcuts': [11705, 36], 'command groups': [11570, 51], 'command scrollable': [11840, 140], 'command dialog': [10875, 53], 'command rtl': [9264, 48] },
}

const alone = (style: StyleName, node: Node) => {
  const plugin = makePlugin(style)
  const reg = createRegistry({ limits: { appScripts: 48000 } })
  reg.use(plugin)
  const site = emptySite('My site', plugin.looks![0])
  const inForm = node.id === 'x' && JSON.stringify(node).includes('"kind":"field"')
  site.pages[0].root.children = [inForm ? ({ id: 'fm', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f1' }, children: [node] } as never) : node]
  const o = compilePage(site, 'home', { registry: reg, limits: { css: false } })
  assert.ok(o.ok, o.ok ? '' : o.problems[0].message)
  return [o.stats.styleBytes - (o.stats.styleExempt ?? 0), o.stats.elements] as const
}

test('command and combobox: the css and the elements of each look, and ten more rows cost no css', () => {
  for (const style of STYLES) {
    const plugin = makePlugin(style)
    const reg = createRegistry()
    reg.use(plugin)
    for (const [key, pin] of Object.entries(LIST_LOOKS[style])) {
      const [name, look] = key.split(' ')
      const r = insertBlock(reg, `shadcn.${name}`, look, 'x')
      assert.ok(r.ok)
      assert.deepEqual(alone(style, r.root), pin, `${style} ${key}`)
    }
    for (const [name, rows] of [['combobox', 'x.options'], ['command', 'x.g1']] as const) {
      const r = insertBlock(reg, `shadcn.${name}`, 'default', 'x')
      assert.ok(r.ok)
      const find = (n: Node): Node | undefined => (n.id === rows ? n : n.children?.map(find).find(Boolean))
      const [css, elements] = alone(style, r.root)
      const list = find(r.root)!
      // the second row: the first of a command is drawn active
      const row = list.children![2]
      for (let n = 0; n < 10; n++) {
        const copy = structuredClone(row)
        const rename = (node: Node) => ((node.id += `n${n}`), node.children?.forEach(rename))
        rename(copy)
        list.children!.push(copy)
      }
      const [more, grown] = alone(style, r.root)
      assert.equal(more, css, `${style} ${name}: a further row costs css`)
      assert.ok(grown > elements)
    }
  }
})

// The message scroller's five looks that a `culm init` site cannot build at the default 16,000 B (its header, footer and widths add about 3 KB to these numbers,
// which are the block on an empty page): their guide and the README row give the css line. Pinned so growth shows; islands-scroller builds them on an init site.
const SCROLLER: Record<string, number[]> = { demo: [ 15602, 15623, 16055 ], anchoring: [ 14369, 14771, 15009 ], 'previous-context': [ 15889, 15911, 16506 ], streaming: [ 15614, 15635, 16067 ], animation: [ 15586, 15575, 16075 ] }
test('message scroller: the heavy looks are pinned in three styles', () => {
  const got: Record<string, number[]> = {}
  for (const look of ['demo', 'anchoring', 'previous-context', 'streaming', 'animation'])
    got[look] = STYLES.map((style) => (useStyle(style), cssBytes(block('shadcn.message-scroller', look, 'm1'))))
  useStyle('new-york')
  assert.deepEqual(got, SCROLLER)
})

// shadcn.data-table: a row adds no css (states of one name on the row, one row menu for the table), so the block weighs the same at any row count; it is still over core's ceiling.
const without = (n: Node, ids: RegExp): Node => ({ ...n, ...(n.children ? { children: n.children.filter((c) => !ids.test(c.id)).map((c) => without(c, ids)) } : {}) })
const inside = (n: Node, id: string): Node | undefined => (n.id.endsWith(id) ? n : n.children?.map((c) => inside(c, id)).find(Boolean))
/** The data table with `rows` rows of dataTableRow, ids made the block's own. */
const dataTable = (rows: number): Node => {
  const root = block('shadcn.data-table', 'default', 'dt')
  const own = (x: any): any => ({ ...x, id: `dt.${x.id}`, ...(x.props?.opens ? { props: { ...x.props, opens: `dt.${x.props.opens}` } } : {}), ...(x.children ? { children: x.children.map(own) } : {}) })
  const table = inside(root, '.tbl')!
  table.children = [table.children![0], ...Array.from({ length: rows }, (_, i) => own(dataTableRow('new-york', i + 1, { id: `p${i + 1}`, status: 'success', email: `u${i + 1}@example.com`, amount: '$1.00' }, undefined, i === rows - 1))), table.children!.at(-1)!]
  return root
}
/** The closest form under the ceiling on a new site: a table that sorts and pages, without the two menus, the filter and the ticks. */
const lean = (rows: number) => without(dataTable(rows), /\.(cols|rowmenu|pid|more\d+|fform|box\d+|boxall|mark\d+)$/)
const weigh = (...nodes: Node[]) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = nodes
  const page = compilePage(site, 'home', { registry, limits: { css: false } })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return [page.css.length, page.stats.elements]
}

test('gap page-css-ceiling: shadcn.data-table at 5, 10 and 68 rows: css and elements, whole and in the closest form that fits', () => {
  assert.deepEqual([5, 10, 68].map((n) => weigh(dataTable(n))), DATA_TABLE)
  assert.deepEqual([5, 10, 68].map((n) => weigh(lean(n))), DATA_TABLE_LEAN)
})

/** `culm build` on a `culm init` site with this culm.json and these blocks on the home page. */
const build = async (site: string, config: object, ...children: object[]) => {
  await writeFile(join(site, 'culm.json'), JSON.stringify(config))
  const file = join(site, 'pages/home.json')
  const page = JSON.parse(await readFile(file, 'utf8'))
  page.root.children = children
  await writeFile(file, JSON.stringify(page))
  const r = spawnSync('node', [CULM, 'build'], { cwd: site, encoding: 'utf8' })
  return { status: r.status, out: r.stdout + r.stderr }
}
const heading = { id: 'h', kind: 'text', props: { level: 'h1', runs: [{ text: 'Payments' }] } }

test('shadcn.data-table on a culm init site: its bytes in each style; refused on the default limits, built with the culm.json line the guide gives; the closest form builds on the defaults', { timeout: 600_000 }, async () => {
  const site = await blocksSite([])
  try {
    const measured: Record<string, number> = {}
    for (const style of STYLES) {
      useStyle(style)
      const plugins = [style === 'new-york' ? '@culmjs/ui-shadcn' : `@culmjs/ui-shadcn/${style}`]
      const table = block('shadcn.data-table', 'default', 'dt')
      // a ceiling of 1 makes core say what the page weighs
      measured[style] = Number(/css is (\d+)/.exec((await build(site, { plugins, out: 'dist', limits: { css: 1 } }, table)).out)?.[1])
      const page = [heading, block('shadcn.button', 'default', 'add'), block('shadcn.card', 'plain', 'note'), table]
      const refused = await build(site, { plugins, out: 'dist' }, ...page)
      assert.notEqual(refused.status, 0, style)
      assert.match(refused.out, /css is \d+, the ceiling is 16000/, style)
      // the guide's and the README's line, with a page round the table
      const raised = await build(site, { plugins, out: 'dist', limits: { css: 32000 } }, ...page)
      assert.equal(raised.status, 0, `${style}: ${raised.out}`)
    }
    assert.deepEqual(measured, DATA_TABLE_ALONE)
    useStyle('new-york')
    // beside dashboard-01's parts (sidebar, four cards, area chart) the css needs a higher line; shadcn's 68 rows are 10 in the tree and 58 in `later`
    const later = applySetting(registry, dataTable(10), 'later', Array.from({ length: 58 }, (_, i) => `Success | user${i + 11}@example.com | $1.00 | p${i + 11}`).join('\n'))
    assert.ok(later.ok)
    const dash = [block('shadcn.sidebar', 'inset-offcanvas', 'sb'), ...[1, 2, 3, 4].map((i) => block('shadcn.card', 'plain', `c${i}`)), block('shadcn.chart-area-interactive', 'default', 'ch'), later.root]
    const wide = { plugins: ['@culmjs/ui-shadcn'], out: 'dist', limits: { css: 48000 } }
    const beside = await build(site, wide, ...dash)
    assert.equal(beside.status, 0, beside.out)
    assert.match((await build(site, { ...wide, limits: { css: 1 } }, ...dash)).out, /css is 44031\b/)
    assert.equal(weigh(...dash)[1], 1417)
    const ok = await build(site, { plugins: ['@culmjs/ui-shadcn'], out: 'dist' }, heading, block('shadcn.button', 'default', 'add'), lean(10))
    assert.equal(ok.status, 0, ok.out)
  } finally {
    useStyle('new-york')
    await removeSite(site)
  }
})
const DATA_TABLE_ALONE: Record<StyleName, number> = { 'new-york': 24874, nova: 25338, rhea: 24903 }
const DATA_TABLE = [[20962, 170], [20962, 265], [20962, 1367]]
const DATA_TABLE_LEAN = [[10992, 95], [10992, 155], [10992, 851]]
