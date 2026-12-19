import type { BlockDef, Color, Decl, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import { carouselValues } from '../styles/carousel.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'

// shadcn.carousel: shadcn v4 carousel.tsx at c666d3cf (new-york-v4/ui and bases/base/ui), arranged as the docs examples (carousel-demo, -size, -spacing, -orientation) in the style's own buttons and card.
// shadcn's is embla: a flex strip moved by a transform, dragged or stepped by Previous and Next, which stop at the ends and are `disabled` there. The kit has no script and no drag: the carousel holds one state (`slide`, a list of the positions embla can rest on) that its buttons set, and the strip slides to it.
// A `move` is at most 100% of the box it moves, and a grid takes none: the strip is a grid of five tracks inside one wrapper, and a shift of up to four slides' worth is the wrapper's `move` and `inset left` plus the grid's `margin-left` and `inset left`, all under `transition: transform 500 ms out` (embla's own scroll is a spring of about 600 ms; core has no spring: gap carousel-ease).
// The slides are the cells of a grid whose tracks are % of the strip (a flex row would shrink them: core writes `flex-shrink: 0` for px widths only). Four buttons, not one per position (every distinct button rule is about 600 B of a page's 16,000): Previous and Next `step` the state, and each is hidden at its end, where a copy that does nothing and is half faded (shadcn's `disabled:opacity-50`) stands in.
// Not drawn (their gaps): drag and swipe, the arrow keys (`onKeyDownCapture` of the root), `disabled` on the end buttons (the faded copy is a box, not focusable and not pressable, but not a disabled button to a screen reader), `opts` (loop, align), the autoplay plugin, the api (setApi), a `md:basis-1/2 lg:basis-1/3` that changes with the width (the size and spacing looks draw the lg value at every width), and the rtl flip.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const COUNT = 5

type Spec = { id: string; name: string; vertical: boolean; visible: number; gap: number; max: number; text: { size: number; line: number }; square: boolean; height?: number }
// the docs examples: carousel-demo, carousel-size (md:basis-1/2 lg:basis-1/3, the lg value), carousel-spacing (-ml-1 pl-1), carousel-orientation (-mt-1 h-[200px], pt-1 md:basis-1/2, the md value; no aspect-square)
const SPECS: Spec[] = [
  { id: 'default', name: 'Demo', vertical: false, visible: 1, gap: 16, max: 320, text: { size: 36, line: 40 }, square: true },
  { id: 'size', name: 'Sizes', vertical: false, visible: 3, gap: 16, max: 384, text: { size: 30, line: 36 }, square: true },
  { id: 'spacing', name: 'Spacing', vertical: false, visible: 3, gap: 4, max: 384, text: { size: 24, line: 32 }, square: true },
  { id: 'vertical', name: 'Orientation', vertical: true, visible: 2, gap: 4, max: 320, text: { size: 30, line: 36 }, square: false, height: 200 },
]

const round = (n: number) => Math.round(n * 10000) / 10000

export function carouselKit(style: StyleName): BlockDef {
  const v = carouselValues[style]
  const card = cardValues[style]
  const cardRing = card.edge === 'ring' ? ringOf(card.ring as 'card-ring') : undefined
  const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(card.shadow ? [{ style: 'shadcn-shadow-sm' }] : [])]
  const { styleOf, sizes } = buttonKit(style)
  const box = (sizes[v.button].base as { width: { n: number } }).width.n // the button's border box (the clip draws its border inside it)

  const tree = (spec: Spec): Node => {
    // A vertical carousel's slides are as tall as their cards (`basis-1/2` of 200 px is 100 px, and a flex item does not shrink below its content: the card, its p-6 content and the item's padding, 146 px in New York): its stops are
    // that many px apart, and the last is where the strip's end meets the box's (embla's trimmed snaps), so five slides in a 200 px box rest at five positions.
    const cardHeight = 2 * card.pad + (card.edge === 'border' ? 2 : 0) + 48 + spec.text.line
    const slidePx = cardHeight + spec.gap + 8
    const stopsPx = spec.vertical
      ? (() => {
          const max = COUNT * slidePx - spec.height!
          const stops: number[] = []
          for (let k = 0; k * slidePx < max; k++) stops.push(k * slidePx)
          return [...stops, max]
        })()
      : []
    const positions = spec.vertical ? stopsPx.length : COUNT - spec.visible + 1
    const values = Array.from({ length: positions }, (_, i) => `s${i + 1}`)
    const pitch = 100 / spec.visible // one slide, in % of the strip
    const moved = (n: number): Decl => ({ move: { x: pct(-n), y: px(0) } })

    // a slide is its card: `pl-4` (`pt-1`) around `p-1` around the card (a margin, so the grid cell is the slide's box), around the content (`flex aspect-square items-center justify-center p-6`) holding the number
    const slide = (k: number): Node => ({
      id: `cd${k}`,
      kind: 'column',
      name: `Slide ${k}`,
      slot: {},
      style: {
        base: {
          margin: spec.vertical ? [spec.gap + 4, 4, 4, 4] : [4, 4, 4, spec.gap + 4],
          padding: [card.pad, 0, card.pad, 0],
          radius: card.radius,
          bg: c('card'),
          color: c('card-foreground'),
          ...(card.edge === 'border'
            ? { border: { width: 1, color: c('border') }, shadow: { style: 'shadcn-shadow-sm' } }
            : { shadow: ringShadow(cardRing!.light) }),
        },
        ...(cardRing?.dark ? { dark: { shadow: ringShadow(cardRing.dark) } } : {}),
      },
      children: [
        {
          id: `ct${k}`,
          kind: 'row',
          name: 'Content',
          slot: {},
          style: { base: { padding: 24, align: 'center', justify: 'center', ...(spec.square ? { aspect: 1 } : {}) }, phone: { direction: 'row' } },
          children: [{ id: `tx${k}`, kind: 'text', name: `Number ${k}`, slot: {}, props: { level: 'span', runs: [{ text: String(k) }] }, style: { base: { size: spec.text.size, lineHeight: spec.text.line / spec.text.size, weight: 600 } } }],
        },
      ],
    })

    // The strip is a grid of COUNT tracks of one slide each (`basis-1/3` is 33.333% of the strip, which is the carousel plus its negative margin wide), and a slide's worth of shift is 100% of that width. A `move` is at most 100% of the node's own width and an
    // `inset` or a `margin` at most 100% of its parent's, and a grid takes no `move`, so the shift is shared by three nodes, each % the width of the box it is in (`lv1` is the carousel plus the gap wide, as `lv2` and the strip are, so every % is the same width; an
    // `inset` on `lv1` would be % of the carousel without the gap): lv1 moves, lv2 moves and insets, the strip takes `margin-left`: four slides' worth, which a 5-slide carousel needs, in 8 levels (a wrapper per slide did not fit core's 12). A vertical strip has a height of
    // its own, so lv1 moves and the strip takes `inset top`: two slides' worth of its 200 px, three are needed.
    const lv = (idx: number) => {
      let rest = idx * pitch
      const take = () => {
        const n = Math.min(100, rest)
        rest -= n
        return round(n)
      }
      return { a: take(), b: take(), c: take(), d: take() }
    }
    const neg = (n: number) => (n ? pct(-n) : px(0))
    const rows = spec.vertical ? [] : values.flatMap((s, idx) => (idx ? [{ s, w: lv(idx) }] : []))
    const slow = { what: 'all' as const, ms: 500, ease: 'out' as const }
    const strip: Node = {
      id: 'strip',
      kind: 'grid',
      name: 'Strip',
      slot: {},
      style: {
        base: {
          transition: slow,
          width: pct(100),
          ...(spec.vertical
            ? { columns: [pct(100)], rows: Array.from({ length: COUNT }, () => px(slidePx)) }
            : { margin: 0, columns: Array.from({ length: COUNT }, () => pct(round(pitch))), gap: 0 }),
        },
        // a rule that writes what the base writes is left out (the strip's margin is 0 until the fourth shift is needed)
        when: spec.vertical ? [] : rows.filter(({ w }) => w.d).map(({ s, w }) => ({ state: 'slide', is: s, decl: { margin: [0, 0, 0, pct(-w.d)] as never } })),
      },
      children: Array.from({ length: COUNT }, (_, k) => slide(k + 1)),
    }
    const lv2: Node = {
      id: 'lv2',
      kind: 'column',
      name: 'Strip level 2',
      slot: {},
      style: {
        base: { transition: slow, position: 'relative', inset: { left: px(0) } },
        when: rows.filter(({ w }) => w.b).map(({ s, w }) => ({ state: 'slide', is: s, decl: { ...moved(w.b), ...(w.c ? { inset: { left: neg(w.c) } } : {}) } })),
      },
      children: [strip],
    }
    // the strip's -ml-4 (-mt-1) is the wrapper's: it is that much wider (taller) than the carousel
    const inner: Node = {
      id: 'lv1',
      kind: 'column',
      name: 'Strip level',
      slot: {},
      style: {
        base: {
          transition: slow,
          margin: (spec.vertical ? [-spec.gap, 0, 0, 0] : [0, 0, 0, -spec.gap]) as [number, number, number, number],
          ...(spec.vertical ? { height: px(spec.height!) } : {}),
        },
        when: spec.vertical ? values.flatMap((s, k) => (k ? [{ state: 'slide', is: s, decl: { move: { x: px(0), y: px(-stopsPx[k]) } } }] : [])) : rows.map(({ s, w }) => ({ state: 'slide', is: s, decl: moved(w.a) })),
      },
      children: [spec.vertical ? strip : lv2],
    }

    // Previous and Next: a button that steps the state one position (`step` wraps round at the ends, so each is hidden where it would wrap) and, drawn where it is hidden, its faded copy: shadcn's `disabled` end buttons. The copy is a box
    // drawn like the button with the glyph as an icon node, not a second `button`: it is not focusable and does not press (shadcn's disabled button is neither). Placement, hiding and the fade are on a wrapper of each, so the two buttons share one
    // class and the button's pressed shift (a `transform` of its own) does not replace the placement (a button's `move` of -14 px would have been dropped while pressed). Their box is the style's icon-sm at shadcn's offsets (-left-12 and
    // top-1/2, or -top-12 and left-1/2 turned a quarter).
    const last = positions
    // shadcn turns the whole button a quarter in the vertical look; a chevron turned a quarter is core's chevron-up and chevron-down, so Nova and Rhea draw those and turn nothing (the pressed 1 px then goes down, as shadcn's `translate` does). New York's arrow has no up or down: its wrapper turns.
    const glyphOf = (left: boolean) => (v.glyph === 'arrow' ? 'arrow-right' : spec.vertical ? (left ? 'chevron-up' : 'chevron-down') : left ? 'chevron-left' : 'chevron-right')
    const wrap = (id: string, dir: 'prev' | 'next', off: boolean, child: Node): Node => {
      const left = dir === 'prev'
      const place: Decl = spec.vertical
        ? { position: 'absolute', inset: left ? { top: px(-48), left: pct(50) } : { bottom: px(-48), left: pct(50) }, move: { x: px(-box / 2), y: px(0) }, ...(v.glyph === 'arrow' ? { rotate: 90 } : {}) }
        : { position: 'absolute', inset: left ? { top: pct(50), left: px(-48) } : { top: pct(50), right: px(-48) }, move: { x: px(0), y: px(-box / 2) } }
      const edgeAt = `s${left ? 1 : last}`
      return {
        id,
        kind: 'column',
        name: `${left ? 'Previous' : 'Next'} slide${off ? ' (disabled)' : ''}`,
        slot: {},
        style: {
          base: { ...place, ...(off ? { hidden: true, opacity: 0.5 } : {}), ...(v.glyph === 'arrow' && left ? { flip: { x: true } } : {}) },
          when: [{ state: 'slide', is: edgeAt, decl: { hidden: !off } }],
        },
        children: [child],
      }
    }
    const live = (id: string, left: boolean): Node => {
      const base = styleOf('outline', v.button)
      return {
        id,
        kind: 'button',
        name: left ? 'Previous slide' : 'Next slide',
        slot: {},
        props: { label: left ? 'Previous slide' : 'Next slide', icon: glyphOf(left), iconOnly: true },
        on: [{ on: 'click', do: { step: 'slide', by: left ? -1 : 1, over: values } }],
        style: { ...base, base: { ...base.base, radius: Math.min(v.radius, box / 2) } },
      }
    }
    const faded = (id: string, left: boolean): Node => {
      const base = styleOf('outline', v.button)
      const { transition: _t, ...rest } = base.base as Record<string, unknown>
      return {
        id,
        kind: 'column',
        name: 'Disabled button',
        slot: {},
        style: { base: { ...rest, radius: Math.min(v.radius, box / 2) } as never, ...(base.dark ? { dark: base.dark } : {}) },
        children: [{ id: `${id}g`, kind: 'icon', name: 'Glyph', slot: {}, props: { name: glyphOf(left) }, style: { base: { size: 16 } } }],
      }
    }

    return {
      id: 'root',
      kind: 'column',
      name: 'Carousel',
      slot: {},
      state: [{ name: 'slide', values, initial: 's1' }],
      style: { base: { position: 'relative', width: 'fill', maxWidth: px(spec.max) } },
      children: [
        { id: 'view', kind: 'column', name: 'Viewport', slot: {}, style: { base: { overflow: 'clip' } }, children: [inner] },
        wrap('pvw', 'prev', false, live('pv', true)),
        wrap('nxw', 'next', false, live('nx', false)),
        wrap('pvoff', 'prev', true, faded('pvd', true)),
        wrap('nxoff', 'next', true, faded('nxd', false)),
      ],
    }
  }

  const slideText = (k: number): Setting => ({ key: `slide${k}`, label: `Slide ${k}`, type: 'text', actions: [{ do: 'set', path: `tx${k}.props.runs` }] })

  return {
    id: 'shadcn.carousel',
    version: 1,
    name: 'Carousel',
    category: 'content',
    guide:
      "shadcn's carousel as its docs draw it: five numbered cards and Previous and Next buttons 48 px outside the box, which slide the strip one position (500 ms). Looks: default, size (three), spacing and vertical. Site only. No drag, loop, autoplay or arrow keys; the end buttons fade and stop. Settings slide1 to slide5 (the number on each card). Leave 48 px each side for the buttons.",
    looks: SPECS.map((s) => ({ id: s.id, name: s.name, tree: tree(s) })),
    settings: [1, 2, 3, 4, 5].map(slideText),
  }
}

export const carousel: BlockDef = carouselKit('new-york')
