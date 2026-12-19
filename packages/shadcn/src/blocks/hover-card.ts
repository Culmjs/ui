import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { hoverCardValues } from '../styles/hover-card.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { ALIGNS, place, placementId, shadowOf, SIDES, type Align, type Side } from './popup.ts'

// shadcn.hover-card: shadcn v4 hover-card.tsx at c666d3cf in the style's numbers (styles/hover-card.ts), with the docs demo's trigger (a link button) and its card (a name, a line of text and a muted date; the demo's avatar is an image of github.com: not drawn, gap hover-card-avatar).
// A state panel (see popup.ts): the wrapper holds the state `shown` and a `hover` trigger on it sets it, so the pointer entering the wrapper (the trigger or the card) or focus entering it opens the card, and leaving both closes it (core's states runtime). The card opens the way a popover does (opacity, scale, a slide of 8 px).
// Radix and Base wait 700 ms (openDelay) and 300 ms (closeDelay): core's hover trigger has no delay (gap hover-card-delay). Looks: `default` (below, centred, as the demo draws it) and `<side>-<align>`.
const DEFAULT = ['bottom', 'center'] as const
export function hoverCardKit(style: StyleName): BlockDef {
  const v = hoverCardValues[style]
  const { styleOf } = buttonKit(style)
  const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })
  const tree = (side: Side, align: Align): Node => {
    const at = place(side, align, 4, true)
    const rg = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
    const ring = { x: 0, y: 0, blur: 0, spread: 1, color: rg.light }
    const darkOf = (shadow: any[]) => (rg.dark ? { dark: { shadow: [{ ...ring, color: rg.dark }, ...shadow] } } : {})
    const shadow = shadowOf(v.shadow)
    return {
      id: 'root',
      kind: 'column',
      name: 'Hover card',
      slot: {},
      state: [{ name: 'shown', values: 'on-off', initial: 'off' }],
      style: { base: { position: 'relative', width: 'fit' } },
      on: [{ on: 'hover', do: { set: 'shown', to: 'on' } }],
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: '@nextjs' }, style: styleOf('link') },
        {
          // the placed box: transparent, with the 4 px gap as its padding (so the pointer stays over the hovered panel on its way to the card), and it carries the opening
          id: 'panel',
          kind: 'column',
          name: 'Content',
          slot: {},
          style: {
            base: { ...at.base, width: 'fit', transition: { what: 'all', ms: v.ms, ease: 'out', opening: true } },
            when: [{ state: 'shown', is: 'on', decl: at.shown }],
          },
          children: [
            {
              id: 'card',
              kind: 'column',
              name: 'Card',
              slot: {},
              style: {
                base: {
                  width: { n: v.width, unit: 'px' },
                  padding: v.pad,
                  gap: v.gap,
                  radius: v.radius,
                  bg: c('popover'),
                  color: c('popover-foreground'),
                  ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow: [ring, ...shadow] }),
                },
                ...(v.edge === 'ring' ? darkOf(shadow) : {}),
              },
              children: [
                text('title', 'Name', 'h4', '@nextjs', { size: 14, lineHeight: 20 / 14, weight: 600, margin: 0 }),
                text('description', 'Description', 'p', 'The React Framework – created and maintained by @vercel.', { size: 14, lineHeight: 20 / 14, margin: 0 }),
                text('joined', 'Joined', 'p', 'Joined December 2021', { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), margin: 0 }),
              ],
            },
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
      "A link button that shows a card while the pointer or focus is on it or on the card. A state panel: core's hover trigger shows it under the link and hides it when both are left. No delay, flip or shift; Escape does not close it. A 4 px frame between the link and the card is part of the hovered panel, so the pointer can cross. Looks: default (below, centred) and <side>-<align>. Settings: label, title, description, joined, state (closed or open). Site only: the opening transition.",
    looks: SIDES.flatMap((side) => ALIGNS.map((align) => ({ id: placementId(side, align, DEFAULT), name: placementId(side, align, DEFAULT) === 'default' ? 'Default' : `${side[0].toUpperCase()}${side.slice(1)} ${align}`, tree: tree(side, align) }))),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
      t('title', 'Name', 'title.props.runs'),
      t('description', 'Description', 'description.props.runs'),
      t('joined', 'Joined', 'joined.props.runs'),
      { key: 'state', label: 'At first', type: 'select', options: [{ label: 'Closed', value: 'off' }, { label: 'Open', value: 'on' }], actions: [{ do: 'set', path: '$root.state.0.initial' }] },
    ],
  }
}

export const hoverCardBlock: BlockDef = hoverCardKit('new-york')
