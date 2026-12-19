import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { buttonKit } from './button.ts'
import type { ButtonVariant } from '../styles/button.ts'
import { paginationValues } from '../styles/pagination.ts'
import type { StyleName } from '../styles/index.ts'
import { dotsSquare } from './breadcrumb.ts'
import { chooseOf, paths } from './style.ts'

// shadcn.pagination: shadcn v4 (new-york) pagination.tsx at c666d3cf. Pagination is a `nav` (`mx-auto flex w-full justify-center`), PaginationContent a `ul` (`flex flex-row items-center gap-1`), each item an `li`.
// A PaginationLink is buttonVariants({ variant: isActive ? 'outline' : 'ghost', size: 'icon' }): the number buttons here are styleOf(variant, 'icon') with the 14 px label of `text-sm` (the icon size is 16 px because it holds an icon).
// PaginationPrevious and PaginationNext are size default with `gap-1 px-2.5 sm:pl-2.5`; the `has-[>svg]:px-3` of the size outranks `px-2.5` and `sm:pl-2.5`, so the padding is 12 px each side. The word is `hidden sm:block` (from 640 px).
// A button's icon is `1em` (14 px beside a 14 px word, not shadcn's 16 px: gap has-[>svg]), so each of them is two exact ghost buttons shown by layer. From the phone layer's edge up: a button with the word, padding 8 12 8 (12 + 16 + 4) and the
// 16 px chevron as a `shape` placed behind its label; on a phone: an `iconOnly` button with the chevron icon at size 16. A shape has no hover layer, so the chevron stays `foreground` where the word turns `accent-foreground` (gap pagination-chevron-hover).
// The style's numbers are in styles/pagination.ts; the links are that style's button (R6). The chevron's place and the padding are written from the button's own padding, so the word and the chevron sit where shadcn puts them whatever the button's height.
const px = (n: number) => ({ n, unit: 'px' as const })
const T = { size: 14, lineHeight: 20 / 14 }
const phoneRow = { phone: { direction: 'row' as const } }

const li = (id: string, children: Node[], style: NonNullable<Node['style']> = { base: { align: 'center' }, ...phoneRow }): Node => ({ id, kind: 'row', name: 'Item', slot: {}, style, children })

// lucide's chevron-left and -right with their round caps drawn as filled outlines, in a 24-unit view at 16 px; `x` is the chevron's place from the button's start edge
const LEFT = 'M15.7071 17.2929 L9.7071 11.2929 A1 1 0 0 0 8.2929 12.7071 L14.2929 18.7071 A1 1 0 0 0 15.7071 17.2929 Z M9.7071 12.7071 L15.7071 6.7071 A1 1 0 0 0 14.2929 5.2929 L8.2929 11.2929 A1 1 0 0 0 9.7071 12.7071 Z'
const RIGHT = 'M8.2929 17.2929 L14.2929 11.2929 A1 1 0 0 1 15.7071 12.7071 L9.7071 18.7071 A1 1 0 0 1 8.2929 17.2929 Z M14.2929 12.7071 L8.2929 6.7071 A1 1 0 0 1 9.7071 5.2929 L15.7071 11.2929 A1 1 0 0 1 14.2929 12.7071 Z'
// "Next" at 14 px / 500 is 30.7 px wide; the chevron after it is placed by that width (the word is not a setting)
const NEXT_WORD = 30.7

export type PaginationKit = { numberStyle: (variant: ButtonVariant) => NonNullable<Node['style']>; block: BlockDef }
export function paginationKit(style: StyleName): PaginationKit {
  const v = paginationValues[style]
  const { styleOf, variants } = buttonKit(style)
  const four = (s: NonNullable<Node['style']>) => s.base!.padding as [number, number, number, number]
  // the button's own box, for the chevron's place: its top and bottom padding (the size's py) and its height
  const heightOf = (s: NonNullable<Node['style']>) => (s.base!.height as { n: number }).n

  /** A page number: the exact icon-size button of `variant`, its label at text-sm (the icon size's own 16 px is for an svg). Linked to the home page by default (a button with no link has no href). */
  const numberStyle = (variant: ButtonVariant): NonNullable<Node['style']> => {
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

  /** A Previous or Next button: the exact ghost button with the padding the chevron's side and the word's side give, and the 16 px chevron as a shape behind its label; hidden on a phone, where the icon-only button below shows. */
  const wide = (id: string, words: string, side: 'left' | 'right'): Node => {
    const style = styleOf('ghost')
    const [top, , bottom] = four(style)
    const { near, far, gap } = v.edge
    const chevron = near + 16 + gap
    style.base = { ...style.base, padding: side === 'left' ? [top, far, bottom, chevron] : [top, chevron, bottom, far] }
    style[v.hideIn] = { hidden: true }
    // the chevron sits `near` from its edge; Next's is after the word, from the start edge
    const x = side === 'left' ? near : far + NEXT_WORD + gap
    // a placement is measured from inside the button's border (nova and rhea draw a 1 px transparent one), so the height the chevron is centred in is the height less the border's two sides
    const edge = (style.base!.border as { width: number } | undefined)?.width ?? 0
    const y = (heightOf(style) - 16) / 2 - edge
    return {
      id,
      kind: 'button',
      name: words,
      slot: {},
      props: { label: words, link: { page: '/' } },
      style,
      children: [{ id: `${id}s`, kind: 'shape', name: 'Chevron', slot: {}, placement: { mode: 'behind', x, y }, props: { geometry: { type: 'path', d: side === 'left' ? LEFT : RIGHT, view: [24, 24] }, fill: c('foreground') }, style: { base: { width: px(16), height: px(16) } } }],
    }
  }
  /** The phone's button: the exact ghost button with only the 16 px chevron (padding `near` and `far`); hidden above the phone layer. Its label is its accessible name, shadcn's aria-label. */
  const narrow = (id: string, words: string, icon: string, side: 'left' | 'right'): Node => {
    const style = styleOf('ghost')
    const { near, far } = v.edge
    style.base = { ...style.base, padding: side === 'left' ? [0, far, 0, near] : [0, near, 0, far], size: 16, hidden: true }
    style[v.hideIn] = { hidden: false }
    return { id, kind: 'button', name: words, slot: {}, props: { label: words, link: { page: '/' }, icon, iconOnly: true }, style }
  }
  const previous = (): Node => li('pv', [wide('pvd', 'Previous', 'left'), narrow('pvm', 'Go to previous page', 'chevron-left', 'left')])
  const next = (): Node => li('nx', [wide('nxd', 'Next', 'right'), narrow('nxm', 'Go to next page', 'chevron-right', 'right')])
  // PaginationEllipsis: `flex size-9 items-center justify-center` (size-8 in nova and rhea) round lucide's more-horizontal at size-4, in the text colour
  const ellipsis = (): Node => {
    const dots = dotsSquare('eli', c('foreground'))
    if (v.ellipsis !== 36) Object.assign(dots.style!.base!, { width: px(v.ellipsis), minWidth: px(v.ellipsis), height: px(v.ellipsis) })
    return li('el', [dots])
  }

  const nav = (children: Node[]): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Pagination',
    slot: {},
    props: { as: 'nav' },
    style: { base: { width: 'fill', justify: 'center' }, ...phoneRow },
    children: [{ id: 'list', kind: 'list', name: 'Pages', slot: {}, props: { marker: 'none' }, style: { base: { direction: 'row', align: 'center', gap: v.gap }, phone: { direction: 'row' } }, children }],
  })

  const numbers = (): Node[] => [1, 2, 3].map((n) => li(`i${n}`, [page(n, n === 2)]))
  const looks = {
    default: () => nav([previous(), ...numbers().slice(0, 3), ellipsis(), next()]),
    numbers: () => nav(numbers()),
  }

  // the active page: the outline button, the others ghost. A choose clears what every option writes first, so each option writes both variants' paths for all three.
  const active = chooseOf(Object.fromEntries([1, 2, 3].map((a) => [String(a), Object.assign({}, ...[1, 2, 3].map((n) => paths(variants[n === a ? 'outline' : 'ghost'], `n${n}`)))])))

  const block: BlockDef = {
    id: 'shadcn.pagination',
    version: 2,
    name: 'Pagination',
    category: 'navigation',
    guide:
      'Page links as shadcn draws them. Looks: default (Previous, 1, 2, 3, ellipsis, Next) and numbers (1, 2, 3). Settings: label1 to label3 and link1 to link3 (the numbers), active (1, 2 or 3); previousLink and nextLink (default look only). Previous and Next read as in shadcn. A link is {url}, {page} or {email}. Safe in a surface: the profile needs the row, list and button kinds (shape for the ellipsis and the chevrons) and shadcn.pagination in blocks.',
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
      { key: 'previousLink', label: 'Previous link', type: 'link', actions: [{ do: 'set', path: ['pvd.props.link', 'pvm.props.link'] }] },
      { key: 'nextLink', label: 'Next link', type: 'link', actions: [{ do: 'set', path: ['nxd.props.link', 'nxm.props.link'] }] },
    ],
  }
  return { numberStyle, block }
}

const newYork = paginationKit('new-york')
/** The New York page number's style (exported for the callers that draw a page link). */
export const numberStyle = newYork.numberStyle
export const paginationBlock: BlockDef = newYork.block
