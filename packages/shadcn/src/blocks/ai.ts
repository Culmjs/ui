import type { Node } from '@culmjs/core'
import { stadium } from './icon-shape.ts'

// Helpers of the AI elements (shadcn.ai.*): each is a composition of the kit's own blocks, so it draws the parts through their kits and renames their ids.
export const px = (n: number) => ({ n, unit: 'px' as const })

/** A copy of a tree with every id renamed by `f` (ids are 1 to 20 lower-case letters and digits). */
export const renamed = (n: Node, f: (id: string) => string): Node => ({ ...structuredClone({ ...n, children: undefined }), id: f(n.id), ...(n.children ? { children: n.children.map((k) => renamed(k, f)) } : {}) })

/** The node with this id (the root answers to `$root`). */
export function find(root: Node, id: string): Node | undefined {
  if (id === '$root' || root.id === id) return root
  for (const k of root.children ?? []) {
    const f = find(k, id)
    if (f) return f
  }
  return undefined
}

/** Write `node.path.to.value` entries into a tree, as a setting's `choose` writes them: `title.style.base.size`, `$root.style.hover.bg`. */
export function write(root: Node, writes: Record<string, unknown>): Node {
  for (const [path, value] of Object.entries(writes)) {
    const [id, ...keys] = path.split('.')
    const node = find(root, id)
    if (!node) continue
    let at = node as unknown as Record<string, unknown>
    for (const k of keys.slice(0, -1)) at = (at[k] ??= {}) as Record<string, unknown>
    at[keys[keys.length - 1]] = value
  }
  return root
}

/** A lucide icon core's icon set lacks, as a 16 px shape filled with the text colour (core 1.14: `currentColor`): circle-check and arrow-up-right. A shape's stroke has butt caps where lucide's are round, so each line is the filled outline of its round-capped stroke (a stadium), as icon-shape.ts does. */
export const LUCIDE_D = {
  // the ring (outer radius 11, inner 9, wound the other way) and the two strokes of the check
  'circle-check': `M1 12a11 11 0 1 0 22 0a11 11 0 1 0-22 0ZM3 12a9 9 0 1 1 18 0a9 9 0 1 1-18 0Z${stadium(9, 12, 11, 14)}${stadium(11, 14, 15, 10)}`,
  'arrow-up-right': `${stadium(7, 7, 17, 7)}${stadium(17, 7, 17, 17)}${stadium(7, 17, 17, 7)}`,
} as const
export const lucideShape = (like: Node, name: keyof typeof LUCIDE_D): Node => ({
  id: like.id,
  kind: 'shape',
  name: 'Icon',
  slot: {},
  props: { geometry: { type: 'path', d: LUCIDE_D[name], view: [24, 24] }, fill: 'currentColor', label: name },
  style: { base: { margin: like.style!.base!.margin, width: px(16), height: px(16), minWidth: px(16) } as never },
})
/** Swap the node with this id for another (in place). */
export function swap(root: Node, id: string, f: (n: Node) => Node): Node {
  root.children = root.children?.map((k) => (k.id === id ? f(k) : swap(k, id, f)))
  return root
}
