import type { Node, Setting } from '@culmjs/core'
import { LUCIDE, type IconName } from './icon-shape.ts'

// Helpers of the AI elements (shadcn.ai.*): each is a composition of the kit's own blocks, so it draws the parts through their kits and renames their ids.
export const px = (n: number) => ({ n, unit: 'px' as const })

/** A text setting over one path, or the same words at several. */
export const textSetting = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: (Array.isArray(path) ? path : [path]).map((p) => ({ do: 'set' as const, path: p })) })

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

/** Decoration (no label: core writes `aria-hidden`). A lucide icon core's icon set lacks (the LUCIDE table of icon-shape.ts), as a 16 px shape painted with the text colour (core 1.14: `currentColor`): a ring and straight strokes are filled outlines of round-capped strokes, a curve is stroked with butt caps (gap ai-icon-set). It takes the place of `like` (its id and margin). */
export const lucideShape = (like: Node, name: IconName): Node => {
  const l = LUCIDE[name]
  return {
    id: like.id,
    kind: 'shape',
    name: 'Icon',
    slot: {},
    props: { geometry: { type: 'path', d: l.d, view: [24, 24] }, ...('filled' in l ? { fill: 'currentColor' } : { fill: 'none', stroke: { color: 'currentColor', width: 2 } as never }), label: '' },
    style: { base: { margin: like.style!.base!.margin, width: px(16), height: px(16), minWidth: px(16) } as never },
  }
}
/** An icon node by lucide name: core's own icon where core has it, else the shape. */
export const iconNode = (id: string, name: string, extra: Record<string, unknown> = {}): Node => {
  const base: Node = { id, kind: 'icon', name: 'Icon', slot: {}, props: { name }, style: { base: { size: 16, width: px(16), minWidth: px(16), ...extra } as never } }
  return name in LUCIDE ? lucideShape(base, name as IconName) : base
}
/** Swap the node with this id for another (in place). */
export function swap(root: Node, id: string, f: (n: Node) => Node): Node {
  root.children = root.children?.map((k) => (k.id === id ? f(k) : swap(k, id, f)))
  return root
}
