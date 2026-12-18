import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { styleOf, variantLayers, VARIANTS } from './button.ts'
import type { ButtonVariant } from '../styles/button.ts'
import { chooseOf, labels, paths } from './style.ts'

// shadcn.button-group: shadcn v4 (new-york) button-group.tsx at c666d3cf. ButtonGroup is `flex w-fit items-stretch`, `flex-col` when vertical; the buttons are shadcn.button's (R6), and the group
// squares the joined corners (`[&>*:not(:first-child)]:rounded-l-none`, `[&>*:not(:last-child)]:rounded-r-none`, `rounded-t-none` and `rounded-b-none` vertically) and drops the shared border
// (`border-l-0`, `border-t-0` vertically). A focused button is raised (`[&>*]:focus-visible:relative z-10`) so its ring is not covered by the next one.
// ButtonGroupSeparator is the Separator with `bg-input`, stretched along the group; ButtonGroupText is `rounded-md border bg-muted px-4 text-sm font-medium shadow-xs`.
// Looks are orientation x content: a setting cannot change the root's direction without touching every other look's.
// Not built: a group of groups (`has-[>[data-slot=button-group]]:gap-2`) and an input or select in a group (`[&>input]:flex-1`, the select trigger rules).
const R = 8
type Orientation = 'horizontal' | 'vertical'
type Part = 'button' | 'separator' | 'text'
type Radius = NonNullable<NonNullable<Node['style']>['base']>['radius']

// Corners are top-left, top-right, bottom-right, bottom-left. The first part keeps its start side round, the last its end side, the middle ones none.
const radiusOf = (o: Orientation, first: boolean, last: boolean): Radius => {
  if (first && last) return R
  if (o === 'horizontal') return first ? [R, 0, 0, R] : last ? [0, R, R, 0] : 0
  return first ? [R, R, 0, 0] : last ? [0, 0, R, R] : 0
}

const px = (n: number) => ({ n, unit: 'px' as const })

// A link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
const button = (id: string, o: Orientation, i: number, n: number, variant: ButtonVariant, label: string): Node => {
  const style = styleOf(variant)
  style.base!.radius = radiusOf(o, i === 0, i === n - 1)
  // items-stretch in a column: each button is as wide as the widest (a `fit` width would not stretch)
  if (o === 'vertical') style.base!.width = 'fill'
  if (i > 0) style.base![o === 'horizontal' ? 'borderLeft' : 'borderTop'] = { width: 0, color: c('border') }
  style.focus = { ...style.focus, position: 'relative', z: 10 }
  return { id, kind: 'button', name: `Button ${id.slice(1)}`, slot: {}, props: { label, link: { page: '/' } }, style }
}

const separator = (o: Orientation): Node => ({
  id: 'sep',
  kind: 'box',
  name: 'Separator',
  slot: {},
  style: { base: { bg: c('input'), ...(o === 'horizontal' ? { width: px(1) } : { height: px(1) }) } },
})

// ButtonGroupText: a bordered muted box, `flex items-center gap-2 px-4`, its words text-sm font-medium.
const textPart = (o: Orientation, i: number, n: number): Node => ({
  id: 't',
  kind: 'row',
  name: 'Text',
  slot: {},
  style: {
    base: { gap: 8, align: 'center', padding: [0, 16, 0, 16], bg: c('muted'), border: { width: 1, color: c('border') }, radius: radiusOf(o, i === 0, i === n - 1), shadow: { style: 'shadcn-shadow-xs' }, size: 14, lineHeight: 20 / 14, weight: 500 },
    phone: { direction: 'row' },
  },
  children: [{ id: 'tl', kind: 'text', name: 'Text label', slot: {}, props: { level: 'span', runs: [{ text: 'Page' }] }, style: { base: { size: 14, lineHeight: 20 / 14, weight: 500 } } }],
})

const group = (o: Orientation, parts: Part[], variant: ButtonVariant): Node => {
  let b = 0
  const kids = parts.map((p, i) => {
    if (p === 'separator') return separator(o)
    if (p === 'text') return textPart(o, i, parts.length)
    b++
    return button(`b${b}`, o, i, parts.length, variant, ['Archive', 'Report', 'Snooze'][b - 1])
  })
  const fixed = parts.includes('separator') ? ['Copy', 'Paste'] : parts.includes('text') ? ['Next'] : undefined
  if (fixed) kids.filter((k) => k.kind === 'button').forEach((k, i) => (k.props!.label = fixed[i]))
  return {
    id: 'root',
    kind: o === 'horizontal' ? 'row' : 'column',
    name: 'Button group',
    slot: {},
    // a row folds to a column on a phone unless a phone layer sets its direction
    style: { base: { gap: 0, width: 'fit' }, ...(o === 'horizontal' ? { phone: { direction: 'row' as const } } : {}) },
    children: kids,
  }
}

const settings = (i: number): NonNullable<BlockDef['settings']> => [
  { key: `label${i}`, label: `Label ${i}`, type: 'text', actions: [{ do: 'set', path: `b${i}.props.label` }] },
  { key: `link${i}`, label: `Link ${i}`, type: 'link', actions: [{ do: 'set', path: `b${i}.props.link` }] },
]

// The variant of every button of the group, one choose over b1 to b3 (a look without one of them skips it).
const each = (l: ReturnType<typeof variantLayers>) => Object.assign({}, ...['b1', 'b2', 'b3'].map((id) => paths(l, id)))

export const buttonGroup: BlockDef = {
  id: 'shadcn.button-group',
  version: 2,
  name: 'Button group',
  category: 'actions',
  guide:
    'Joined shadcn buttons. Looks: default (horizontal), vertical, separated, vertical-separated (a 1 px rule), text, vertical-text (words in a box). Settings label1..3, link1..3, text, variant. A link is {url}, {page} or {email}, never a bare string. Safe in a surface: the profile needs the row and button kinds (column, box, text per look) and shadcn.button-group in blocks. To give a button an action in a surface, first clear its link with setProps {link: null} (else surface.buttonAction).',
  looks: [
    { id: 'default', name: 'Horizontal', tree: group('horizontal', ['button', 'button', 'button'], 'outline') },
    { id: 'vertical', name: 'Vertical', tree: group('vertical', ['button', 'button', 'button'], 'outline') },
    { id: 'separated', name: 'With separator', tree: group('horizontal', ['button', 'separator', 'button'], 'secondary') },
    { id: 'vertical-separated', name: 'Vertical with separator', tree: group('vertical', ['button', 'separator', 'button'], 'secondary') },
    { id: 'text', name: 'With text', tree: group('horizontal', ['text', 'button'], 'outline') },
    { id: 'vertical-text', name: 'Vertical with text', tree: group('vertical', ['text', 'button'], 'outline') },
  ],
  settings: [
    ...[1, 2, 3].flatMap(settings),
    { key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: 'tl.props.runs' }] },
    { key: 'variant', label: 'Variant', type: 'select', options: labels(Object.fromEntries(VARIANTS.map((v) => [v, 1]))), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(VARIANTS.map((v) => [v, each(variantLayers(v))]))), default: 'outline' }] },
  ],
}
