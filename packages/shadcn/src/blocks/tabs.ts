import type { BlockDef, Color, Decl, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { tabsValues } from '../styles/tabs.ts'
import { chooseOf } from './style.ts'
import { iconShape, type IconName } from './icon-shape.ts'

// shadcn.tabs: shadcn v4 (new-york) tabs.tsx at c666d3cf, and Base's with the style's .cn-tabs* rules, built from the style's table (styles/tabs.ts).
// Core's tabs: the root holds the state `tab`, the list is a row or column with props.tabs 'list', each tab a button with props.tabs 'tab' that `set`s it (core writes role, aria-selected and the roving tabindex), each panel a node with props.tabs 'panel' hidden by its base layer and shown by one `when` layer.
// The tab's paint is one design for light and dark: a `when` layer is written after dark, hover and focus and there is no dark `when`, so the base and dark layers hold the ACTIVE look (bg-background, dark:bg-input/30 and dark:border-input) and a `when` layer for each of the other values makes a tab inactive (clear fill and border).
// Colour is the other way round (text-foreground/60, dark:text-muted-foreground are the inactive ones, text-foreground the active one: a `when` for the tab's own value). The active tab's `shadow-sm` is in the base layer and a `when` layer clears it, so an inactive tab that gets the keyboard focus draws no ring (core's tabs have a roving tabindex: the focused tab is the selected one; gap tabs-inactive-ring). The line variant's `after:` bar is a child shape (`ul`) shown by its own `when`.
const px = (n: number) => ({ n, unit: 'px' as const })
const ease = 'smooth' as const
export const TABS_LOOKS = ['default', 'line', 'vertical', 'vertical-line', 'icons', 'disabled'] as const
export type TabsLook = (typeof TABS_LOOKS)[number]
const SAMPLE: [string, string][] = [
  ['Account', 'Make changes to your account here.'],
  ['Password', 'Change your password here.'],
  ['Team', 'Invite the people you work with.'],
]
// shadcn's tabs-icons draws two tabs, Preview and Code, each with its icon
const ICON_SAMPLE: [string, string][] = [
  ['Preview', 'Preview what you have made here.'],
  ['Code', 'The code of what you have made is here.'],
]
// shadcn's tabs-disabled: Home, and a disabled Settings tab (the docs' list holds no panel; the block keeps the first panel)
const DISABLED_SAMPLE: [string, string][] = [
  ['Home', 'Make changes to your account here.'],
  ['Disabled', ''],
]
const ICONS: IconName[] = ['app-window', 'code']
const shadowSm = { style: 'shadcn-shadow-sm' }
const foreground60: Color = { style: 'shadcn-foreground', alpha: 0.6 }
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })

/** shadcn's `disabled:pointer-events-none disabled:opacity-50` tab: the tab's own box and text at half opacity with no fill, shadow, hover or focus, a row with a text. */
const disabledTab = (v: (typeof tabsValues)[StyleName], label: string, h: number): Node => ({
  id: 't2',
  kind: 'row',
  name: 'Tab 2 (disabled)',
  slot: {},
  style: {
    base: {
      align: 'center',
      justify: 'center',
      nowrap: true,
      height: px(h),
      padding: [v.tab.py, v.tab.px, v.tab.py, v.tab.px],
      radius: v.tab.radius,
      border: { width: 1, color: TRANSPARENT },
      color: foreground60,
      opacity: 0.5,
    },
    dark: { color: c('muted-foreground') },
  },
  children: [{ id: 't2l', kind: 'text', name: 'Disabled tab text', slot: {}, props: { level: 'p', runs: [{ text: label }] }, style: { base: { weight: 500, size: v.tab.font, lineHeight: v.tab.line / v.tab.font } } } as Node],
} as Node)

const tree = (style: StyleName, look: TabsLook): Node => {
  const v = tabsValues[style]
  const line = look === 'line' || look === 'vertical-line'
  const vertical = look === 'vertical' || look === 'vertical-line'
  const icons = look === 'icons'
  const tabH = vertical ? undefined : v.list.h - 2 * v.list.pad - 1
  const disabled = look === 'disabled'
  const ids = icons || disabled ? [1, 2] : [1, 2, 3]
  const sample = icons ? ICON_SAMPLE : disabled ? DISABLED_SAMPLE : SAMPLE
  // the tabs that can be selected: a disabled tab is a row with a text (core refuses a button that sets nothing), half opaque, not clickable and not focusable
  const live = disabled ? [1] : ids
  const tab = (i: number): Node => {
    if (disabled && i === 2) return disabledTab(v, sample[1][0], tabH ?? 0)
    const own = `t${i}`
    const others = live.filter((j) => j !== i).map((j) => `t${j}`)
    const shadowed = !line && v.tab.activeShadow
    const inactive: Decl = line ? {} : { bg: TRANSPARENT, borderColor: TRANSPARENT, ...(shadowed ? { shadow: [{ x: 0, y: 0, blur: 0, spread: 0, color: TRANSPARENT }] } : {}) }
    const hasIcon = icons && i <= ICONS.length
    // shadcn draws the indicator (`after:`) in every variant, opacity 0 outside the line one, and it reaches 5 px past the tab (4 px at the side of a vertical one): it is part of the tab's hover area, so it is drawn in every look
    const ul: Node[] = [{
          id: `ul${i}`, kind: 'shape', name: 'Indicator', slot: {},
          placement: vertical ? { mode: 'behind', x: -4, y: 0, from: 'end' } : { mode: 'behind', x: 0, y: (tabH ?? 0) - 2 + 5 - 2 },
          props: { geometry: { type: 'rect' }, fill: c('foreground') }, // no label: a labelled shape is read as part of the tab's name
          style: { base: { width: vertical ? px(2) : { n: 100, unit: '%' }, height: vertical ? { n: 100, unit: '%' } : px(2), opacity: 0, transition: { what: 'opacity', ms: 150, ease } }, ...(line ? { when: [{ state: 'tab', is: own, decl: { opacity: 1 } }] } : {}) },
        } as Node]
    // the icon is decoration beside the tab's words, as shadcn's svg is: no label
    const ic: Node[] = hasIcon ? [iconShape(`ic${i}`, ICONS[i - 1], v.tab.px, ((tabH ?? v.tab.line + 2 * v.tab.py + 2) - 16) / 2 - 1, 16)].map((n) => ({ ...n, props: { ...n.props, label: '' } }) as Node) : []
    const padLeft = v.tab.px + (vertical ? v.tab.pxVertical - v.tab.px : 0)
    return {
      id: own,
      kind: 'button',
      name: `Tab ${i}`,
      slot: {},
      props: { label: sample[i - 1][0], tabs: 'tab' },
      on: [{ on: 'click', do: { set: 'tab', to: own } }],
      style: {
        base: {
          ...(vertical ? { width: 'fill' as const, justify: 'start' as const } : { justify: 'center' as const }),
          align: 'center',
          nowrap: true,
          weight: 500,
          size: v.tab.font,
          lineHeight: v.tab.line / v.tab.font,
          gap: v.tab.gap,
          radius: v.tab.radius,
          ...(tabH === undefined ? {} : { height: px(tabH) }),
          padding: [v.tab.py, vertical ? v.tab.pxVertical : v.tab.px, v.tab.py, vertical ? v.tab.pxVertical : v.tab.px],
          border: { width: 1, color: TRANSPARENT },
          bg: line ? TRANSPARENT : c('background'),
          ...(shadowed ? { shadow: shadowSm } : {}),
          color: foreground60,
          transition: { what: v.tab.transition, ms: 150, ease },
        },
        hover: { color: c('foreground') },
        focus: { ...(v.tab.borderColours ? { borderColor: c('ring') } : {}), outline: { color: c('ring'), width: 1, offset: 0 }, shadow: shadowed ? [ring(v.tab.ring), shadowSm] : [ring(v.tab.ring)] },
        // shadcn's `dark:...data-active:border-transparent` beats the focus border in a dark line tab; the dark layer is written after focus, so it wins here too (a line tab is focused only while selected: the roving tabindex)
        dark: { color: c('muted-foreground'), ...(line ? (v.tab.borderColours ? { borderColor: TRANSPARENT } : {}) : { bg: c('input-30'), ...(v.tab.borderColours ? { borderColor: c('input') } : {}) }) },
        darkHover: { color: c('foreground') },
        when: [
          { state: 'tab', is: own, decl: { color: c('foreground') } },
          ...others.filter(() => !line).map((o) => ({ state: 'tab', is: o, decl: inactive })),
        ],
        ...(hasIcon ? { has: [{ child: 'shape', decl: { padding: [v.tab.py, v.tab.px, v.tab.py, padLeft + 16 + v.tab.gap] as [number, number, number, number] } }] } : {}),
      },
      children: [...ul, ...ic],
    } as Node
  }
  const panel = (i: number): Node => ({
    id: `p${i}`,
    kind: 'column',
    name: `Panel ${i}`,
    slot: vertical ? { grow: 1 } : {},
    props: { tabs: 'panel' },
    style: { base: { hidden: true }, when: [{ state: 'tab', is: `t${i}`, decl: { hidden: false } }] },
    children: [{ id: `x${i}`, kind: 'text', name: `Text ${i}`, slot: {}, props: { level: 'p', runs: [{ text: sample[i - 1][1] }] }, style: { base: { size: 14, lineHeight: 20 / 14 } } } as Node],
  })
  return {
    id: 'root',
    kind: vertical ? 'row' : 'column',
    name: 'Tabs',
    slot: {},
    state: [{ name: 'tab', values: ids.map((i) => `t${i}`), initial: 't1' }],
    // a row stacks its children on a phone unless told (the vertical tabs, and the horizontal list below)
    style: { base: { gap: v.gap }, ...(vertical ? { phone: { direction: 'row' as const } } : {}) },
    children: [
      {
        id: 'list',
        kind: vertical ? 'column' : 'row',
        name: 'List',
        slot: {},
        props: { tabs: 'list' },
        style: {
          base: {
            width: 'fit',
            ...(vertical ? { align: 'start' as const } : { align: 'center' as const, justify: 'center' as const, height: px(v.list.h) }),
            padding: v.list === undefined ? 0 : vertical ? v.list.padVertical : v.list.pad,
            radius: line ? 0 : v.list.radius,
            bg: line ? TRANSPARENT : c('muted'),
            color: c('muted-foreground'),
            ...(line ? { gap: v.list.lineGap } : {}),
          },
          ...(vertical ? {} : { phone: { direction: 'row' as const } }),
        },
        children: ids.map(tab),
      },
      ...live.map(panel),
    ],
  } as Node
}

export function tabsKit(style: StyleName): BlockDef {
  // settings are the block's, not the look's (and a `fn` setting would stop `allow` entries from applying): the icons and disabled looks hold two tabs, so a choice of tab 3 there selects none (the guide says so)
  const active = chooseOf(Object.fromEntries([1, 2, 3].map((i) => [`tab ${i}`, { '$root.state': [{ name: 'tab', values: [1, 2, 3].map((j) => `t${j}`), initial: `t${i}` }] }])))
  const text = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.tabs',
    version: 1,
    name: 'Tabs',
    category: 'navigation',
    guide: `Tabs as shadcn draws them: tabs and the panel of the selected one (core's states runtime, a script: site only). Looks: default, line, vertical, vertical-line, icons (two tabs) and disabled (one tab and a half-opaque one that cannot be chosen). Settings: label1-3, text1-3 and active (the tab selected at first). A look with fewer tabs ignores the labels and texts of the others ; tab 3 selects no tab there.`,
    looks: TABS_LOOKS.map((id) => ({ id, name: id, tree: tree(style, id) })),
    settings: [
      ...[1, 2, 3].map((i) => text(`label${i}`, `Tab ${i}`, `t${i}.props.label`)),
      ...[1, 2, 3].map((i) => text(`text${i}`, `Panel ${i}`, `x${i}.props.runs`)),
      { key: 'active', label: 'Selected tab', type: 'select', options: [1, 2, 3].map((i) => ({ label: `Tab ${i}`, value: `tab ${i}` })), actions: [{ do: 'choose', options: active, default: 'tab 1' }] },
    ],
  }
}
export const tabs: BlockDef = tabsKit('new-york')
