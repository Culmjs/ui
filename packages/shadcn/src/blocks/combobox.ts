import type { BlockDef, Node } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { comboboxValues } from '../styles/combobox.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { LUCIDE_SVG, toPath } from './lucide.ts'
import { anchoredPlace } from './popup.ts'

// shadcn.combobox: a choice from a list that is typed in to filter. The tree is the control and the whole list; the island `shadcn-combobox` (islands/combobox.ts) adds the input, the filter and the keys.
// Without script the button opens the list, which reads and chooses nothing. It posts nothing: core refuses an island in a form and a field in an island (gap combobox-form-value, `__tests__/combobox.spec.ts`).
const px = (n: number) => ({ n, unit: 'px' as const })
type Decl = Record<string, unknown>
const FRAMEWORKS = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']

export function comboboxKit(style: StyleName): BlockDef {
  const v = comboboxValues[style]
  const { styleOf } = buttonKit(style)
  const at = anchoredPlace('bottom', 'start', 6)
  const ring = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')

  const text = (id: string, name: string, words: string, base: Decl, extra: Decl = {}): Node =>
    ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }], ...extra }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, ...base } } }) as never

  /** `popup`: a button, and the search in the list; else the control is typed in itself */
  const tree = (popup: boolean, o: { disabled?: boolean; invalid?: boolean; clear?: boolean; auto?: boolean } = {}): Node => {
    const base = styleOf('outline')
    const border = o.invalid ? c('destructive') : v.border ? c(v.border) : '#00000000'
    const trigger: Node = {
      id: 'trigger',
      kind: 'button',
      name: 'Trigger',
      slot: {},
      props: { label: popup ? 'Select framework...' : 'Select a framework', command: 'toggle-popover', opens: 'list', icon: style === 'new-york' ? 'chevrons-up-down' : 'chevron-down', iconAfter: true, ...(o.disabled ? { disabled: true } : {}) },
      style: {
        ...base,
        base: {
          ...base.base,
          width: 'fill',
          justify: 'between',
          weight: style === 'new-york' ? 500 : 400,
          minHeight: px(v.h),
          ...(popup ? {} : { radius: v.radius, bg: c(v.bg), color: c('muted-foreground'), padding: [0, 8, 0, 10] }),
          ...(popup && !o.invalid ? {} : { border: { width: 1, color: border } }),
          ...(o.disabled ? { opacity: 0.5 } : {}),
        },
      } as never,
    }
    // drawn by the module once something is chosen
    const clear: Node = { id: 'clear', kind: 'button', name: 'Clear', slot: {}, props: { label: 'Clear', icon: 'close', iconOnly: true }, style: { ...styleOf('ghost'), base: { ...styleOf('ghost').base, position: 'absolute', inset: { right: px(28), top: px((v.h - 24) / 2) }, width: px(24), height: px(24), minHeight: px(24), padding: 0, opacity: 0 } } } as never
    const box: Node = { id: 'box', kind: 'box', name: 'Control', slot: {}, style: { base: { position: 'relative', width: 'fill', maxWidth: px(v.width) } }, children: [trigger, ...(o.clear ? [clear] : [])] }

    const search: Node = {
      id: 'search',
      kind: 'row',
      name: 'Search',
      slot: {},
      style: { base: { align: 'center', gap: 8, padding: [0, 12, 0, 12], borderBottom: { width: 1, color: c('border') } }, phone: { direction: 'row' } } as never,
      children: [
        { id: 'glass', kind: 'shape', name: 'Icon', slot: {}, props: { geometry: { type: 'path', d: toPath(LUCIDE_SVG.search), view: [24, 24] }, fill: 'none', stroke: { color: c('muted-foreground'), width: 2 } }, style: { base: { width: px(16), height: px(16), minWidth: px(16) } } } as never,
        { id: 'field', kind: 'box', name: 'Search field', slot: {}, style: { base: { position: 'relative', width: 'fill', height: px(35) } }, children: [text('ph', 'Placeholder', 'Search framework...', { lineHeight: 35 / 14, color: c('muted-foreground'), nowrap: true })] },
      ],
    }
    const item = (label: string, n: number): Node => ({
      id: `item${n + 1}`,
      kind: 'row',
      name: 'Item',
      slot: {},
      style: {
        base: { align: 'center', gap: 8, padding: [v.item.py, 8, v.item.py, v.item.pl], radius: v.item.radius, cursor: 'default', ...(v.item.minH ? { minHeight: px(v.item.minH) } : {}) },
        phone: { direction: 'row' },
        when: [{ state: 'cbx', is: 'on', decl: { bg: c('accent'), color: c('accent-foreground') } }],
      } as never,
      children: [
        text(`item${n + 1}t`, 'Label', label, { width: 'fill' }),
        { id: `item${n + 1}c`, kind: 'shape', name: 'Check', slot: {}, props: { geometry: { type: 'path', d: 'M20 6 9 17l-5-5', view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 } }, style: { base: { width: px(16), height: px(16), minWidth: px(16), opacity: 0 } } } as never,
      ],
    })
    const options: Node = {
      id: 'options',
      kind: 'column',
      name: 'Options',
      slot: {},
      style: { base: { padding: 4, maxHeight: px(252), overflow: 'scroll-y' } },
      children: [text('empty', 'Empty', popup ? 'No framework found.' : 'No items found.', { textAlign: 'center', padding: [8, 0, 8, 0], color: c('muted-foreground'), hidden: true }), ...FRAMEWORKS.map(item)],
    }
    const list: Node = {
      id: 'list',
      kind: 'column',
      name: 'List',
      slot: {},
      props: { layer: 'popover-auto' },
      style: {
        base: { ...at.base, width: px(v.width), padding: 0, gap: 0, radius: v.popup.radius, bg: c('popover'), color: c('popover-foreground'), overflow: 'clip', shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: ring.light }, { style: `shadcn-shadow-${v.popup.shadow}` }], transition: { what: 'all', ms: 100, ease: 'ease', opening: true } },
        ...(ring.dark ? { dark: { shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: ring.dark }, { style: `shadcn-shadow-${v.popup.shadow}` }] } } : {}),
        open: at.open,
      } as never,
      children: popup ? [search, options] : [options],
    }
    const settings = o.auto ? { auto: true } : undefined
    return { id: 'root', kind: 'island', name: 'Combobox', slot: {}, props: { island: 'shadcn-combobox', ...(settings ? { settings } : {}) }, state: [{ name: 'cbx', values: ['off', 'on'], initial: 'off' }], style: { base: { width: 'fill' } }, children: [box, list] } as never
  }

  const look = (id: string, name: string, t: Node) => ({ id, name, tree: t })
  return {
    id: 'shadcn.combobox',
    version: 1,
    name: 'Combobox',
    category: 'navigation',
    guide:
      'A choice from a list, typed to filter. Looks: default (typed in), popup (a button, search inside), clear, auto-highlight, disabled, invalid. The options are the item rows. It posts no form value: use shadcn.native-select for a form. Site only; uses the kit’s script, without it the list opens and chooses nothing.',
    looks: [
      look('default', 'Default', tree(false)),
      look('popup', 'Popup', tree(true)),
      look('clear', 'Clear', tree(false, { clear: true })),
      look('auto-highlight', 'Auto highlight', tree(false, { auto: true })),
      look('disabled', 'Disabled', tree(false, { disabled: true })),
      look('invalid', 'Invalid', tree(false, { invalid: true })),
    ],
    settings: [
      { key: 'empty', label: 'No results', type: 'text', actions: [{ do: 'set', path: 'empty.props.runs' }] },
    ],
  }
}

export const combobox: BlockDef = comboboxKit('new-york')
