import type { Node } from '@culmjs/core'

// A right-to-left look is drawn mirrored (as calendar's is): the box's two sides swapped, words and rows from the right. Physical values, so it reads right on a left-to-right page, as shadcn's preview in its `dir="rtl"` box.
// ponytail: rows of one growing child and laid-over parts only; a row of several parts in order would need its children reversed.
const END = { start: 'end', end: 'start' } as const

const decl = (d: Record<string, any>, text: boolean): Record<string, any> => {
  const out = { ...d }
  if (Array.isArray(d.padding)) out.padding = [d.padding[0], d.padding[3], d.padding[2], d.padding[1]]
  if (d.inset) out.inset = { ...d.inset, left: d.inset.right, right: d.inset.left }
  if (out.inset?.left === undefined) delete out.inset?.left
  if (out.inset?.right === undefined) delete out.inset?.right
  if (d.justify === 'start' || d.justify === 'end') out.justify = END[d.justify as 'start' | 'end']
  if (d.textAlign === 'start' || d.textAlign === 'end') out.textAlign = END[d.textAlign as 'start' | 'end']
  else if (text) out.textAlign = 'end'
  return out
}

export const mirrored = (n: Node): Node => ({
  ...n,
  ...(n.style ? { style: { ...n.style, base: decl(n.style.base as Record<string, any>, n.kind === 'text') } as Node['style'] } : {}),
  ...(n.children ? { children: n.children.map(mirrored) } : {}),
})
