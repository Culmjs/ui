import type { Color } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.skeleton: the numbers of each style. new-york is new-york-v4 skeleton.tsx at c666d3cf ("animate-pulse rounded-md bg-accent"); nova and rhea are bases/base/ui/skeleton.tsx with .cn-skeleton: nova `bg-muted rounded-md`, rhea `bg-muted rounded-2xl`.
// rounded-md is 8 and rounded-2xl is 18 here. The circle (rounded-full) and the card (rounded-xl, 14) are the docs demo's className, which wins over the style's radius in every style.
export type SkeletonValues = {
  fill: Color
  /** the fill's palette name, for the guide */
  fillName: string
  /** the radius of the line look (what the style's rule gives, before a className) */
  radius: number
}

export const skeletonValues: Record<StyleName, SkeletonValues> = {
  'new-york': { fill: c('accent'), fillName: 'accent', radius: 8 },
  nova: { fill: c('muted'), fillName: 'muted', radius: 8 },
  rhea: { fill: c('muted'), fillName: 'muted', radius: 18 },
}
