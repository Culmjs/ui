import type { Node } from '@culmjs/core'

// A chart's layers lie over each other on purpose (grid, series, hover columns, wedges). Core's `check` reports overlapping siblings unless one of a pair has `placement` front or behind, so the layers say it: front for the ones drawn last, behind for the first. Nothing moves: only a layer whose px insets core's placement css (position absolute, inline-start, top) repeats in either reading direction is marked, and only where its z-index keeps the order the siblings are drawn in.
type Base = { position?: string; inset?: Record<string, { n: number; unit: string } | undefined>; z?: number }
const baseOf = (n: Node) => (n.style?.base ?? {}) as Base
const same = (a?: { n: number; unit: string }, b?: { n: number; unit: string }) => a?.n === b?.n && a?.unit === b?.unit

/** The inline offset and the top a placement writes for `n`, when they are what its own css says at every width; a box hung from its bottom, or with unequal sides (a right-to-left page would move it), has none. */
function spot(n: Node): { x: number; y: number } | undefined {
  const { position, inset, z } = baseOf(n)
  const size = n.style?.base as { width?: unknown; height?: unknown }
  // a shape with a placement and no size of its own is given 100% of both
  if (position !== 'absolute' || (n.kind === 'shape' && !(size.width && size.height)) || n.placement || z !== undefined || n.id === 'datatable') return
  const { left, right, top } = inset ?? {}
  if (left?.unit !== 'px' || top?.unit !== 'px' || !same(left, right)) return
  const at = (n.style as { atWidth?: { decl: Base }[] }).atWidth ?? []
  if (at.some(({ decl }) => decl.inset && !(same(decl.inset.left, left) && same(decl.inset.right, right) && same(decl.inset.top, top)))) return
  return { x: left.n, y: top.n }
}

/** `root` with its stacked layers marked. A box that core makes a stacking context for its marked children is itself `position: relative` then: so only a box that is not absolute, or is marked itself (placement writes absolute last), may hold them. */
export function layered(root: Node, marked = false): Node {
  const kids = root.children
  // inside the grid only one drawing shows at a time: nothing to say, and each mark is a css rule
  if (!kids || root.name === 'Grid') return root
  const holds = marked || baseOf(root).position !== 'absolute'
  const stacked = kids.map((k) => baseOf(k).position === 'absolute')
  const spots = kids.map(spot)
  // front: every absolute sibling from here on has a spot (a sibling left out would be drawn under all of them)
  const from = kids.reduce((i, _, k) => (stacked[k] && !spots[k] ? k + 1 : i), 0)
  // a wedge's upper half-clip and its lower one share no pixel, so the upper ones lie under the lower ones whatever the order
  const upper = (k: Node) => k.name === 'Wedge clip' && baseOf(k).inset?.top?.n === 0
  const marks = kids.map((kid, k) => (holds && upper(kid) ? ('behind' as const) : !holds || kids.length < 2 || !spots[k] ? undefined : k >= from ? ('front' as const) : k === 0 && stacked.every(Boolean) ? ('behind' as const) : undefined))
  return { ...root, children: kids.map((k, i) => layered(marks[i] ? { ...k, placement: { mode: marks[i]!, ...(spots[i] ?? { x: 0, y: 0 }) } } : k, !!marks[i])) }
}
