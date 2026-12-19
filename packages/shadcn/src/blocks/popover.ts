import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { popoverValues } from '../styles/popover.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { ALIGNS, expandedTrigger, place, placementId, shadowOf, SIDES, type Align, type Side } from './popup.ts'

// shadcn.popover: shadcn v4 popover.tsx at c666d3cf in the style's numbers (styles/popover.ts), with the docs demo's trigger (an outline button) and the content's header (title and description).
// The panel is a state panel (see popup.ts): the wrapper holds the state `shown`, the trigger toggles it, and the panel is hidden until the state is on. Core writes aria-expanded on the trigger; Escape closes it from inside the panel and returns focus to the trigger.
// Opening: opacity, scale and a slide of 8 px from the trigger's side, the transition `opening` (tw-animate-css's `animate-in fade-in-0 zoom-in-95 slide-in-from-*-2`), 150 ms (100 ms in nova and rhea) on core's `out`, where shadcn's is CSS `ease` (gap dialog-ease-curve). It closes the way it opened, sliding back, where shadcn's exit only fades and zooms (gap popup-exit-slide).
// Looks: `default` is the panel below the trigger, aligned to its start (Radix's default is the centre: with no flip or shift a centred 288 px panel leaves a narrow screen); `<side>-<align>` for the other eleven.
export function popoverKit(style: StyleName): BlockDef {
  const v = popoverValues[style]
  const { styleOf } = buttonKit(style)
  const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

  const tree = (side: Side, align: Align): Node => {
    const at = place(side, align, 4)
    const ring = { x: 0, y: 0, blur: 0, spread: 1, color: c('card-ring') }
    const shadow = shadowOf(v.shadow)
    return {
      id: 'root',
      kind: 'column',
      name: 'Popover',
      slot: {},
      state: [{ name: 'shown', values: 'on-off', initial: 'off' }],
      style: { base: { position: 'relative', width: 'fit' } },
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Popover' }, style: expandedTrigger(style, 'shown', styleOf('outline')), on: [{ on: 'click', do: { toggle: 'shown' } }] },
        {
          id: 'panel',
          kind: 'column',
          name: 'Content',
          slot: {},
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
              transition: { what: 'all', ms: v.ms, ease: 'out', opening: true },
            },
            when: [{ state: 'shown', is: 'on', decl: at.shown }],
          },
          children: [
            {
              id: 'header',
              kind: 'column',
              name: 'Header',
              slot: {},
              style: { base: { gap: v.headGap } },
              children: [
                text('title', 'Title', 'h2', 'Dimensions', { size: v.title.size, lineHeight: v.title.line / v.title.size, weight: 500, margin: 0 }),
                text('description', 'Description', 'p', 'Set the dimensions for the layer.', { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }),
              ],
            },
          ],
        },
      ],
    }
  }
  const t = (id: string, label: string, path: string): Setting => ({ key: id, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.popover',
    version: 1,
    name: 'Popover',
    category: 'containers',
    guide:
      "An outline button that opens a panel with a title and a description. A state panel: core's states runtime shows it under the button, and Escape closes it from inside. It has no outside-click close, flip or shift. Looks: default (below, start-aligned) and <side>-<align> (bottom, top, right or left; start, center or end). Settings: label, title, description, state (closed or open). Site only: the opening transition (surface.motion).",
    looks: SIDES.flatMap((side) => ALIGNS.map((align) => ({ id: placementId(side, align), name: placementId(side, align) === 'default' ? 'Default' : `${side[0].toUpperCase()}${side.slice(1)} ${align}`, tree: tree(side, align) }))),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
      t('title', 'Title', 'title.props.runs'),
      t('description', 'Description', 'description.props.runs'),
      { key: 'state', label: 'At first', type: 'select', options: [{ label: 'Closed', value: 'off' }, { label: 'Open', value: 'on' }], actions: [{ do: 'set', path: '$root.state.0.initial' }] },
    ],
  }
}

export const popoverBlock: BlockDef = popoverKit('new-york')
