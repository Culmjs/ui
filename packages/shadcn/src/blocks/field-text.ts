import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { chooseOf, labels, paths, type Layers } from './style.ts'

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

// FieldDescription's margin depends on where it sits: last:mt-0 (none), nth-last-2:-mt-1 (above a control), [[data-variant=legend]+&]:-mt-1.5 (under a legend).
const placements: Record<string, Layers> = {
  last: {},
  'above-control': { base: { margin: [-4, 0, 0, 0] } },
  'after-legend': { base: { margin: [-6, 0, 0, 0] } },
}

export const fieldText: BlockDef = {
  id: 'shadcn.field-text',
  version: 1,
  name: 'Field text',
  category: 'forms',
  guide:
    'The text parts of a Field, one look each: legend (16 px), legend-label (14 px), title, description (muted) and error (destructive). Setting text is the words; placement is the description\'s margin (last, above-control or after-legend). They are text nodes, not a legend or an alert region. Safe in a surface: the profile needs the text kind and shadcn.field-text in blocks.',
  looks: [
    part('legend', 'Legend', legendBase(16), 'Address'),
    part('legend-label', 'Legend (label)', legendBase(14), 'Address'),
    part('title', 'Title', titleBase, 'Notifications'),
    part('description', 'Description', descriptionBase, 'Choose how we reach you.'),
    part('error', 'Error', errorBase, 'Name is required.'),
  ],
  settings: [
    { key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: '$root.props.runs' }] },
    {
      key: 'placement',
      label: 'Description placement',
      type: 'select',
      options: labels(placements),
      actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(Object.entries(placements).map(([k, l]) => [k, paths(l)]))), default: 'last' }],
    },
  ],
}
