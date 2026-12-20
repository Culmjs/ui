import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { popoverValues } from '../styles/popover.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { ALIGNS, anchoredPlace, expandedFill, placementId, shadowOf, SIDES, type Align, type Side } from './popup.ts'

// shadcn.popover: shadcn v4 popover.tsx at c666d3cf in the style's numbers (styles/popover.ts), with the docs demo's trigger (an outline button) and the content's header (title and description).
// The panel is core's anchored popover layer (beta10 Task 1.34: `layer: 'popover-auto'` and `anchor`): the browser opens it against the trigger (a toggle-popover command), flips it at the window's edge, and closes it on Escape, on a click outside and on a second click, returning focus to the trigger. Opening another popover closes this one.
// Opening: opacity, scale and a slide of 8 px from the trigger's side, the transition `opening`, 150 ms (100 ms in nova and rhea) on core's `ease` curve, which is the CSS ease shadcn's animate-in classes play on (gap dialog-ease-curve is closed here). It closes the way it opened, sliding back, where shadcn's exit only fades and zooms (gap popup-exit-slide); a flipped panel still slides from its authored side (gap popup-flip-slide).
// Looks: `default` is the panel below the trigger, aligned to its start (Radix's default is the centre: with no flip or shift a centred 288 px panel leaves a narrow screen); `<side>-<align>` for the other eleven.
export function popoverKit(style: StyleName): BlockDef {
  const v = popoverValues[style]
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
      name: 'Popover',
      slot: {},
      style: { base: { position: 'relative', width: 'fit' } },
      children: [
        { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Popover', command: 'toggle-popover', opens: 'panel' }, style: { ...styleOf('outline'), ...expandedFill(style) } },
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
      "An outline button that opens a panel with a title and a description: core's anchored popover. It opens at the button, flips at the window's edge, and closes on Escape, a click outside or a second click, with focus back on the button; opening another closes it. Nothing moves focus into it and it has no dialog role. Nova and Rhea fill the button while it is open (core's expanded layer). Looks: default (below, start) and <side>-<align>. Settings: label, title, description. Site only.",
    looks: SIDES.flatMap((side) => ALIGNS.map((align) => ({ id: placementId(side, align), name: placementId(side, align) === 'default' ? 'Default' : `${side[0].toUpperCase()}${side.slice(1)} ${align}`, tree: tree(side, align) }))),
    settings: [
      t('label', 'Trigger label', 'trigger.props.label'),
      t('title', 'Title', 'title.props.runs'),
      t('description', 'Description', 'description.props.runs'),
    ],
  }
}

export const popoverBlock: BlockDef = popoverKit('new-york')
