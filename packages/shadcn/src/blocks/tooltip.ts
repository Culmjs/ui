import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { tooltipValues } from '../styles/tooltip.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { anchoredPlace, placementId, type Decl, type Side } from './popup.ts'
const px = (n: number) => ({ n, unit: 'px' as const })

// shadcn.tooltip: shadcn v4 tooltip.tsx at c666d3cf in the style's numbers (styles/tooltip.ts), with the docs demo's trigger (an outline button) and its text.
// The tooltip is core's anchored manual popover opened on hover (beta.10: `props.openOn: "hover"` and `command: 'show-popover'` on the trigger, `layer: 'popover-manual'`, `anchor`): the browser places it against the trigger and flips it at the window's edge; core opens it when the pointer rests on the trigger for 150 ms (shadcn's provider has delay 0: gap tooltip-delay) or the keyboard focus comes to it, closes it 300 ms after the pointer or the focus has left, and at Escape or a press elsewhere; a screen reader gets its words as the trigger's description (`aria-describedby`).
// The bubble is the layer itself, at most 320 px wide (Base's `max-w-xs`, Nova and Rhea; New York's source has no limit and says `text-balance`, its live page ran a long text to 1,202 px on a 390 px window, so the kit keeps 320 there too): the limit is on its words, 320 less the 12 px padding either side, because a `centreMaxWidth` site writes `align-self:center` on a max-width column and an anchored layer then leaves its trigger (centred-site.spec). The arrow is a 10 px square rotated 45 degrees with 2 px corners (`size-2.5 rotate-45 rounded-[2px]`), 2 px inside the bubble's edge, as core's `rotate` draws it. When the browser flips the tooltip the arrow stays on the authored side (gap tooltip-arrow-flip). A tooltip is always centred on its trigger.
// Looks: `default` (above) and bottom, left, right.
const SIDE_LOOKS: Side[] = ['top', 'bottom', 'left', 'right']
export function tooltipKit(style: StyleName): BlockDef {
  const v = tooltipValues[style]
  const { styleOf } = buttonKit(style)
  const tree = (side: Side): Node => {
    const at = anchoredPlace(side, 'center', v.offset)
    // the arrow's centre is 2 px inside the edge that faces the trigger, on the tooltip's middle; its 10 px box is centred there by the margin
    const inside = side === 'left' || side === 'right' ? v.inside : 2
    // rhea's `translate-x-[-1.5px]`: a half pixel is not a margin (snapped), so it is a move towards the bubble
    const nudge = v.nudge && (side === 'left' || side === 'right') ? { x: { n: side === 'left' ? -v.nudge : v.nudge, unit: 'px' as const }, y: { n: 0, unit: 'px' as const } } : undefined
    const at50 = { n: 50, unit: '%' as const }
    const pct = (n: number) => ({ n, unit: '%' as const })
    const zero = { n: 0, unit: 'px' as const }
    const edge = {
      top: { inset: { left: at50, top: pct(100) }, margin: [-5 - inside, 0, 0, -5] },
      bottom: { inset: { left: at50, top: zero }, margin: [-5 + inside, 0, 0, -5] },
      left: { inset: { left: pct(100), top: at50 }, margin: [-5, 0, 0, -5 - inside] },
      right: { inset: { left: zero, top: at50 }, margin: [-5, 0, 0, -5 + inside] },
    }[side] as { inset: NonNullable<Decl['inset']>; margin: [number, number, number, number] }
    return {
      id: 'root',
      kind: 'column',
      name: 'Tooltip',
      slot: {},
      style: { base: { width: 'fit' } },
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Hover', command: 'show-popover', opens: 'panel', openOn: 'hover' }, style: styleOf('outline') },
        {
          id: 'panel',
          kind: 'column',
          name: 'Content',
          slot: {},
          props: { layer: 'popover-manual' },
          style: {
            base: {
              ...at.base,
              width: 'fit',
              overflow: 'visible',
              padding: [6, 12, 6, 12],
              radius: v.radius,
              bg: c('foreground'),
              color: c('background'),
              size: 12,
              lineHeight: 16 / 12,
              transition: { what: 'all', ms: v.ms, ease: 'ease', opening: true },
            },
            open: at.open,
          },
          children: [
            { id: 'text', kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs: [{ text: 'Add to library' }] }, style: { base: { margin: 0, maxWidth: px(296) } } },
            {
              id: 'arrow',
              kind: 'column',
              name: 'Arrow',
              slot: {},
              style: { base: { position: 'absolute', z: 50, inset: edge.inset, margin: edge.margin, width: { n: 10, unit: 'px' }, height: { n: 10, unit: 'px' }, radius: 2, bg: c('foreground'), rotate: 45, ...(nudge ? { move: nudge } : {}) } },
            },
          ],
        },
      ],
    }
  }
  const t = (id: string, label: string, path: string): Setting => ({ key: id, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.tooltip',
    version: 2,
    name: 'Tooltip',
    category: 'containers',
    guide:
      "An outline button with a small dark tooltip: core's anchored manual popover opened on hover (a 150 ms rest or focus; closes 300 ms after leaving or on Escape; a click does not close it). The button cannot also be a link or open a dialog or menu. Wraps at 320 px. In a header use the look bottom (above flips there and the arrow then points away); in a row of buttons use above or below, side looks cover the next button. Looks: default (above), bottom, left, right. Settings: label, text. Site only.",
    looks: SIDE_LOOKS.map((side) => ({ id: placementId(side, 'center', ['top', 'center']) === 'default' ? 'default' : side, name: side === 'top' ? 'Default' : side[0].toUpperCase() + side.slice(1), tree: tree(side) })),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
      t('text', 'Text', 'text.props.runs'),
    ],
  }
}

export const tooltipBlock: BlockDef = tooltipKit('new-york')
