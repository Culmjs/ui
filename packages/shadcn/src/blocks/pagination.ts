import type { BlockDef, Node } from '@culmjs/core'
import { TRANSPARENT, c } from '../palette.ts'
import { styleOf, variantLayers } from './button.ts'
import { dotsSquare } from './breadcrumb.ts'
import { chooseOf, paths } from './style.ts'

// shadcn.pagination: shadcn v4 (new-york) pagination.tsx at c666d3cf. Pagination is a `nav` (`mx-auto flex w-full justify-center`), PaginationContent a `ul` (`flex flex-row items-center gap-1`), each item an `li`.
// A PaginationLink is buttonVariants({ variant: isActive ? 'outline' : 'ghost', size: 'icon' }): the number buttons here are styleOf(variant, 'icon') with the 14 px label of `text-sm` (the icon size is 16 px because it holds an icon).
// PaginationPrevious and PaginationNext are size default with `gap-1 px-2.5 sm:pl-2.5`; the `has-[>svg]:px-3` of the size outranks `px-2.5` and `sm:pl-2.5`, so the padding is 12 px each side. The label is `hidden sm:block` (from 640 px).
// Their icon is 16 px (`size-4`) beside a 14 px label, which a beta.9 button cannot draw (its icon is 1em: gap has-[>svg], SOURCE.md): they are a row with the button's look (a ghost row: padding, radius, hover fill)
// holding the icon and the label, and a transparent link over the whole row (the pattern of shadcn.item's cover): the link draws the focus ring, the row the hover fill; the icon and the label take the row's colour.
const px = (n: number) => ({ n, unit: 'px' as const })
const T = { size: 14, lineHeight: 20 / 14 }
const phoneRow = { phone: { direction: 'row' as const } }

const li = (id: string, children: Node[], style: NonNullable<Node['style']> = { base: { align: 'center' }, ...phoneRow }): Node => ({ id, kind: 'row', name: 'Item', slot: {}, style, children })

/** A page number: the exact icon-size button of `variant`, its label at text-sm (the icon size's own 16 px is for an svg). Linked to the home page by default (a button with no link has no href). */
export const numberStyle = (variant: string): NonNullable<Node['style']> => {
  const style = styleOf(variant, 'icon')
  style.base = { ...style.base, ...T }
  return style
}
const page = (n: number, active: boolean): Node => ({
  id: `n${n}`,
  kind: 'button',
  name: `Page ${n}`,
  slot: {},
  props: { label: String(n), link: { page: '/' } },
  style: numberStyle(active ? 'outline' : 'ghost'),
})

// the link over a Previous/Next row: its label is its accessible name, drawn transparent; the ring is the ghost button's (ring-ring/50, 3 px)
const cover = (id: string, label: string): Node => ({
  id,
  kind: 'button',
  name: 'Link',
  slot: {},
  props: { label, link: { page: '/' }, icon: 'chevron-right', iconOnly: true },
  style: {
    base: { position: 'absolute', inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, radius: 8, color: TRANSPARENT },
    focus: { shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] },
  },
})

const chevron = (id: string, name: string): Node => ({ id, kind: 'icon', name: 'Chevron', slot: {}, props: { name }, style: { base: { size: 16 } } })
const word = (id: string, words: string): Node => ({ id, kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { ...T, weight: 500 }, phone: { hidden: true } } })

// the ghost button: color foreground, hover fill accent; here on a row, so the colour reaches the icon and the label
const step = (id: string, parts: Node[]): Node =>
  li(id, parts, {
    base: { position: 'relative', align: 'center', gap: 4, minHeight: px(36), padding: [8, 12, 8, 12], radius: 8, weight: 500, nowrap: true, ...T, ...variantLayers('ghost').base },
    hover: { ...variantLayers('ghost').hover },
    phone: { direction: 'row' },
  })
const previous = (): Node => step('pv', [chevron('pvi', 'chevron-left'), word('pvw', 'Previous'), cover('pvc', 'Go to previous page')])
const next = (): Node => step('nx', [word('nxw', 'Next'), chevron('nxi', 'chevron-right'), cover('nxc', 'Go to next page')])
// PaginationEllipsis: `flex size-9 items-center justify-center` round lucide's more-horizontal at size-4, in the text colour
const ellipsis = (): Node => li('el', [dotsSquare('eli', c('foreground'))])

const nav = (children: Node[]): Node => ({
  id: 'root',
  kind: 'row',
  name: 'Pagination',
  slot: {},
  props: { as: 'nav' },
  style: { base: { width: 'fill', justify: 'center' }, ...phoneRow },
  children: [{ id: 'list', kind: 'list', name: 'Pages', slot: {}, props: { marker: 'none' }, style: { base: { direction: 'row', align: 'center', gap: 4 }, phone: { direction: 'row' } }, children }],
})

const numbers = (): Node[] => [1, 2, 3].map((n) => li(`i${n}`, [page(n, n === 2)]))
const looks = {
  default: () => nav([previous(), ...numbers().slice(0, 3), ellipsis(), next()]),
  numbers: () => nav(numbers()),
}

// the active page: the outline button, the others ghost. A choose clears what every option writes first, so each option writes both variants' paths for all three.
const active = chooseOf(Object.fromEntries([1, 2, 3].map((a) => [String(a), Object.assign({}, ...[1, 2, 3].map((n) => paths(variantLayers(n === a ? 'outline' : 'ghost'), `n${n}`)))])))

export const paginationBlock: BlockDef = {
  id: 'shadcn.pagination',
  version: 1,
  name: 'Pagination',
  category: 'navigation',
  guide:
    'Page links as shadcn draws them. Looks: default (Previous, 1, 2, 3, ellipsis, Next) and numbers (1, 2, 3). Settings: label1 to label3 and link1 to link3 (the numbers), active (1, 2 or 3), previous and next (their words), previousName and nextName (what screen readers hear), previousLink and nextLink. A link is {url}, {page} or {email}. Safe in a surface: the profile needs the column, row, list, button, icon and text kinds (shape for the ellipsis) and shadcn.pagination in blocks.',
  looks: [
    { id: 'default', name: 'Default', tree: looks.default() },
    { id: 'numbers', name: 'Numbers', tree: looks.numbers() },
  ],
  settings: [
    ...[1, 2, 3].flatMap((n) => [
      { key: `label${n}`, label: `Label ${n}`, type: 'text' as const, actions: [{ do: 'set' as const, path: `n${n}.props.label` }] },
      { key: `link${n}`, label: `Link ${n}`, type: 'link' as const, actions: [{ do: 'set' as const, path: `n${n}.props.link` }] },
    ]),
    { key: 'active', label: 'Active page', type: 'select', options: [1, 2, 3].map((n) => ({ label: String(n), value: String(n) })), actions: [{ do: 'choose', options: active, default: '2' }] },
    { key: 'previous', label: 'Previous', type: 'text', actions: [{ do: 'set', path: 'pvw.props.runs' }] },
    { key: 'previousName', label: 'Previous link name', type: 'text', actions: [{ do: 'set', path: 'pvc.props.label' }] },
    { key: 'next', label: 'Next', type: 'text', actions: [{ do: 'set', path: 'nxw.props.runs' }] },
    { key: 'nextName', label: 'Next link name', type: 'text', actions: [{ do: 'set', path: 'nxc.props.label' }] },
    { key: 'previousLink', label: 'Previous link', type: 'link', actions: [{ do: 'set', path: 'pvc.props.link' }] },
    { key: 'nextLink', label: 'Next link', type: 'link', actions: [{ do: 'set', path: 'nxc.props.link' }] },
  ],
}
