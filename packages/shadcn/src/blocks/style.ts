import type { Node } from '@culmjs/core'

// Generic style helpers shared by the blocks: the layers of a node's style and the `choose` paths a setting writes.
export type Decl = NonNullable<NonNullable<Node['style']>['base']>
export type Layers = Partial<Record<'base' | 'md' | 'phone' | 'hover' | 'focus' | 'dark' | 'pressed' | 'darkHover' | 'darkFocus', Decl>>

/** The `choose` write paths of a node's layers: `$root.style.base.bg`, `title.style.dark.color`… */
export const paths = (l: Layers, node = '$root'): Record<string, unknown> => Object.fromEntries(Object.entries(l).flatMap(([layer, decl]) => Object.entries(decl).map(([k, v]) => [`${node}.style.${layer}.${k}`, v])))

export const merged = (...ls: Layers[]): NonNullable<Node['style']> => {
  const out: Record<string, Decl> = {}
  for (const l of ls) for (const [layer, decl] of Object.entries(l)) out[layer] = { ...out[layer], ...decl }
  return out
}

// Choosing clears every path any option writes, then writes the chosen one: the others' paths are what the chosen one must read back without.
/** A `choose` action's options from each option's write paths. */
export const chooseOf = (all: Record<string, Record<string, unknown>>) =>
  Object.fromEntries(
    Object.entries(all).map(([k, write]) => [k, { write, remove: [...new Set(Object.values(all).flatMap(Object.keys))].filter((p) => !(p in write)) }]),
  )
export const labels = (o: Record<string, unknown>) => Object.keys(o).map((value) => ({ label: value, value }))
