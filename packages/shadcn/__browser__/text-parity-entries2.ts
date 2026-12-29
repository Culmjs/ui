import { readFileSync } from 'node:fs'
import { applySetting } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { buildReference } from '@culmjs/ui-base'
import type { Entry, Harness, Kid } from './text-parity.ts'
import { GROUP_CELLS, TABS_CELLS, TOGGLE_CELLS } from './exact-n1.ts'
import { popupPage } from './exact-anchored.ts'
import { PHOTO, PLACEHOLDER, withPhoto } from './photo.ts'

// The entries of the rest of the kit (text-parity-entries.ts holds the first ones), by family. Each is a reference page of shadcn and the kit's page built as the exact specs build it (the same compositions, in the same order); `hover` and `focus` read a state of one element on both pages.
// Families: DISPLAY (badge, avatar, avatar-group, item, typography, field text, separator and layout), CONTROLS (toggle, toggle-group, tabs, checkbox, radio-group, switch, slider, progress), POPUPS (tooltip, popover, hover-card, dropdown-menu, menubar, navigation-menu and drawer open, sonner, toast, carousel), CHAT (bubble, message, attachment, attachment-group, code-block, trace, questionnaire).
export type Family = 'display' | 'controls' | 'popups' | 'chat'

const REF = (style: string) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
const NEW_YORK = new URL('../../base/gate/reference/shadcn/', import.meta.url)
/** a reference page with the attachment utilities' css after the theme (the chat pages' shimmer and scroll fade) */
const withUtilities = (style: string, name: string) => Promise.resolve(buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8') + '\n' + readFileSync(new URL('attachment-utilities.css', NEW_YORK), 'utf8')))
const NOT_NY = ['nova', 'rhea'] as Entry['styles']
const nth = (n: number) => `main > div > :nth-child(${n})`
const only = (n: number, tail = '') => `main > div > :not(:nth-child(${n})){display:none!important}${tail}` // the cell n of a page alone
const START = { align: 'start' } as const
type Setting = [string, string | boolean | number]
const kid = (block: string, look: string, settings: Setting[] = [], props?: Record<string, unknown>): Kid => [block, look, Object.fromEntries(settings) as Record<string, string | boolean>, props]
/** unique ids over a hand-built tree (core wants them unique) */
const uniq = (nodes: Node[]): Node[] => {
  let n = 0
  const go = (x: Node): Node => ({ ...x, id: `n${n++}`, children: x.children?.map(go) })
  return nodes.map(go)
}
const made = (h: Harness, k: Kid, n: number): Node => h.insert(k, n)

// ---------- display ----------
const VARIANTS = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link']
const SIZES = ['default', 'sm', 'lg']
const badges = (icon: boolean): Kid[] => [...VARIANTS.map((v) => kid('shadcn.badge', 'default', [['variant', v], ...(icon ? ([['icon', 'check']] as Setting[]) : [])])), ...VARIANTS.map((v) => kid('shadcn.badge', 'link', [['variant', v], ...(icon ? ([['icon', 'check']] as Setting[]) : [])]))]
const BADGE_LINK = (n: number) => `main > div > a:nth-child(${n}), main > div > :nth-child(${n}) > a`
const avatars = (style: string): Kid[] => [
  ...SIZES.map((size) => kid('shadcn.avatar', 'image', [['size', size], ['src', PLACEHOLDER]])),
  ...SIZES.map((size) => kid('shadcn.avatar', 'fallback', [['size', size]])),
  ...SIZES.map((size) => kid('shadcn.avatar', 'fallback', [['size', size], ['badge', 'show']])),
  ...SIZES.map((size) => kid('shadcn.avatar', 'image', [['size', size], ['badge', 'show'], ['src', PLACEHOLDER]])),
  // New York's avatar.html also holds the three groups (Nova and Rhea have avatar-group.html)
  ...(style === 'new-york' ? ['default', 'lg', 'sm'].map((size) => kid('shadcn.avatar-group', 'default', [['size', size]])) : []),
]
const ITEMS: [string, string, string, string][] = [['icon', 'default', 'default', ''], ['icon', 'outline', 'default', ''], ['icon', 'muted', 'default', ''], ['icon', 'outline', 'sm', ''], ['default', 'outline', 'default', ''], ['image', 'outline', 'default', '']]
const items = (style: string): Kid[] => [...ITEMS, ['icon', 'outline', 'default', 'link'] as [string, string, string, string], ...(style === 'new-york' ? [] : ([['image', 'outline', 'sm', ''], ['icon', 'outline', 'default', 'long'], ['icon', 'outline', 'xs', ''], ['image', 'outline', 'xs', '']] as [string, string, string, string][]))].map(([look, variant, size, linked]) => kid('shadcn.item', look, [['variant', variant], ['size', size], ...(look === 'image' ? ([['src', PLACEHOLDER]] as Setting[]) : []), ...(linked === 'link' ? ([['linked', linked]] as Setting[]) : []), ...(linked === 'long' ? ([['title', 'A very long project update title that goes on and on until it has to wrap onto a second line']] as Setting[]) : [])]))
const typo = (looks: string[]): Kid[] => looks.map((l) => kid('shadcn.typography', l))
const TEXT_P = (h: Harness, n: number): Node => {
  const a = made(h, kid('shadcn.typography', 'p', [['text', 'The king, seeing how much happier his subjects were, realized the error of his ways and repealed the joke tax.']]), n)
  const b = made(h, kid('shadcn.typography', 'p', [['text', 'The moral of the story is: never underestimate the power of a good laugh and always be careful of bad ideas.'], ['spaced', 'yes']]), n + 1)
  return { id: 'wrap', kind: 'box', name: 'Wrap', slot: {}, children: [a, b] } as Node
}
const ins = (h: Harness, block: string, look: string, n: number, words?: string): Node => {
  const r = made(h, kid(block, look), n)
  return words ? { ...r, props: { ...r.props, runs: [{ text: words }] } } : r
}
const fieldText = (h: Harness, look: string, n: number, text?: string) => {
  const r = made(h, kid('shadcn.field-text', look), n)
  return text ? applyText(h, r, text) : r
}
const applyText = (h: Harness, r: Node, text: string): Node => {
  const s = applySetting(h.registry, r, 'text', text)
  if (!s.ok) throw new Error(JSON.stringify(s.problems))
  return s.root
}
const wrapCol = (id: string, ...kids: Node[]): Node => ({ id, kind: 'column', name: 'Wrap', slot: {}, style: { base: { gap: 0 } }, children: kids })
const groupOf = (h: Harness, gap: number, ...kids: Node[]): Node => ({ id: 'grp', kind: 'column', name: 'Group', slot: {}, style: { base: { gap } }, children: kids })

export const DISPLAY: Entry[] = [
  { id: 'badge', ref: 'badge', root: START, kids: badges(false) },
  { id: 'badge icon', ref: 'badge-icon', root: START, kids: badges(true) },
  { id: 'badge link hover', ref: 'badge', root: START, kids: badges(false), hover: BADGE_LINK(8), widths: [1280] },
  { id: 'badge link focus', ref: 'badge', root: START, kids: badges(false), focus: BADGE_LINK(8), widths: [1280] },
  { id: 'avatar', ref: 'avatar', root: START, kids: avatars, post: withPhoto },
  { id: 'avatar-group', ref: 'avatar-group', styles: NOT_NY, root: START, kids: ['default', 'lg', 'sm'].map((size) => kid('shadcn.avatar-group', 'default', [['size', size]])) },
  { id: 'item', ref: 'item', kids: items, post: withPhoto },
  { id: 'item link hover', ref: 'item', kids: items, post: withPhoto, hover: 'main > div > a, main > div > :nth-child(7) > a', widths: [1280] },
  { id: 'item link focus', ref: 'item', kids: items, post: withPhoto, focus: 'main > div > a, main > div > :nth-child(7) > a', widths: [1280] },
  { id: 'typography headings', ref: 'typography', kids: typo(['h1', 'h2', 'h3', 'h4']) },
  { id: 'typography body', ref: 'typography-body', kids: typo(['p', 'blockquote', 'list', 'code']) },
  { id: 'typography text', ref: 'typography-text', html: (h) => h.page([...['lead', 'large', 'small', 'muted', 'table'].map((l, i) => made(h, kid('shadcn.typography', l), i)), TEXT_P(h, 10)]) },
  { id: 'typography run', ref: 'typography-run', kids: [kid('shadcn.typography', 'p-with-code')] },
  { id: 'field-text', ref: 'field-text', html: (h) => h.page(uniq([
    wrapCol('c1', fieldText(h, 'legend', 0, 'Address'), fieldText(h, 'title', 1, 'Street')),
    wrapCol('c2', fieldText(h, 'legend-label', 2, 'Address'), fieldText(h, 'title', 3, 'Street')),
    wrapCol('c3', fieldText(h, 'title', 4, 'Notifications')),
    wrapCol('c4', fieldText(h, 'description', 5)),
    wrapCol('c5', fieldText(h, 'legend', 6, 'Address'), fieldText(h, 'description-after-legend', 7)),
    wrapCol('c6', fieldText(h, 'description-above-control', 8), fieldText(h, 'title', 9, 'Notifications')),
    fieldText(h, 'error', 10),
  ]), { gap: 16 }) },
  { id: 'field-separator', ref: 'field-separator', html: (h) => {
    const gap = h.style === 'new-york' ? 28 : h.style === 'nova' ? 20 : 24
    const g = (lk: string, n: number) => ({ ...groupOf(h, gap, fieldText(h, 'title', n, 'First'), made(h, kid('shadcn.field-separator', lk), n + 1), fieldText(h, 'title', n + 2, 'Second')), id: `g${n}` })
    return h.page(uniq([g('line', 0), g('with-content', 10)]), { gap: 24 })
  } },
  ...(['parts', 'orientations'] as const).map((which): Entry => ({
    id: `field-layout ${which}`,
    ref: (style) => (style === 'new-york' ? (which === 'parts' ? 'field-parts' : 'field-orientations') : which === 'parts' ? 'field-layout' : 'field-layout-orientations'),
    html: (h) => {
      const layout = (lk: string, n: number) => made(h, kid('shadcn.field-layout', lk), n)
      const text = (lk: string, n: number, words?: string) => ins(h, 'shadcn.field-text', lk, n, words)
      const group = (n: number, ...kids: Node[]): Node => ({ ...layout('group', n), children: kids })
      const labelSet = (): Node => { const s = layout('set', 20); return { ...s, children: [{ ...s.children![0], style: { base: { ...s.children![0].style!.base, size: 14, lineHeight: 20 / 14 } } }, s.children![2]] } }
      const narrow = (): Node => { const g = layout('responsive', 40); g.style = { base: { ...g.style!.base, maxWidth: { n: 400, unit: 'px' } } } as Node['style']; return g }
      const sep = (lk: string, n: number) => made(h, kid('shadcn.field-separator', lk), n)
      if (which === 'parts')
        return h.page(uniq([layout('set', 0), labelSet(), group(2, text('title', 3, 'First'), text('title', 4, 'Second'), text('title', 5, 'Third')), layout('content', 6), group(7, text('title', 8, 'First'), sep('line', 9), text('title', 10, 'Second')), group(11, text('title', 12, 'First'), sep('with-content', 13), text('title', 14, 'Second')), text('error', 15), layout('errors', 16)]), { gap: 24 })
      return h.page(uniq([layout('vertical', 0), layout('horizontal', 1), layout('responsive', 3), narrow()]), { gap: 32 })
    },
  })),
]

// ---------- controls ----------
const tick = (block: string, settings: Setting[], extra: Record<string, unknown> = {}, i = 0): Kid => kid(block, 'default', [['label', ''], ...settings], { placeholder: 'Agree', post: `c${i + 1}`, ...extra })
const CHECK: Setting[][] = [[], [['checked', true]], [['disabled', true]], [['invalid', true]], [['checked', true], ['invalid', true]], [['checked', true], ['disabled', true]]]
const RADIO: Setting[][] = [[], [['value', 'one']], [['disabled', true]], [['invalid', true]], [['value', 'one'], ['invalid', true]]]
const SWITCH: Setting[][] = [[], [['checked', true]], [['disabled', true]], [['invalid', true]], [['size', 'sm']], [['size', 'sm'], ['checked', true]]]
const SLIDER: Setting[][] = [[['value', 50]], [['value', 25]], [['value', 100]], [['value', 50], ['disabled', true]]]
const OPTIONS = { options: [{ value: 'one', label: ' ' }, { value: 'two', label: ' ' }] }
const CHECK_SEL = (n: number) => `main > div > button:nth-child(${n}), main form > label:nth-child(${n + 2}) > input`
const RADIO_SEL = (n: number) => `main > div > div:nth-child(${n}) > button:nth-child(1), main form > fieldset:nth-child(${n + 2}) > label:nth-child(1) > input`
const SLIDER_SEL = (n: number) => `main > div > [data-slot=slider]:nth-child(${n}) [data-slot=slider-track], main form > label:nth-child(${n + 2}) > input`
const TICK_CSS = '*{caret-color:transparent!important}'
/** one entry per block: its page at rest, then hover and focus on the first control (and the checked one) */
const tickEntries = (name: string, cells: Setting[][], make: (s: Setting[], i: number) => Kid, sel: (n: number) => string, hoverCells: number[]): Entry[] => {
  const base = { ref: name, wrap: 'form' as const, kids: cells.map((s, i) => make(s, i)), css: TICK_CSS, refCss: TICK_CSS }
  return [
    { id: name, ...base },
    ...hoverCells.flatMap((n): Entry[] => [{ id: `${name} ${n} hover`, ...base, hover: sel(n), widths: [1280] }, { id: `${name} ${n} focus`, ...base, focus: sel(n), widths: [1280] }]),
  ]
}

const toggleKids = (): Kid[] => TOGGLE_CELLS.map((c) => kid('shadcn.toggle', 'default', c.settings as Setting[]))
const groupKids = (style: string): Kid[] => GROUP_CELLS.filter((c) => !(c.baseOnly && style === 'new-york')).map((c) => kid('shadcn.toggle-group', c.look, c.settings as Setting[]))
export const CONTROLS: Entry[] = [
  { id: 'toggle', ref: 'toggle', root: START, kids: toggleKids() },
  { id: 'toggle hover', ref: 'toggle', root: START, kids: toggleKids(), hover: nth(1), widths: [1280] },
  { id: 'toggle focus', ref: 'toggle', root: START, kids: toggleKids(), focus: nth(1), widths: [1280] },
  { id: 'toggle on hover', ref: 'toggle', root: START, kids: toggleKids(), hover: nth(4), widths: [1280] },
  { id: 'toggle-group', ref: 'toggle-group', root: START, html: (h) => h.page(groupKids(h.style).map((k, i) => made(h, k, i)), { align: 'start' }) },
  { id: 'toggle-group hover', ref: 'toggle-group', root: START, html: (h) => h.page(groupKids(h.style).map((k, i) => made(h, k, i)), { align: 'start' }), hover: `${nth(1)} > :nth-child(2)`, widths: [1280] },
  { id: 'toggle-group focus', ref: 'toggle-group', root: START, html: (h) => h.page(groupKids(h.style).map((k, i) => made(h, k, i)), { align: 'start' }), focus: `${nth(1)} > :nth-child(1)`, widths: [1280] },
  { id: 'tabs', ref: 'tabs', root: START, kids: TABS_CELLS.map((c) => kid('shadcn.tabs', c.look)) },
  { id: 'tabs hover', ref: 'tabs', root: START, kids: TABS_CELLS.map((c) => kid('shadcn.tabs', c.look)), hover: `${nth(1)} [role=tab]:nth-child(2)`, widths: [1280] },
  { id: 'tabs focus', ref: 'tabs', root: START, kids: TABS_CELLS.map((c) => kid('shadcn.tabs', c.look)), focus: `${nth(1)} [role=tab]`, widths: [1280] },
  ...tickEntries('checkbox', CHECK, (s, i) => tick('shadcn.checkbox', s, {}, i), CHECK_SEL, [1, 2, 4]),
  ...tickEntries('radio-group', RADIO, (s, i) => tick('shadcn.radio-group', s, OPTIONS, i), RADIO_SEL, [1, 2]),
  ...tickEntries('switch', SWITCH, (s, i) => tick('shadcn.switch', s, {}, i), CHECK_SEL, [1, 2, 5]),
  ...tickEntries('slider', SLIDER, (s, i) => tick('shadcn.slider', s, { placeholder: 'Volume' }, i), SLIDER_SEL, []), // the reference's track is not focusable and its hover is over the thumb (the exact spec's note)
  { id: 'progress', ref: 'progress', styles: NOT_NY, kids: [...[0, 33, 100].map((v) => kid('shadcn.progress', 'default', [['value', v]])), kid('shadcn.progress', 'static', [['value', 70], ['valueText', '70%'], ['label', 'Progress']])] },
]

// ---------- popups ----------
const popup = (id: string, ref: string, block: string, blocks: { look: string; set?: Record<string, string> }[], o: Pick<Entry, 'click' | 'hover' | 'focus' | 'widths'> & { align?: 'start' | 'center'; margin?: number | [number, number] } = {}): Entry => {
  const { align, margin, ...rest } = o
  return { id, ref, html: (h) => popupPage(h.style, { block, blocks, align, margin }), root: { padding: 0, gap: 0 }, ...rest }
}
const T2 = nth(2)
const carousel = (cell: number): Entry => {
  const CELLS = [['default', 1], ['default', 2], ['default', 5], ['size', 1], ['spacing', 1], ['vertical', 1]] as const
  const [look, at] = CELLS[cell - 1]
  return {
    id: `carousel ${cell}`,
    ref: 'carousel',
    refCss: only(cell),
    widths: cell <= 3 ? [1280, 390] : [1280],
    html: (h) => {
      const r = made(h, kid('shadcn.carousel', look), 0)
      const w: Node = { id: 'w1', kind: 'column', name: 'Cell', slot: {}, style: { base: { padding: look === 'vertical' ? [48, 0, 48, 0] : [0, 48, 0, 48] } }, children: [r] } as Node
      return h.page([w]).replace(/(<[a-z]+ [^>]*?)data-s-slide="s1"/, (_m, head: string) => `${head}data-s-slide="s${at}"`)
    },
  }
}
const TOAST_CELLS: Record<string, string | boolean>[] = [{ showAction: '' }, { showAction: 'show' }, { showAction: '', type: 'success' }, { showAction: '', type: 'info' }, { showAction: '', type: 'warning' }, { showAction: '', type: 'error' }, { showAction: '', type: 'loading' }]
const SONNER_CELLS: Record<string, string | boolean>[] = [{}, { showDescription: '', showAction: '' }, { showDescription: '', showAction: '', type: 'success' }, { showDescription: '', showAction: '', type: 'info', title: 'Be at the area 10 minutes before the event time' }, { showDescription: '', showAction: '', type: 'warning', title: 'Event start time cannot be earlier than 8am' }, { showDescription: '', showAction: '', type: 'error', title: 'Event has not been created' }]
const layer = (block: 'toast' | 'sonner', cells: Record<string, string | boolean>[]): Entry[] =>
  cells.map((c, i) => ({
    id: `${block} ${i + 1}`,
    ref: block,
    refCss: `main > div > :not(:has([data-cell="${i + 1}"])){display:none!important}`,
    css: 'main button:not([popover] *){display:none!important}', // the kit's trigger is not on the reference page (its static cell has the toast alone)
    html: (h) => {
      const r = made(h, kid(`shadcn.${block}`, 'default', Object.entries({ open: true, ...c }) as Setting[]), 0)
      return h.page([r], { padding: 0, gap: 0 }).replace('</head>', '<style>[popover]{transition:none!important}</style></head>')
    },
  }))
export const POPUPS: Entry[] = [
  // the open tooltip is held by the pointer on its trigger (the exact spec's hover). New York's page has the top tooltip only; Nova's and Rhea's has the four sides, each read alone (the reference's other cells hidden, the kit's page holding that side's look)
  { ...popup('tooltip', 'tooltip', 'shadcn.tooltip', [{ look: 'default' }, { look: 'default' }], { click: [`${T2} button`], hover: `${T2} button`, align: 'center', margin: 40 }), styles: ['new-york'] },
  ...['default', 'bottom', 'left', 'right'].map((look, i): Entry => ({ ...popup(`tooltip ${['top', 'bottom', 'left', 'right'][i]}`, 'tooltip', 'shadcn.tooltip', [{ look }], { click: [`${nth(1)} button`], hover: `${nth(i + 2)} button, ${nth(1)} button`, align: 'center', margin: 40 }), styles: NOT_NY, refCss: only(i + 2) })),
  popup('popover', 'popover', 'shadcn.popover', [{ look: 'default' }, { look: 'default' }], { click: [`${T2} button`] }),
  popup('hover-card', 'hover-card', 'shadcn.hover-card', [{ look: 'default' }, { look: 'default' }], { click: [`${T2} button`], align: 'center' }),
  popup('dropdown-menu', 'dropdown-menu', 'shadcn.dropdown-menu', [{ look: 'default' }, { look: 'default' }], { click: [`${T2} button`] }),
  popup('dropdown-menu item hover', 'dropdown-menu', 'shadcn.dropdown-menu', [{ look: 'default' }, { look: 'default' }], { click: [`${T2} button`], hover: '[data-slot=dropdown-menu-item], [popover]:popover-open > div:nth-of-type(1)', widths: [1280] }),
  ...[1, 2].map((n) => ({ ...popup(`dropdown-menu sets ${n}`, 'dropdown-menu-sets', 'shadcn.dropdown-menu', [{ look: 'checkboxes' }, { look: 'radio' }], { click: [`${nth(n)} button`], margin: [0, 160] }), refCss: only(n), css: only(n) })),
  { id: 'menubar closed', ref: 'menubar', kids: [['shadcn.menubar', 'default']] },
  { id: 'menubar open', ref: 'menubar-open', kids: [['shadcn.menubar', 'default']], click: ['main button'], settle: 700 },
  { id: 'menubar open hover', ref: 'menubar-open', kids: [['shadcn.menubar', 'default']], click: ['main button'], settle: 700, hover: '[data-slot=menubar-item], main > div > :nth-child(1) > :nth-child(1) > :nth-child(2) > :nth-child(1)', widths: [1280] },
  { id: 'navigation-menu open', ref: 'navigation-menu-open', kids: [['shadcn.navigation-menu', 'default']], click: ['main button'], settle: 700, widths: [1280] },
  { id: 'navigation-menu hover', ref: 'navigation-menu', kids: [['shadcn.navigation-menu', 'default']], hover: '[data-slot=navigation-menu-item]:nth-child(2) > a, main > div > :nth-child(1):not([data-slot]) > :nth-child(1) > :nth-child(2)', widths: [1280] },
  { id: 'drawer open', ref: 'drawer-open', kids: [['shadcn.drawer', 'default']], click: ['main button'], settle: 800 },
  ...layer('toast', TOAST_CELLS),
  ...layer('sonner', SONNER_CELLS),
  ...[1, 2, 3, 4, 5, 6].map(carousel),
]

// ---------- chat and n5 ----------
const FILL = { width: 'fill' }
const remove = (title: string) => ({ a2Label: `Remove ${title}` })
// the first card's trigger: on the reference page the card is the column's child, on the kit's it stands in the block's own column (an only child)
const TRIGGER = `${nth(1)} > :last-child:not(:only-child), ${nth(1)} > :only-child > :last-child`
const attachments = (items: [string, Record<string, string>][]): Kid[] => items.map(([look, set]) => kid('shadcn.attachment', look, Object.entries(set).map(([k, v]): Setting => [k, k === 'src' ? PLACEHOLDER : v])))
const STATES: [string, Record<string, string>][] = [
  ['default', { state: 'idle', ...FILL, title: 'selected-file.pdf', description: 'Ready to upload', ...remove('selected-file.pdf') }],
  ['default', { state: 'uploading', ...FILL, title: 'design-system.zip', description: 'Uploading · 64%', a2Label: 'Cancel upload' }],
  ['default', { state: 'processing', ...FILL, title: 'market-research.pdf', description: 'Processing document', ...remove('market-research.pdf') }],
  ['default', { state: 'error', ...FILL, title: 'financial-model.xlsx', description: 'Upload failed. Try again.', copy: 'show', a1Label: 'Copy link', ...remove('financial-model.xlsx') }],
  ['default', { state: 'done', ...FILL, title: 'uploaded-report.pdf', description: 'Uploaded · 1.8 MB', ...remove('uploaded-report.pdf') }],
]
const NONE = { actions: '' }
const SIZES_CARDS: [string, Record<string, string>][] = [
  ['default', { ...FILL, ...NONE, title: 'Default attachment', description: 'PDF · 2.4 MB' }],
  ['default', { size: 'sm', ...FILL, ...NONE, title: 'Small attachment', description: 'PDF · 2.4 MB' }],
  ['default', { size: 'xs', ...FILL, ...NONE, descriptionShown: '', title: 'Extra small attachment' }],
  ['default', { size: 'xs', ...FILL, title: 'Extra small attachment', description: 'PDF · 2.4 MB', a2Label: 'Remove' }],
  ['default', { title: 'sales-dashboard.pdf', description: 'PDF · 2.4 MB', a2Label: 'Download' }],
  ['image', { src: PLACEHOLDER, ...FILL, ...NONE, title: 'Workspace', description: 'JPEG · 1.2 MB' }],
  ['image', { src: PLACEHOLDER, state: 'uploading', ...FILL, ...NONE, title: 'Workspace', description: 'Uploading · 64%' }],
  ['default', { state: 'uploading', size: 'sm', ...FILL, ...NONE, title: 'Small upload', description: 'Uploading · 64%' }],
  ['default', { state: 'uploading', size: 'xs', ...FILL, ...NONE, title: 'Extra small upload', description: 'Uploading · 64%' }],
]
const VERTICAL: [string, Record<string, string>][] = [
  ['image', { src: PLACEHOLDER, orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG · 1.2 MB' }],
  ['image', { src: PLACEHOLDER, orientation: 'vertical', title: 'workspace.jpg', description: 'JPEG · 1.2 MB', a2Label: 'Remove workspace.jpg' }],
  ['default', { orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF · 2.4 MB' }],
  ['default', { state: 'error', orientation: 'vertical', actions: '', title: 'model.xlsx', description: 'Failed' }],
  ['default', { state: 'uploading', orientation: 'vertical', actions: '', title: 'archive.zip', description: '64%' }],
  ['image', { src: PLACEHOLDER, size: 'sm', orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG · 1.2 MB' }],
  ['default', { size: 'xs', orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF' }],
  ['default', { state: 'processing', orientation: 'vertical', actions: '', title: 'archive.zip', description: 'Processing' }],
]
const TRIGGERS: [string, Record<string, string>][] = [
  ['default', { ...FILL, trigger: 'show', copy: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a1Label: 'Copy link', a2Label: 'Remove research-summary.pdf' }],
  ['image', { src: PLACEHOLDER, orientation: 'vertical', trigger: 'show', title: 'workspace.jpg', description: 'JPEG · 1.2 MB', a2Label: 'Remove workspace.jpg' }],
  ['default', { size: 'sm', ...FILL, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' }],
  ['default', { size: 'xs', ...FILL, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' }],
  ['default', { state: 'idle', ...FILL, trigger: 'show', title: 'selected-file.pdf', description: 'Ready to upload', a2Label: 'Remove selected-file.pdf' }],
  ['default', { state: 'error', ...FILL, trigger: 'show', title: 'financial-model.xlsx', description: 'Upload failed. Try again.', a2Label: 'Remove financial-model.xlsx' }],
]
const BUBBLES = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive']
const padded = (n: Node): Node => ({ id: `${n.id}w`, kind: 'box', name: 'Wrap', slot: {}, style: { base: { padding: [24, 0, 24, 0] } }, children: [n] }) as Node
const reaction = (h: Harness, set: Setting[], i: number) => padded(made(h, kid('shadcn.bubble', 'default', [['reactions', 'show'], ['moreReactions', 'show'], ...set]), i))
const MESSAGES: [string, string, Setting[]][] = [
  ['message', 'default', [['initials', 'R']]],
  ['message', 'default', [['initials', 'R'], ['align', 'end'], ['variant', 'default'], ['text', 'Can you share the exact error?']]],
  ['message', 'bubbles', [['initials', 'R'], ['text', "Here's the error from the logs"]]],
  ['message', 'header-footer', [['footer', ''], ['text', 'I already checked the logs.']]],
  ['message', 'header-footer', [['header', ''], ['align', 'end'], ['variant', 'default'], ['text', 'Send the report to the team. Ping @shadcn if you need help.']]],
  ['message-more', 'default', [['initials', 'R'], ['footer', 'show'], ['text', 'Alright, let me take a look.']]],
  ['message-more', 'default', [['initials', 'R'], ['footer', 'show'], ['align', 'end'], ['variant', 'default'], ['text', "It's a one-line change."]]],
  ['message-more', 'group', [['initials', 'R'], ['text', 'I checked the registry addresses.']]],
  ['message-more', 'header-footer', [['variant', 'ghost'], ['text', 'Ghost bubbles take the full width of the container.']]],
  ['message-more', 'actions', [['text', 'The install failure is coming from the workspace package.']]],
]
const messagePage = (file: string): Kid[] => MESSAGES.filter(([f]) => f === file).map(([, look, set]) => kid('shadcn.message', look, set))
const ON = (action: string) => `[data-s-on="click:${action}"]`
const NEXT = 'step:step:1.1.2.3'
const Q = (cell: number, click: string[]): Entry => ({ id: `questionnaire ${cell}`, ref: 'questionnaire', styles: NOT_NY, refCss: only(cell, '*{transition:none!important}'), css: '*{transition:none!important}', kids: [kid('shadcn.questionnaire', 'steps')], click })
const TRACE = (look: string, set: Setting[] = []) => kid('shadcn.trace', look, set)
const TRACES: Kid[] = [TRACE('line'), TRACE('line', [['status', 'running'], ['title', 'Running pnpm build'], ['icon', 'terminal']]), TRACE('line', [['status', 'error'], ['title', 'Failed to run pnpm lint'], ['icon', 'terminal']]), TRACE('line', [['status', 'pending'], ['title', 'Run pnpm test'], ['icon', 'terminal']]), TRACE('with-description'), TRACE('collapsible'), TRACE('collapsible'), TRACE('group'), TRACE('link')]
const CODE = ['default', 'header', 'destructive', 'line-numbers', 'diff', 'highlighted', 'small', 'actions'].map((l) => kid('shadcn.code-block', l))
export const CHAT: Entry[] = [
  { id: 'attachment', ref: 'attachment', refPage: withUtilities, post: withPhoto, kids: attachments(STATES), root: {} },
  { id: 'attachment sizes', ref: 'attachment-sizes', refPage: withUtilities, post: withPhoto, kids: attachments(SIZES_CARDS) },
  { id: 'attachment vertical', ref: 'attachment-vertical', refPage: withUtilities, post: withPhoto, kids: attachments(VERTICAL), css: 'main > div{flex-direction:row!important;flex-wrap:wrap;align-items:flex-start}' },
  { id: 'attachment trigger', ref: 'attachment-trigger', refPage: withUtilities, post: withPhoto, root: START, kids: attachments(TRIGGERS) },
  { id: 'attachment trigger hover', ref: 'attachment-trigger', refPage: withUtilities, post: withPhoto, root: START, kids: attachments(TRIGGERS), hover: TRIGGER, widths: [1280] },
  { id: 'attachment trigger focus', ref: 'attachment-trigger', refPage: withUtilities, post: withPhoto, root: START, kids: attachments(TRIGGERS), focus: TRIGGER, widths: [1280] },
  { id: 'attachment-group', ref: 'attachment-group', refPage: withUtilities, post: withPhoto, kids: [kid('shadcn.attachment-group', 'group', [['src', PLACEHOLDER]]), kid('shadcn.attachment-group', 'gallery', [['src', PLACEHOLDER]])] },
  { id: 'bubble', ref: 'bubble', kids: [...BUBBLES.map((variant) => kid('shadcn.bubble', 'default', [['variant', variant]])), kid('shadcn.bubble', 'default', [['align', 'end']]), kid('shadcn.bubble', 'default', [['variant', 'outline'], ['align', 'end']]), kid('shadcn.bubble', 'default', [['variant', 'ghost'], ['align', 'end']])] },
  { id: 'bubble link', ref: 'bubble-link', kids: [...BUBBLES.map((variant) => kid('shadcn.bubble', 'link', [['variant', variant]])), kid('shadcn.bubble', 'link', [['align', 'end']])] },
  { id: 'bubble link hover', ref: 'bubble-link', kids: [...BUBBLES.map((variant) => kid('shadcn.bubble', 'link', [['variant', variant]])), kid('shadcn.bubble', 'link', [['align', 'end']])], hover: `${nth(1)} a`, widths: [1280] },
  { id: 'bubble reactions', ref: 'bubble-reactions', html: (h) => h.page(uniq([reaction(h, [['side', 'top'], ['reactionAlign', 'start']], 0), reaction(h, [['side', 'top'], ['reactionAlign', 'end']], 1), reaction(h, [['side', 'bottom'], ['reactionAlign', 'start']], 2), reaction(h, [['side', 'bottom'], ['reactionAlign', 'end']], 3), reaction(h, [['align', 'end']], 4)])) },
  { id: 'bubble group', ref: 'bubble-group', html: (h) => h.page(uniq([padded(made(h, kid('shadcn.bubble', 'group', [['align', 'end'], ['reactions', 'show'], ['reaction', '\u{1F440}'], ['reactionAlign', 'start']]), 0)), padded(made(h, kid('shadcn.bubble', 'confirm', [['variant', 'destructive']]), 1))])) },
  { id: 'message', ref: 'message', kids: messagePage('message') },
  { id: 'message more', ref: 'message-more', kids: messagePage('message-more') },
  { id: 'message footer hover', ref: 'message-more', kids: messagePage('message-more'), hover: 'main > div > :nth-child(5) :is(a, button):nth-of-type(1)', widths: [1280] },
  { id: 'code-block', ref: 'code-block', styles: NOT_NY, refPage: withUtilities, css: '*{scrollbar-width:none!important;transition:none!important}', refCss: '*{scrollbar-width:none!important;transition:none!important}', kids: CODE, words: true, ignore: /^[+−-]$/ },
  { id: 'code-block copy hover', ref: 'code-block', styles: NOT_NY, refPage: withUtilities, css: '*{scrollbar-width:none!important;transition:none!important}', refCss: '*{scrollbar-width:none!important;transition:none!important}', kids: CODE, words: true, ignore: /^[+−-]$/, hover: `${nth(2)} :is([data-slot=button], button)`, widths: [1280] },
  { id: 'trace', ref: 'trace', styles: NOT_NY, refPage: withUtilities, kids: TRACES, click: [`${nth(7)} :is(button, a)`] },
  { id: 'trace hover', ref: 'trace', styles: NOT_NY, refPage: withUtilities, kids: TRACES, click: [`${nth(7)} :is(button, a)`], hover: `${nth(6)} :is(button, a)`, widths: [1280] },
  Q(1, []),
  Q(2, [ON('set:q1:delegation')]),
  Q(3, [ON(NEXT), ON('toggle:m1'), ON('toggle:m3')]),
  Q(4, [ON(NEXT), ON(NEXT)]),
]

export const FAMILIES: Record<Family, Entry[]> = { display: DISPLAY, controls: CONTROLS, popups: POPUPS, chat: CHAT }
export { PHOTO }
