import type { Color } from '@culmjs/core'
import type { Layers } from '../blocks/style.ts'
import { c } from '../palette.ts'
import type { StyleName } from './index.ts'

// shadcn.code-block: the numbers of each style. shadcn has no new-york-v4 source for CodeBlock (it exists only as `.cn-code-block*` classes in the style sheets): new-york is a copy of rhea, the style the docs show it in (no new-york source, retier.md decision 1)
// (plan/cells.json), and is not compared with anything. nova and rhea are bases/base/ui/code-block.tsx with registry/styles/style-<style>.css (.cn-code-block*).
// Every number is one of the style's Tailwind classes: px-4 is 16, px-3 is 12, px-2.5 is 10, pt-2 is 8, pt-1.5 is 6, rounded-2xl is 18, rounded-xl is 14, rounded-lg is 10, text-sm is 14 over 20, text-xs is 12 over 16,
// leading-relaxed is 1.625, size-4 is 16, size-3.5 is 14, me-1.5 is 6, top-3 is 12, top-2 is 8, top-1.5 is 6.
export type CodeBlockSize = {
  /** the block's corner */
  radius: number
  /** the font size of the block (`text-sm`, `data-[size=sm]:text-xs`) */
  font: number
  /** `.cn-code-block-header` px and pt, the content's px and py, the footer's px and pb */
  pad: number
  /** `.cn-code-block-content` pt when a header sits above it */
  afterHeader: number
  /** the title's font size */
  titleFont: number
  /** the title's svg (size-4, size-3.5) */
  titleIcon: number
  /** the floating actions' offset from the corner (`top-* end-*`) */
  float: number
}
export type CodeBlockValues = {
  sm: CodeBlockSize
  default: CodeBlockSize
  /** the block's own layers: fill, border or ring, text colour, in light and dark */
  variants: { default: Layers; destructive: Layers }
  /** the three line variants' fills */
  line: { highlighted: Color; added: Color; removed: Color }
  /** `*:data-[slot=button]:hover:bg-foreground/5` on the header's actions (rhea only) */
  actionHover?: { light: Color; dark: Color }
  /** the floating actions' button: `bg-background ring-1 ring-foreground/10` */
  floatButton: true
}

const ring = (color: Color, spread = 1) => ({ x: 0, y: 0, blur: 0, spread, color })
const fg = (alpha: number): Color => ({ style: 'shadcn-foreground', alpha })
const bad = (alpha: number): Color => ({ style: 'shadcn-destructive', alpha })

const rhea: CodeBlockValues = {
  default: { radius: 18, font: 14, pad: 16, afterHeader: 8, titleFont: 14, titleIcon: 16, float: 12 },
  sm: { radius: 14, font: 12, pad: 12, afterHeader: 6, titleFont: 12, titleIcon: 14, float: 8 },
  variants: {
    // bg-muted text-foreground ring-1 ring-foreground/5 dark:ring-foreground/10
    default: { base: { bg: c('muted'), color: c('foreground'), shadow: [ring(fg(0.05))] }, dark: { shadow: [ring(fg(0.1))] } },
    // bg-destructive/5 text-destructive ring-1 ring-destructive/15 dark:bg-destructive/10 dark:ring-destructive/20
    destructive: { base: { bg: bad(0.05), color: c('destructive'), shadow: [ring(bad(0.15))] }, dark: { bg: bad(0.1), shadow: [ring(bad(0.2))] } },
  },
  line: { highlighted: fg(0.05), added: fg(0.05), removed: bad(0.1) },
  actionHover: { light: fg(0.05), dark: fg(0.1) },
  floatButton: true,
}
// nova: a 1 px input border, no fill (dark:bg-input/30 only on the default variant), lines in bg-muted
const nova: CodeBlockValues = {
  default: { radius: 10, font: 14, pad: 12, afterHeader: 8, titleFont: 14, titleIcon: 14, float: 8 },
  sm: { radius: 10, font: 12, pad: 10, afterHeader: 6, titleFont: 12, titleIcon: 14, float: 6 },
  variants: {
    // border border-input text-foreground dark:bg-input/30
    default: { base: { border: { width: 1, color: c('input') }, color: c('foreground') }, dark: { bg: c('input-30') } },
    // border border-destructive/30 text-destructive dark:border-destructive/40
    destructive: { base: { border: { width: 1, color: bad(0.3) }, color: c('destructive') }, dark: { border: { width: 1, color: bad(0.4) } } },
  },
  line: { highlighted: c('muted'), added: c('muted'), removed: bad(0.1) },
  floatButton: true,
}
const newYork: CodeBlockValues = { ...rhea }

export const codeBlockValues: Record<StyleName, CodeBlockValues> = { 'new-york': newYork, nova, rhea }
