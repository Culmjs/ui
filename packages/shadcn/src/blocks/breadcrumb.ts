import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, LINK_OUTLINE } from '../palette.ts'
import { breadcrumbValues } from '../styles/breadcrumb.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.breadcrumb: shadcn v4 (new-york) breadcrumb.tsx at c666d3cf. Every number is one of its Tailwind classes (text-sm is 14 over 20, gap-1.5 is 6, sm:gap-2.5 is 10, size-3.5 is 14, size-9 is 36, size-4 is 16).
// Breadcrumb is a `nav`; BreadcrumbList an `ol` (`flex flex-wrap items-center gap-1.5 text-sm break-words text-muted-foreground sm:gap-2.5`); each BreadcrumbItem, BreadcrumbSeparator and the ellipsis an `li`.
// Here: a row `nav` holding a list (core's `list` kind is the `ul`: no marker) whose children are rows, which core writes as `li`. A link is a button (an <a>): `transition-colors hover:text-foreground`.
// BreadcrumbPage is `font-normal text-foreground`, the open page (aria-current). BreadcrumbSeparator is a chevron-right of 14 px; BreadcrumbEllipsis `flex size-9 items-center justify-center` around lucide's more-horizontal at 16 px.
const px = (n: number) => ({ n, unit: 'px' as const })
const T = { size: 14, lineHeight: 20 / 14 }

// lucide's more-horizontal: three circles of radius 1 at x 5, 12 and 19, stroke 2, in a 24-unit view, drawn at size-4 (16 px).
const dots = 'M6 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z M20 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z'
/** The square of three dots (BreadcrumbEllipsis: `flex size-9 items-center justify-center` round a size-4 icon, 36 px in new-york and 20 px (`size-5`) in nova and rhea; PaginationEllipsis is always size-9), stroked in `color`. A fixed square: its height is `size`. */
export const dotsSquare = (id: string, color: Color, size = 36): Node => ({
  id,
  kind: 'row',
  name: 'Ellipsis',
  slot: {},
  style: { base: { width: px(size), minWidth: px(size), height: px(size), justify: 'center', align: 'center' }, phone: { direction: 'row' } },
  children: [{ id: 'dots', kind: 'shape', name: 'More', slot: {}, props: { geometry: { type: 'path', d: dots, view: [24, 24] }, fill: 'none', stroke: { color, width: 2 } as never, label: 'More' }, style: { base: { width: px(16), height: px(16) } } }],
})

export function breadcrumbKit(style: StyleName): BlockDef {
  const v = breadcrumbValues[style]

  // A list item: BreadcrumbItem is `inline-flex items-center` with the style's gap; it holds the link, the page, the separator's icon or the ellipsis.
  const li = (id: string, name: string, child: Node): Node => ({ id, kind: 'row', name, slot: {}, style: { base: { align: 'center', gap: v.itemGap }, phone: { direction: 'row' } }, children: [child] })

  const link = (id: string, label: string): Node => ({
    id: `${id}a`,
    kind: 'button',
    name: 'Link',
    slot: {},
    // a link defaults to the home page: a button with no link compiles to an <a> with no href on a site
    props: { label, link: { page: '/' } },
    style: { base: { ...T, color: c('muted-foreground'), transition: { what: 'colour', ms: 150, ease: 'smooth' } }, hover: { color: c('foreground') }, focus: { outline: LINK_OUTLINE } },
  })

  // The page is the open one: aria-current, and no underline (core underlines [aria-current=page]).
  const page = (label: string): Node => ({
    id: 'pga',
    kind: 'text',
    name: 'Page',
    slot: {},
    props: { level: 'span', current: true, runs: [{ text: label }] },
    style: { base: { ...T, weight: 400, color: c('foreground'), underline: false } },
  })

  const separator = (id: string): Node => li(id, 'Separator', { id: `${id}i`, kind: 'icon', name: 'Separator icon', slot: {}, props: { name: 'chevron-right' }, style: { base: { size: 14 } } })
  const ellipsis = (): Node => li('el', 'Ellipsis item', dotsSquare('eli', c('muted-foreground'), v.ellipsis))

  // `sm:gap-2.5` is 10 px from 640 px. New York writes the narrow gap in core's phone layer (up to 600 px): 10 px above 600 and 6 px at and below it (gap breadcrumb-sm-breakpoint), a tree that stays as it is.
  // Rhea writes it in the `sm` layer (up to 639 px, Tailwind's `sm:` exactly). Nova has no sm class: one gap.
  const list = (children: Node[]): Node => ({
    id: 'list',
    kind: 'list',
    name: 'Breadcrumb list',
    slot: {},
    props: { marker: 'none' },
    style: {
      base: { width: 'fill', direction: 'row', wrap: true, align: 'center', gap: v.gap, color: c('muted-foreground'), ...T },
      ...(v.gap === v.gapNarrow ? { phone: { direction: 'row' } } : v.narrow === 'phone' ? { phone: { gap: v.gapNarrow, direction: 'row' } } : { sm: { gap: v.gapNarrow }, phone: { direction: 'row' } }),
    },
    children,
  })

  const nav = (children: Node[]): Node => ({ id: 'root', kind: 'row', name: 'Breadcrumb', slot: {}, props: { as: 'nav' }, style: { base: {}, phone: { direction: 'row' } }, children: [list(children)] })

  const trail = {
    default: () => nav([li('l1', 'Item', link('l1', 'Home')), separator('s1'), li('l2', 'Item', link('l2', 'Components')), separator('s2'), li('pg', 'Page item', page('Breadcrumb'))]),
    ellipsis: () => nav([li('l1', 'Item', link('l1', 'Home')), separator('s1'), ellipsis(), separator('s2'), li('l2', 'Item', link('l2', 'Components')), separator('s3'), li('pg', 'Page item', page('Breadcrumb'))]),
  }

  return {
    id: 'shadcn.breadcrumb',
    version: 2,
    name: 'Breadcrumb',
    category: 'navigation',
    guide:
      'A trail of links with chevrons, ending at the open page. Looks: default (Home, Components, the page) and ellipsis (Home, an ellipsis, Components, the page). Settings: label1, label2 and link1, link2 (the links), page (the open page), separator (an icon name, chevron-right). A link is {url}, {page} or {email}. Safe in a surface: the profile needs the row, list, button, icon and text kinds (shape for the ellipsis) and shadcn.breadcrumb in blocks.',
    looks: [
      { id: 'default', name: 'Default', tree: trail.default() },
      { id: 'ellipsis', name: 'With ellipsis', tree: trail.ellipsis() },
    ],
    settings: [
      { key: 'label1', label: 'Label 1', type: 'text', actions: [{ do: 'set', path: 'l1a.props.label' }] },
      { key: 'link1', label: 'Link 1', type: 'link', actions: [{ do: 'set', path: 'l1a.props.link' }] },
      { key: 'label2', label: 'Label 2', type: 'text', actions: [{ do: 'set', path: 'l2a.props.label' }] },
      { key: 'link2', label: 'Link 2', type: 'link', actions: [{ do: 'set', path: 'l2a.props.link' }] },
      { key: 'page', label: 'Page', type: 'text', actions: [{ do: 'set', path: 'pga.props.runs' }] },
      { key: 'separator', label: 'Separator icon', type: 'text', actions: [{ do: 'set', path: ['s1i.props.name', 's2i.props.name', 's3i.props.name'] }] },
    ],
  }
}

export const breadcrumbBlock: BlockDef = breadcrumbKit('new-york')
