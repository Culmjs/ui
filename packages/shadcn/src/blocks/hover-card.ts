import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { hoverCardValues } from '../styles/hover-card.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { ALIGNS, anchoredPlace, placementId, shadowOf, SIDES, type Align, type Side } from './popup.ts'

// shadcn.hover-card: shadcn v4 hover-card.tsx at c666d3cf in the style's numbers (styles/hover-card.ts), with the docs demo's trigger (a link-variant button: `<HoverCardTrigger asChild><Button variant="link">`) and its card (a name, a line of text and a muted date; the demo's avatar is an image of github.com: not drawn, gap hover-card-avatar).
// The card is core's anchored popover layer opened on hover (beta.10: `props.openOn: "hover"` on the trigger, `layer: 'popover-auto'`, `anchor`): the browser places it against the trigger and flips it at the window's edge, core opens it when the pointer rests on the trigger for 150 ms or the keyboard focus comes to it, keeps it open while the pointer is on the trigger, on the card or crossing from one to the other, and closes it 300 ms after both are left; Escape closes it, a click on the trigger toggles it, a click outside closes it. The delays are core's and fixed (shadcn's: Radix 700 ms and 300 ms, Base 600 and 300, the docs' sides example 100 and 100: gap hover-card-delay).
// The card opens the way a popover does (opacity, scale, a slide of 8 px). Looks: `default` (below, centred, as the demo draws it) and `<side>-<align>`.
const DEFAULT = ['bottom', 'center'] as const
export function hoverCardKit(style: StyleName): BlockDef {
  const v = hoverCardValues[style]
  const { styleOf } = buttonKit(style)
  const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })
  const tree = (side: Side, align: Align): Node => {
    const at = anchoredPlace(side, align, 4)
    const rg = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
    const ring = { x: 0, y: 0, blur: 0, spread: 1, color: rg.light }
    const darkOf = (shadow: any[]) => (rg.dark ? { dark: { shadow: [{ ...ring, color: rg.dark }, ...shadow] } } : {})
    const shadow = shadowOf(v.shadow)
    return {
      id: 'root',
      kind: 'column',
      name: 'Hover card',
      slot: {},
      style: { base: { width: 'fit' } },
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: '@nextjs', command: 'toggle-popover', opens: 'panel', openOn: 'hover' }, style: styleOf('link') },
        {
          id: 'panel',
          kind: 'column',
          name: 'Content',
          slot: {},
          props: { layer: 'popover-auto' },
          style: {
            base: {
              ...at.base,
              width: { n: v.width, unit: 'px' },
              padding: v.pad,
              gap: v.gap,
              radius: v.radius,
              bg: c('popover'),
              color: c('popover-foreground'),
              ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow: [ring, ...shadow] }),
              transition: { what: 'all', ms: v.ms, ease: 'ease', opening: true },
            },
            ...(v.edge === 'ring' ? darkOf(shadow) : {}),
            open: at.open,
          },
          children: [
            text('title', 'Name', 'h4', '@nextjs', { size: 14, lineHeight: 20 / 14, weight: 600, margin: 0 }),
            text('description', 'Description', 'p', 'The React Framework – created and maintained by @vercel.', { size: 14, lineHeight: 20 / 14, margin: 0 }),
            text('joined', 'Joined', 'p', 'Joined December 2021', { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), margin: 0 }),
          ],
        },
      ],
    }
  }
  const t = (id: string, label: string, path: string): Setting => ({ key: id, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.hover-card',
    version: 1,
    name: 'Hover card',
    category: 'containers',
    guide:
      "A link-style button that opens a card while the pointer rests on it or focus is on it: core's anchored popover opened on hover. It opens after 150 ms, stays while the pointer is on the button or the card or crossing between them, closes 300 ms after both are left, flips at the window's edge and closes on Escape; a click toggles it. The button is no link (core refuses hover opening on one). Looks: default (below, centred), <side>-<align>. Settings: label, title, description, joined. Site only.",
    looks: SIDES.flatMap((side) => ALIGNS.map((align) => ({ id: placementId(side, align, DEFAULT), name: placementId(side, align, DEFAULT) === 'default' ? 'Default' : `${side[0].toUpperCase()}${side.slice(1)} ${align}`, tree: tree(side, align) }))),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
      t('title', 'Name', 'title.props.runs'),
      t('description', 'Description', 'description.props.runs'),
      t('joined', 'Joined', 'joined.props.runs'),
    ],
  }
}

export const hoverCardBlock: BlockDef = hoverCardKit('new-york')
