import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { tooltipValues } from '../styles/tooltip.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { place, placementId, type Side } from './popup.ts'
const px = (n: number) => ({ n, unit: 'px' as const })

// shadcn.tooltip: shadcn v4 tooltip.tsx at c666d3cf in the style's numbers (styles/tooltip.ts), with the docs demo's trigger (an outline button) and its text. A state panel (see popup.ts): a `hover` trigger on the wrapper shows the tooltip while the pointer or focus is on the trigger, and hides it when both leave (core's states runtime, no delay: shadcn's provider has delay 0).
// The arrow is a 10 px square rotated 45 degrees with 2 px corners (`size-2.5 rotate-45 rounded-[2px]`), 2 px inside the tooltip's edge, as core's `rotate` draws it. A tooltip is always centred on its trigger.
// Looks: `default` (above) and bottom, left, right.
const SIDE_LOOKS: Side[] = ['top', 'bottom', 'left', 'right']
export function tooltipKit(style: StyleName): BlockDef {
  const v = tooltipValues[style]
  const { styleOf } = buttonKit(style)
  const tree = (side: Side): Node => {
    const at = place(side, 'center', v.offset, true)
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
    }[side] as { inset: NonNullable<ReturnType<typeof place>['base']['inset']>; margin: [number, number, number, number] }
    return {
      id: 'root',
      kind: 'column',
      name: 'Tooltip',
      slot: {},
      state: [{ name: 'shown', values: 'on-off', initial: 'off' }],
      style: { base: { position: 'relative', width: 'fit' } },
      on: [{ on: 'hover', do: { set: 'shown', to: 'on' } }],
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Hover' }, style: styleOf('outline') },
        {
          // the placed box is transparent, the gap to the trigger is its padding (the pointer crosses it over the hovered panel), and it carries the opening
          id: 'panel',
          kind: 'column',
          name: 'Content',
          slot: {},
          style: {
            // the shrink-to-fit width needs room (an absolute box is measured against the space its insets leave, and at 100% of a trigger's narrow box that is none): a second inset (`right: -400px`) opposite the first, or on the left side, which hangs from `right: 100%`, a margin of -400 px on its start (it does not move a box placed by its right edge). The box is still as big as its text, so it blocks no pointer, and the bubble wraps at 320 px (`max-w-xs`)
            base: { ...at.base, ...(side === 'left' ? { margin: [0, 0, 0, -400] as [number, number, number, number] } : { inset: { ...at.base.inset, right: px(-400) } }), width: 'fit', transition: { what: 'all', ms: v.ms, ease: 'out', opening: true } },
            when: [{ state: 'shown', is: 'on', decl: at.shown }],
          },
          children: [
            {
              id: 'bubble',
              kind: 'row',
              name: 'Bubble',
              slot: {},
              style: { base: { position: 'relative', width: 'fit', maxWidth: px(320), padding: [6, 12, 6, 12], radius: v.radius, bg: c('foreground'), color: c('background'), size: 12, lineHeight: 16 / 12 } },
              children: [
                { id: 'text', kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs: [{ text: 'Add to library' }] }, style: { base: { margin: 0 } } },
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
        },
      ],
    }
  }
  const t = (id: string, label: string, path: string): Setting => ({ key: id, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.tooltip',
    version: 1,
    name: 'Tooltip',
    category: 'containers',
    guide:
      "An outline button that shows a small dark tooltip with an arrow while the pointer or focus is on it. A state panel: core's hover trigger shows it and hides it again, with no delay, flip or shift; Escape does not close it, and a screen reader is not given the text as the trigger's description. Looks: default (above) and bottom, left, right. Settings: label, text, state (closed or open). Site only: the opening transition.",
    looks: SIDE_LOOKS.map((side) => ({ id: placementId(side, 'center', ['top', 'center']) === 'default' ? 'default' : side, name: side === 'top' ? 'Default' : side[0].toUpperCase() + side.slice(1), tree: tree(side) })),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
      t('text', 'Text', 'text.props.runs'),
      { key: 'state', label: 'At first', type: 'select', options: [{ label: 'Closed', value: 'off' }, { label: 'Open', value: 'on' }], actions: [{ do: 'set', path: '$root.state.0.initial' }] },
    ],
  }
}

export const tooltipBlock: BlockDef = tooltipKit('new-york')
