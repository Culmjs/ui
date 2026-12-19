import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { fieldTextValues } from '../styles/field-text.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.field-text: the text parts of shadcn v4 (new-york) field.tsx at c666d3cf, one look each. Every number is one of its Tailwind classes (mb-3 is 12, text-base 16 at line height 1.5, text-sm 14 at 20 px, leading-snug 1.375, leading-normal 1.5): Tailwind's text-sm brings its own 20 px line height, so a part with no leading class states 20 / 14.
// FieldLegend, FieldTitle, FieldDescription and FieldError are one `text` node. Core has no <legend> or role="alert", so a screen reader gets a paragraph (SOURCE.md, field-parts).
const part = (id: string, name: string, base: NonNullable<Node['style']>['base'], words: string): { id: string; name: string; tree: Node } => ({
  id,
  name,
  tree: { id: 'root', kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base } },
})

/** FieldLegend (variant legend, text-base) and its label variant (text-sm): mb-3 font-medium. */
export const legendBase = (size: number) => ({ size, weight: 500, lineHeight: size === 16 ? 1.5 : 20 / 14, margin: [0, 0, 12, 0] as [number, number, number, number] })
export const titleBase = { size: 14, weight: 500, lineHeight: 1.375 }
export const descriptionBase = { size: 14, lineHeight: 1.5, color: c('muted-foreground') }
export const errorBase = { size: 14, lineHeight: 20 / 14, color: c('destructive') }

/** The text parts of a Field in a style. The legend's gap and the description's pull-up come from the style's table; the other numbers are the same in every style. */
export function fieldTextKit(style: StyleName): BlockDef {
  const v = fieldTextValues[style]
  const legend = (size: number) => ({ ...legendBase(size), margin: [0, 0, v.legendGap, 0] as [number, number, number, number] })
  return {
    id: 'shadcn.field-text',
    version: 1,
    name: 'Field text',
    category: 'forms',
    guide:
      'The text parts of a Field, one look each: legend (16 px), legend-label (14 px), title, description (muted; also above-control and after-legend, which pull it up 4 and 6 px as shadcn does), and error (destructive). Setting text is the words. They are text nodes, not a legend or an alert region. Safe in a surface: the profile needs the text kind and shadcn.field-text in blocks.',
    looks: [
      part('legend', 'Legend', legend(16), 'Address'),
      part('legend-label', 'Legend (label)', legend(14), 'Address'),
      part('title', 'Title', { ...titleBase, lineHeight: v.titleLine }, 'Notifications'),
      // FieldDescription's margin depends on where it sits: last:mt-0 (none), nth-last-2:-mt-1 (above a control), [[data-variant=legend]+&]:-mt-1.5 (under a legend)
      part('description', 'Description', descriptionBase, 'Choose how we reach you.'),
      part('description-above-control', 'Description (above a control)', { ...descriptionBase, margin: [-4, 0, 0, 0] }, 'Choose how we reach you.'),
      part('description-after-legend', 'Description (after a legend)', { ...descriptionBase, margin: [v.afterLegend, 0, 0, 0] }, 'Choose how we reach you.'),
      part('error', 'Error', errorBase, 'Name is required.'),
    ],
    settings: [{ key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: '$root.props.runs' }] }],
  }
}

export const fieldText: BlockDef = fieldTextKit('new-york')
