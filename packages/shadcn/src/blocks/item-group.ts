import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { item, media, sizes, variants } from './item.ts'
import { chooseOf, labels, paths } from './style.ts'

// shadcn's ItemGroup (`group/item-group flex flex-col`, role list) and ItemSeparator (the Separator with `my-0`: a 1 px rule in the border colour).
// Each item is shadcn.item's icon look without its header, footer and link; its ids are prefixed i1, i2, i3 (i1media, i1title, ...).
const prefixed = (n: Node, p: string): Node => ({ ...n, id: `${p}${n.id}`, children: n.children?.map((k) => prefixed(k, p)) })
const member = (p: string): Node => {
  const root = prefixed(item(media.icon()), p)
  root.id = p
  root.children = root.children!.filter((k) => !/(header|footer|cover)$/.test(k.id))
  return root
}
const rule = (id: string): Node => ({ id, kind: 'box', name: 'Separator', slot: {}, style: { base: { bg: c('border'), width: 'fill', height: { n: 1, unit: 'px' } } } })

const group = (separated: boolean): Node => ({
  id: 'root',
  kind: 'column',
  name: 'Item group',
  slot: {},
  children: ['i1', 'i2', 'i3'].flatMap((p, i) => (separated && i < 2 ? [member(p), rule(`sep${i + 1}`)] : [member(p)])),
})

const each = (l: Record<string, Record<string, unknown>>) => Object.fromEntries(Object.entries(l).map(([k, w]) => [k, Object.assign({}, ...['i1', 'i2', 'i3'].map((p) => Object.fromEntries(Object.entries(w).map(([path, v]) => [path.replace('$root', p), v]))))]))

export const itemGroupBlock: BlockDef = {
  id: 'shadcn.item-group',
  version: 2,
  name: 'Item group',
  category: 'content',
  guide:
    'Three shadcn items stacked in a column; look separated puts a 1 px rule between them. Settings: variant (default, outline, muted) and size (default, sm) for all three. Edit the words on each item (i1title, i1description, i2title, ...). Safe in a surface: the profile needs the column, row, box, icon, text and button kinds and shadcn.item-group in blocks.',
  looks: [
    { id: 'default', name: 'Default', tree: group(false) },
    { id: 'separated', name: 'With separators', tree: group(true) },
  ],
  settings: [
    { key: 'variant', label: 'Variant', type: 'select', options: labels(variants), actions: [{ do: 'choose', options: chooseOf(each(Object.fromEntries(Object.entries(variants).map(([k, l]) => [k, paths(l)])))), default: 'default' }] },
    { key: 'size', label: 'Size', type: 'select', options: labels(sizes), actions: [{ do: 'choose', options: chooseOf(each(Object.fromEntries(Object.entries(sizes).map(([k, l]) => [k, paths(l)])))), default: 'default' }] },
  ],
}
