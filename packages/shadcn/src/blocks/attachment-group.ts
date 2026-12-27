import type { BlockDef, Node } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { attachmentKit, orientationWrites, phoneRow, px } from './attachment.ts'

// shadcn.attachment-group: shadcn's AttachmentGroup holding attachments (the pattern of shadcn.item-group beside shadcn.item). Its cards are shadcn.attachment's trees with their ids numbered, so a setting of the single card
// (state, size, orientation, width) would write the row, not a card: this block has no such settings. The one setting is `src`, the picture of every card.
// Each card is the single look's tree with its ids numbered; the gallery's the vertical orientation written the way the orientation setting writes it.
const numbered = (n: Node, k: number): Node => ({ ...n, id: n.id === 'root' ? `att${k}` : `${n.id}${k}`, children: n.children?.map((x) => numbered(x, k)) })
const write = (n: Node, k: number, path: string, value: unknown): void => {
  const [id, ...keys] = path.split('.')
  const target = (x: Node): Node | undefined => (x.id === (id === '$root' ? `att${k}` : `${id}${k}`) ? x : x.children?.map(target).find(Boolean))
  let o = target(n) as unknown as Record<string, Record<string, unknown>> | undefined
  if (!o) return
  for (const key of keys.slice(0, -1)) o = (o[key] ??= {}) as Record<string, Record<string, unknown>>
  if (value === undefined) delete (o as Record<string, unknown>)[keys[keys.length - 1]]
  else (o as Record<string, unknown>)[keys[keys.length - 1]] = value
}
export function attachmentGroupKit(style: StyleName): BlockDef {
  const { root, sizeWrites } = attachmentKit(style)
  const item = (k: number, kind: 'icon' | 'image', title: string, description: string, vertical: boolean): Node => {
    const n = numbered(root(kind, title, description), k)
    n.slot = {} // the single card's `align: start` is for a column: in the group's row it would move the card's cross axis, and its bytes put rhea's group with a menu over the css ceiling
    write(n, k, 'a2.props.label', `Remove ${title}`) // shadcn's aria-label: each card's button names its file
    if (vertical) {
      // the size's media writes and the orientation's: the settings' own, as a choose leaves them
      for (const [path, v] of Object.entries({ ...sizeWrites('default'), ...orientationWrites('vertical') })) if (!/^(\$root\.style\.base\.(size|lineHeight|gap|padding|radius)|title|media|photo|icon|spinner)\./.test(path)) write(n, k, path, v)
      for (const path of Object.keys(orientationWrites('horizontal'))) if (!(path in orientationWrites('vertical'))) write(n, k, path, undefined)
      write(n, k, 'actions.style.base.hidden', true)
    } else Object.assign(n.style!.base!, { width: px(256), minWidth: px(256) })
    return n
  }
  // AttachmentGroup: `scroll-fade-x flex min-w-0 snap-x snap-mandatory scroll-px-1 scrollbar-none gap-3 overflow-x-auto overscroll-x-contain py-1` (core 1.17: `scrollbar`, `scrollPadding`, `overscroll`, `edgeFade`), its attachments `flex-none snap-start` (a fixed width: w-64).
  const group = (items: Node[]): Node => ({ id: 'root', kind: 'row', name: 'Attachment group', slot: {}, style: { base: { minWidth: px(0), gap: 12, padding: [4, 0, 4, 0], overflow: 'scroll-x', snap: true, scrollbar: 'none', scrollPadding: 4, overscroll: 'contain', edgeFade: true }, ...phoneRow() }, children: items })

  return {
    id: 'shadcn.attachment-group',
    version: 4,
    name: 'Attachment group',
    category: 'content',
    guide:
      'A scrolling row of attachment cards. Looks: group (three cards of 256 px) and gallery (five vertical pictures of 120 px). One setting: src, the image address of every picture. A card is not edited here: use shadcn.attachment for one card. Safe in a surface: row, column, box, text, icon, image, shape, button and shadcn.attachment-group.',
    looks: [
      { id: 'group', name: 'Group', tree: group([item(1, 'icon', 'research-summary.pdf', 'PDF \u00b7 1.1 MB', false), item(2, 'image', 'workspace.jpg', 'JPEG \u00b7 1.2 MB', false), item(3, 'icon', 'notes.md', 'Markdown \u00b7 4 KB', false)]) },
      { id: 'gallery', name: 'Gallery', tree: group(['one', 'two', 'three', 'four', 'five'].map((t, i) => item(i + 1, 'image', `${t}.jpg`, 'JPEG \u00b7 1.2 MB', true))) },
    ],
    settings: [
      { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: [1, 2, 3, 4, 5].flatMap((k) => [`image${k}.props.src`, `vimage${k}.props.src`]), unsetWhenEmpty: true }] },
    ],
  }
}

export const attachmentGroupBlock: BlockDef = attachmentGroupKit('new-york')
