import type { StyleName } from './index.ts'

// shadcn.carousel: the numbers of each style. new-york is new-york-v4 carousel.tsx at c666d3cf; nova and rhea are bases/base/ui/carousel.tsx with registry/styles/style-<style>.css (.cn-carousel-previous and -next).
// The slides, the strip and the spacing are the same in every style (`pl-4` is 16, `p-1` is 4, `-left-12` is 48); the buttons and the slide's card are the style's.

export type CarouselValues = {
  /** the Previous and Next buttons: `size-8` over the `icon` size in new-york (32 px, the same box as icon-sm), `icon-sm` in nova (`size-7`) and rhea (`size-7`) */
  button: 'icon-sm'
  /** the arrow the buttons draw: new-york lucide ArrowLeft and ArrowRight, nova and rhea ChevronLeft and ChevronRight */
  glyph: 'arrow' | 'chevron'
  /** their corner: `rounded-full` (new-york, nova) is 999, rhea's `rounded-2xl` is 18 (on 28 px, still a circle) */
  radius: number
}

const newYork: CarouselValues = { button: 'icon-sm', glyph: 'arrow', radius: 999 }
const nova: CarouselValues = { button: 'icon-sm', glyph: 'chevron', radius: 999 }
const rhea: CarouselValues = { button: 'icon-sm', glyph: 'chevron', radius: 18 }

export const carouselValues: Record<StyleName, CarouselValues> = { 'new-york': newYork, nova, rhea }
