import type { BlockDef, Node } from '@culmjs/core'
import { c, LINK_OUTLINE } from '../palette.ts'
import { markerValues } from '../styles/marker.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.marker: shadcn v4 (new-york) marker.tsx at c666d3cf. Every number is one of its Tailwind classes (min-h-4 is 16, gap-2 is 8, text-sm is 14 over 20, size-4 is 16, h-px is 1, pb-2 is 8, mr-1 and ml-1 are 4, underline-offset-3 is 3). Nova and Rhea (Base) carry the same classes.
// shadcn's `variant` (default, separator, border) is a look here: the separator draws two extra parts, which a setting cannot add. The `link` look is `asChild` with an <a>.
const phoneRow = { phone: { direction: 'row' as const } }

export function markerKit(style: StyleName): BlockDef {
  const v = markerValues[style]
  const minHeight = { n: v.minHeight, unit: 'px' as const }
  // MarkerContent: text-sm over 20, the colour of the marker.
  const label = (): Node => ({
    id: 'label',
    kind: 'text',
    name: 'Label',
    slot: {},
    props: { level: 'span', runs: [{ text: 'Today' }] },
    style: { base: { size: v.font, lineHeight: v.line / v.font } },
  })

  // Marker: relative flex min-h-4 w-full items-center gap-2 text-left text-sm text-muted-foreground.
  const marker = (children: Node[], extra: Record<string, unknown> = {}): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Marker',
    slot: {},
    style: { base: { minHeight, align: 'center', gap: v.gap, color: c('muted-foreground'), ...extra }, ...phoneRow },
    children,
  })

  // MarkerIcon: size-4 shrink-0. Its width is fixed, or a long label would shrink it on a phone (min-width is 0 on every node).
  const icon: Node = { id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'clock' }, style: { base: { size: v.icon, width: { n: v.icon, unit: 'px' }, minWidth: { n: v.icon, unit: 'px' } } } }

  // separator: before and after are 1 px lines, flex-1 min-w-0 with 4 px on the side next to the text, centred on the row. The label is flex-none between them.
  // A row has no flex-grow decl (a `fill` width is 100%, and the label would shrink), so the marker is a grid of 1fr, the label, 1fr; each line is in a row that centres it.
  const line = (id: string, side: 'before' | 'after'): Node => ({
    id: `${id}cell`,
    kind: 'row',
    name: id,
    slot: {},
    style: { base: { align: 'center', padding: side === 'before' ? [0, v.linePad, 0, 0] : [0, 0, 0, v.linePad] }, ...phoneRow },
    children: [{ id, kind: 'box', name: 'Line', slot: {}, style: { base: { width: 'fill', height: { n: 1, unit: 'px' }, bg: c('border') } } }],
  })
  const separator: Node = {
    id: 'root',
    kind: 'grid',
    name: 'Marker',
    slot: {},
    style: { base: { columns: [{ fr: 1 }, 'fit', { fr: 1 }], gap: v.gap, minHeight }, phone: { columns: [{ fr: 1 }, 'fit', { fr: 1 }] } },
    // a grid takes no text colour: the label holds it
    children: [line('before', 'before'), { ...label(), props: { level: 'span', runs: [{ text: 'New messages' }] }, style: { base: { size: v.font, lineHeight: v.line / v.font, color: c('muted-foreground') } } }, line('after', 'after')],
  }

  // `justify: start` is written because a `centreMaxWidth` site centres a button's words (centred-site.spec).
  // The <a> form: [a]:underline [a]:underline-offset-3 [a]:hover:text-foreground. A button compiles to an <a>; its link defaults to the home page (no link is an <a> with no href on a site).
  const link: Node = {
    id: 'link',
    kind: 'button',
    name: 'Marker link',
    slot: {},
    props: { label: 'Jump to latest', link: { page: '/' } },
    style: {
      base: { width: 'fill', minHeight, align: 'center', justify: 'start', gap: v.gap, size: v.font, lineHeight: v.line / v.font, color: c('muted-foreground'), underline: true, underlineOffset: v.underlineOffset },
      hover: { color: c('foreground') },
      focus: { outline: LINK_OUTLINE },
    },
  }

  // The block's root is a wrapper, so `linkLabel` and `link` write a node only this look has (a setting writing `$root.props.label` would reach a row).
  const linkLook: Node = { id: 'root', kind: 'row', name: 'Marker', slot: {}, style: { base: { width: 'fill' } }, children: [link] }

  return {
    id: 'shadcn.marker',
    version: 1,
    name: 'Marker',
    category: 'content',
    guide:
      'A labelled rule: a day divider or "New messages". Looks are shadcn\'s variants: default, with-icon (an icon before the label), separator (a line each side of the label; needs the grid kind), border (a line under it) and link (an <a>; settings link and linkLabel, label does not reach it). Safe in a surface: the profile needs the row and text kinds (icon, grid, button for those looks) and shadcn.marker in blocks.',
    looks: [
      { id: 'default', name: 'Default', tree: marker([label()]) },
      { id: 'with-icon', name: 'With icon', tree: marker([structuredClone(icon), label()]) },
      { id: 'separator', name: 'Separator', tree: separator },
      { id: 'border', name: 'Border', tree: marker([label()], { padding: [0, 0, v.borderPad, 0], borderBottom: { width: 1, color: c('border') } }) },
      { id: 'link', name: 'Link', tree: linkLook },
    ],
    settings: [
      { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] },
      // an icon name; the other looks skip it
      { key: 'icon', label: 'Icon', type: 'text', actions: [{ do: 'set', path: 'icon.props.name' }] },
      // the <a> label is a prop, not runs, and one setting cannot write both
      { key: 'linkLabel', label: 'Link label', type: 'text', actions: [{ do: 'set', path: 'link.props.label' }] },
      { key: 'link', label: 'Link', type: 'link', actions: [{ do: 'set', path: 'link.props.link' }] },
    ],
  }
}

export const markerBlock: BlockDef = markerKit('new-york')
