import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { itemKit } from './item.ts'
import { itemGroupValues } from '../styles/item-group.ts'
import type { StyleName } from '../styles/index.ts'
import { chooseOf, labels, paths } from './style.ts'

// shadcn's ItemGroup (`group/item-group flex flex-col`, role list) and ItemSeparator (new-york: the Separator with `my-0`, a 1 px rule in the border colour; nova and rhea `my-2`; the numbers are the style's, styles/item-group.ts).
// Each item is shadcn.item's icon look without its header, footer and link, in the style's item (itemKit); its ids are prefixed i1, i2, i3 (i1media, i1title, ...).
// nova and rhea space the items `gap-4`, and `gap-2.5` once any item is size sm (`has-data-[size=sm]`): the size setting writes the group's gap as well (new-york has none: its choose options stay as they were).
const prefixed = (n: Node, p: string): Node => ({ ...n, id: `${p}${n.id}`, children: n.children?.map((k) => prefixed(k, p)) })

export function itemGroupKit(style: StyleName): { block: BlockDef } {
  const { item, media, sizes, sizeNodes, variants } = itemKit(style)
  const v = itemGroupValues[style]
  const member = (p: string): Node => {
    const root = prefixed(item(media.icon()), p)
    root.id = p
    root.children = root.children!.filter((k) => !/(header|footer|cover)$/.test(k.id))
    return root
  }
  const m = v.separatorMargin
  const rule = (id: string): Node => ({
    id,
    kind: 'box',
    name: 'Separator',
    slot: {},
    style: { base: { bg: c('border'), width: 'fill', height: { n: 1, unit: 'px' }, ...(m ? { margin: [m, 0, m, 0] } : {}) } },
  })
  const group = (separated: boolean): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Item group',
    slot: {},
    ...(v.gap ? { style: { base: { gap: v.gap.default } } } : {}),
    children: ['i1', 'i2', 'i3'].flatMap((p, i) => (separated && i < 2 ? [member(p), rule(`sep${i + 1}`)] : [member(p)])),
  })
  const each = (l: Record<string, Record<string, unknown>>) =>
    Object.fromEntries(Object.entries(l).map(([k, w]) => [k, Object.assign({}, ...['i1', 'i2', 'i3'].map((p) => Object.fromEntries(Object.entries(w).map(([path, x]) => [path.startsWith('$root') ? path.replace('$root', p) : `${p}${path}`, x]))))]))
  // the group's own gap rides on the size options (they choose, and clearing and writing the path is the choose's job)
  const withGap = (o: Record<string, Record<string, unknown>>) =>
    v.gap ? Object.fromEntries(Object.entries(o).map(([k, w]) => [k, { ...w, '$root.style.base.gap': v.gap![k as 'default' | 'sm' | 'xs'] ?? v.gap!.default }])) : o

  const block: BlockDef = {
    id: 'shadcn.item-group',
    version: 4,
    name: 'Item group',
    category: 'content',
    guide: 'Three shadcn items stacked in a column; look separated puts a 1 px rule between them. Settings: variant (default, outline, muted) and size (default, sm) for all three. Edit the words on each item (i1title, i1description, i2title, ...). Safe in a surface: the profile needs the column, row, box, icon, text and button kinds and shadcn.item-group in blocks.',
    looks: [
      { id: 'default', name: 'Default', tree: group(false) },
      { id: 'separated', name: 'With separators', tree: group(true) },
    ],
    settings: [
      { key: 'variant', label: 'Variant', type: 'select', options: labels(variants), actions: [{ do: 'choose', options: chooseOf(each(Object.fromEntries(Object.entries(variants).map(([k, l]) => [k, paths(l)])))), default: 'default' }] },
      { key: 'size', label: 'Size', type: 'select', options: labels(sizes), actions: [{ do: 'choose', options: chooseOf(withGap(each(Object.fromEntries(Object.entries(sizes).map(([k, l]) => [k, { ...paths(l), ...Object.fromEntries(Object.entries(sizeNodes[k] ?? {}).filter(([path]) => !/^(image|media)\./.test(path))) }]))))), default: 'default' }] },
    ],
  }
  return { block }
}

export const itemGroupBlock: BlockDef = itemGroupKit('new-york').block
