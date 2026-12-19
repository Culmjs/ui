import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { buttonKit } from './button.ts'
import { buttonValues } from '../styles/button.ts'
import { px, text } from './dialog.ts'
import { chooseOf } from './style.ts'
import type { StyleName } from '../styles/index.ts'
import { drawerValues } from '../styles/drawer.ts'

// shadcn.drawer: shadcn's drawer in each style (the numbers are src/styles/drawer.ts): new-york-v4 drawer.tsx (vaul) with the docs demo's content (drawer-demo.tsx: Move Goal, a stepper, a bar chart, Submit and Cancel); nova is radix drawer.tsx (vaul) with style-nova.css; rhea is base drawer.tsx (Base UI) with style-rhea.css. The pages are packages/base/gate/reference/shadcn[-style]/drawer.html and drawer-open.html.
// The drawer is a modal <dialog> (core's `dialog` layer) pinned to the bottom edge (`pin: 'bottom'`: fixed, full width, flush with the edge), so the browser gives the focus trap, Escape and the return of focus with no script, and a click outside closes it (`closedby: 'any'`, as vaul does).
// It slides: a transition with `opening` on the layer, from `move` y 100% to 0 (`compile/opening.ts`), 500 ms as vaul's stylesheet says (`[data-vaul-drawer]{transition:transform .5s cubic-bezier(.32,.72,0,1)}`, vaul 1.1.2) and 450 ms in rhea (`duration-450` on Base UI's popup), on core's `out` curve (gap drawer-ease-curve). The backdrop is core's `::backdrop` and fades with the same timing.
// The layer is a transparent frame and the visible card is the `sheet` inside it: in rhea the card floats 8 px in from the edges (`--drawer-inset`), and a pinned layer's margin is core's own 0, so the frame's padding is the inset. In new-york and nova the frame has no padding and the sheet fills it. Same node ids in every style.
// The demo's `mx-auto w-full max-w-sm` is `inner` (384 px at most, centred); the header is `flex flex-col gap-0.5 p-4 text-center md:gap-1.5` (the group's text-center wins over md:text-left, so the title is centred at every width); the stepper is two `h-8 w-8 rounded-full` outline icon buttons round a `flex-1 text-center` count (`text-7xl font-bold tracking-tighter`) and its unit (`text-[0.70rem] uppercase`); the chart is recharts' BarChart, worked out by hand into one path (DRAWER_GOALS in build-style-reference.ts; the fill is `hsl(var(--foreground))`, which is invalid over the v4 oklch variables, so it falls back to black at opacity .9, as on shadcn's own page).
// `md` is 768 px and core's phone layer ends at 600 px: the header's gap is 6 (md) above the phone layer and 2 on it, so from 601 to 767 px it is 6 where shadcn's is 2 (gap dialog-sm-breakpoint, same root).

const BARS = [400, 300, 200, 300, 200, 278, 189, 239, 300, 200, 278, 189, 349]
// recharts' bars: a band is 342/13 wide in a 352 x 120 box with margin 5, a bar 80% of it, 110 high at 400 (the same worked-out numbers as drawerBars() in packages/base/gate/build-style-reference.ts)
const chartPath = (): string => {
  const band = 342 / 13
  const r = (n: number) => Math.round(n * 1e4) / 1e4
  return BARS.map((v, i) => {
    const [x, y, w, h] = [r(5 + i * band + band * 0.1), r(115 - (v * 110) / 400), r(band * 0.8), r((v * 110) / 400)]
    return `M ${x},${y} h ${w} v ${h} h -${w} Z`
  }).join(' ')
}
// lucide minus and plus (stroke 2, round caps, 24-unit view) as filled capsules: a shape's stroke has butt caps
const MINUS = 'M5 11 H19 A1 1 0 0 1 19 13 H5 A1 1 0 0 1 5 11 Z'
const PLUS = `${MINUS} M11 5 A1 1 0 0 1 13 5 V19 A1 1 0 0 1 11 19 Z`

export function drawerKit(style: StyleName): BlockDef {
  const v = drawerValues[style]
  const { styleOf } = buttonKit(style)
  // nova and rhea draw a button's 1 px edge outside its fill: `size-8` is the border box, so the fill is 2 px less (button.ts `inset`). The bgClip button (g1) has no `edge`: its box is the full 32 px, so this is 0 there.
  const edgeOf = (buttonValues[style] as { edge?: number }).edge ?? 0
  const fg = c(v.fill === 'background' ? 'foreground' : 'popover-foreground')
  const edge = v.shape === 'edge'
  const vh80 = { n: 80, unit: 'vh' as const }

  const sides = (side: 'bottom' | 'top') => ({
    'panel.style.base.pin': side,
    'panel.style.base.move': { x: px(0), y: { n: side === 'bottom' ? 100 : -100, unit: '%' as const } },
    'sheet.style.base.radius': edge ? (side === 'bottom' ? [v.radius, v.radius, 0, 0] : [0, 0, v.radius, v.radius]) : v.radius,
    'sheet.style.base.border': edge ? { width: 1, color: c(v.border.light), sides: [side === 'bottom' ? 'top' : 'bottom'] } : { width: 1, color: c(v.border.light) },
    // vaul's handle is `hidden group-data-[vaul-drawer-direction=bottom]:block`; rhea has none
    ...(side === 'top' || v.handle === null ? { 'handle.style.base.hidden': true } : {}),
  })
  const direction = sides('bottom')

  // the footer is `flex flex-col`: its buttons stretch to the full width (a button's own `fit` width would stop that, and `fill` plus its edge margin overflows by the margin)
  const filled = (s: ReturnType<typeof styleOf>) => {
    const { width: _w, ...base } = s.base ?? {}
    return { ...s, base }
  }
  const btn = (id: string, name: string, label: string, variant: 'default' | 'outline', extra: Partial<Node> = {}): Node => ({ id, kind: 'button', name, slot: {}, props: { label, ...(extra.props ?? {}) }, style: filled(styleOf(variant)) })
  // the stepper's icon: shadcn's `size="icon"` outline button at `h-8 w-8 shrink-0 rounded-full`, its lucide icon a shape in the button, 16 px, 7 px in from the padding box (the button's border box is 32 and the fill 30, so 8 from the border box, centred)
  const stepper = (id: string, name: string, path: string): Node => {
    const s = styleOf('outline', 'icon')
    return {
      id,
      kind: 'button',
      name,
      slot: {},
      props: { label: '' },
      style: { ...s, base: { ...s.base, width: px(32 - 2 * edgeOf), height: px(32 - 2 * edgeOf), radius: 999 } },
      children: [{ id: `${id}icon`, kind: 'shape', name: `${name} icon`, slot: {}, placement: { mode: 'behind', x: 7, y: 7 }, props: { geometry: { type: 'path', d: path, view: [24, 24] }, fill: c('foreground'), label: name }, style: { base: { width: px(16), height: px(16) } } }],
    }
  }
  const centred = (id: string, name: string, level: string, words: string, base: Record<string, unknown>) => text(id, name, level, words, { textAlign: 'center', ...base })

  const sheet: Node = {
    id: 'sheet',
    kind: 'column',
    name: 'Sheet',
    slot: {},
    style: {
      base: {
        size: v.size,
        bg: c(v.fill),
        color: fg,
        radius: edge ? [v.radius, v.radius, 0, 0] : v.radius,
        border: edge ? { width: 1, color: c(v.border.light), sides: ['top'] } : { width: 1, color: c(v.border.light) },
        ...(v.shadow ? { shadow: [{ x: 0, y: 20, blur: 25, spread: -5, color: '#0000001a' }, { x: 0, y: 8, blur: 10, spread: -6, color: '#0000001a' }] } : {}),
        overflow: 'clip',
      },
      ...(v.border.light !== v.border.dark ? { dark: { borderColor: c(v.border.dark) } } : {}),
    },
    children: [
      { id: 'handle', kind: 'column', name: 'Handle', slot: { align: 'center' }, style: { base: { width: px(100), height: px(v.handle?.h ?? 8), margin: [16, 0, 0, 0], radius: 999, bg: c('muted'), ...(v.handle === null ? { hidden: true } : {}) } } },
      {
        id: 'inner',
        kind: 'column',
        name: 'Content',
        slot: { align: 'center' },
        style: { base: { width: 'fill', maxWidth: px(384) } },
        children: [
          {
            id: 'header',
            kind: 'column',
            name: 'Header',
            slot: {},
            style: { base: { padding: v.headerPad, gap: v.headerGap.wide }, phone: { gap: v.headerGap.narrow } },
            children: [
              centred('title', 'Title', 'h2', 'Move Goal', { size: 16, lineHeight: 1.5, weight: v.titleWeight, color: c('foreground'), margin: 0 }),
              centred('description', 'Description', 'p', 'Set your daily activity goal.', { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') }),
            ],
          },
          {
            id: 'body',
            kind: 'column',
            name: 'Body',
            slot: {},
            style: { base: { padding: [16, 16, 0, 16] } },
            children: [
              {
                id: 'counter',
                kind: 'row',
                name: 'Stepper',
                slot: {},
                style: { base: { align: 'center', justify: 'center', gap: 8 }, phone: { direction: 'row' } },
                children: [
                  stepper('minus', 'Decrease', MINUS),
                  {
                    id: 'goalbox',
                    kind: 'column',
                    name: 'Goal',
                    slot: { grow: 1 },
                    style: { base: {} },
                    children: [
                      centred('goal', 'Goal', 'p', '350', { size: 72, lineHeight: 1, weight: 700, margin: 0, letterSpacing: -0.05, color: c('foreground') }),
                      centred('unit', 'Unit', 'p', 'Calories/day', { size: 11.2, lineHeight: v.unitLine, weight: 400, margin: 0, upper: true, color: c('muted-foreground') }),
                    ],
                  },
                  stepper('plus', 'Increase', PLUS),
                ],
              },
              { id: 'chart', kind: 'shape', name: 'Chart', slot: {}, props: { geometry: { type: 'path', d: chartPath(), view: [352, 120] }, fill: '#000000', label: 'Daily calorie goal, 13 days' }, style: { base: { margin: [12, 0, 0, 0], width: 'fill', height: px(120), opacity: 0.9 } } },
            ],
          },
          {
            id: 'footer',
            kind: 'column',
            name: 'Footer',
            slot: {},
            style: { base: { padding: v.footerPad, gap: 8, align: 'stretch' } },
            children: [btn('submit', 'Submit', 'Submit', 'default'), btn('cancel', 'Cancel', 'Cancel', 'outline', { props: { command: 'close', opens: 'panel' } as never })],
          },
        ],
      },
    ],
  }

  const tree: Node = {
    id: 'root',
    kind: 'column',
    name: 'Drawer',
    slot: {},
    // the block is its trigger (the panel is a fixed layer): as wide as the button, as shadcn's trigger sits in a column with items-start
    style: { base: { width: 'fit' } },
    children: [
      { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Drawer', command: 'show-modal', opens: 'panel' }, style: styleOf('outline') },
      {
        id: 'panel',
        kind: 'column',
        name: 'Drawer',
        slot: {},
        props: { layer: 'dialog', closedby: 'any' },
        style: {
          base: {
            pin: 'bottom',
            maxHeight: vh80,
            padding: v.inset,
            bg: TRANSPARENT,
            border: { width: 0, color: c('border') },
            backdrop: v.overlay,
            overflow: 'visible',
            move: { x: px(0), y: { n: 100, unit: '%' } },
            transition: { what: 'all', ms: v.ms, ease: 'out', opening: true },
          },
          open: { move: { x: px(0), y: px(0) } },
        },
        children: [sheet],
      },
    ],
  }

  const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.drawer',
    version: 1,
    name: 'Drawer',
    category: 'containers',
    guide:
      "A button that opens a drawer: a modal sheet sliding up from the bottom edge over a dimmed backdrop (shadcn's Move Goal demo: title, description, a stepper with a count, a bar chart, Submit, Cancel). Site only: a surface refuses a layer. Settings: label, title, description, goal, unit, submitLabel, cancelLabel, direction (bottom or top). The stepper does not change the count. Escape, Cancel and a click outside close it.",
    looks: [{ id: 'default', name: 'Default', tree }],
    settings: [
      text1('label', 'Trigger label', 'trigger.props.label'),
      text1('title', 'Title', 'title.props.runs'),
      text1('description', 'Description', 'description.props.runs'),
      text1('goal', 'Count', 'goal.props.runs'),
      text1('unit', 'Count caption', 'unit.props.runs'),
      text1('submitLabel', 'Submit label', 'submit.props.label'),
      text1('cancelLabel', 'Cancel label', 'cancel.props.label'),
      { key: 'direction', label: 'Direction', type: 'select', options: [{ label: 'Bottom', value: 'bottom' }, { label: 'Top', value: 'top' }], actions: [{ do: 'choose', options: chooseOf({ bottom: direction, top: sides('top') }), default: 'bottom' }] },
    ],
  }
}

export const drawer: BlockDef = drawerKit('new-york')
