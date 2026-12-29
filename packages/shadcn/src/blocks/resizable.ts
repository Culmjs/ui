import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.resizable: shadcn v4 resizable.tsx at c666d3cf (react-resizable-panels), the docs' previews. new-york sizes are the v4 examples' (max-w-md md:min-w-[450px]), nova and rhea what ui.shadcn.com/docs/components/base/resizable shows (max-w-sm, read 2026-12-28).
// Core has no splitter. Each handle alone sits in an island `shadcn-resizable` (src/islands/resizable.ts), between two panels that are core's own nodes,
// so any block fits into a panel. Without script the panels stand at these sizes.
type Panel = string | Group
type Group = { dir: 'row' | 'column'; sizes: [number, number]; panels: [Panel, Panel]; mirrored?: boolean }

const LOOKS: Record<string, { name: string; grip: boolean; group: Group; height: Record<'new-york' | 'other', number> }> = {
  default: { name: 'Default', grip: true, height: { 'new-york': 202, other: 240 }, group: { dir: 'row', sizes: [50, 50], panels: ['One', { dir: 'column', sizes: [25, 75], panels: ['Two', 'Three'] }] } },
  handle: { name: 'Handle', grip: true, height: { 'new-york': 200, other: 208 }, group: { dir: 'row', sizes: [25, 75], panels: ['Sidebar', 'Content'] } },
  vertical: { name: 'Vertical', grip: false, height: { 'new-york': 200, other: 208 }, group: { dir: 'column', sizes: [25, 75], panels: ['Header', 'Content'] } },
  // resizable-rtl.tsx: the demo from the right. Core has no direction for a box, so it is the setting `rtl` that says which kind of site it stands on
  rtl: { name: 'Right to left', grip: true, height: { 'new-york': 202, other: 208 }, group: { dir: 'row', sizes: [50, 50], mirrored: true, panels: ['واحد', { dir: 'column', sizes: [25, 75], panels: ['اثنان', 'ثلاثة'] }] } },
}
/** The smallest and largest share the first panel can be dragged to, in percent. */
const MIN = ['0', '10', '20', '25', '30']
const MAX = ['100', '90', '80', '75', '70']

const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

export function resizableKit(style: StyleName): BlockDef {
  const ny = style === 'new-york'
  const tree = (look: string): Node => {
    const { group, height } = LOOKS[look]
    // new-york's demo has no grips (shadcn's resizable-demo-with-handle is the setting `grip`)
    const grip = LOOKS[look].grip && !(ny && look === 'default')
    const rtl = !!group.mirrored
    let n = 0
    let h = 0
    const handle = (dir: Group['dir'], top: boolean): Node => {
      const across = dir === 'row'
      const mark = ny ? { w: across ? 12 : 16, h: across ? 16 : 12 } : { w: across ? 4 : 24, h: across ? 24 : 4 }
      const id = `h${++h}`
      // the line is a border, not a fill: forced colours paint it. The grip hangs over it, centred by the line's own flex, not by an inset
      const node: Node = {
        id,
        kind: 'column',
        name: 'Handle',
        slot: {},
        state: [
          { name: 'handle', values: ['x', 'y'], initial: across ? 'x' : 'y' },
          { name: 'focus', values: ['off', 'on'], initial: 'off' },
        ],
        style: {
          base: { gap: 0, justify: 'center', align: 'center', border: { width: 1, color: c('border'), sides: [across ? 'left' : 'top'] }, ...(across ? { width: px(1), minWidth: px(1), height: 'fill' } : { width: 'fill', height: px(1), minHeight: px(1) }) },
          // New York's ring stands 1 px off the line, on white in both schemes as the live page draws it
          when: [{ state: 'focus', is: 'on', decl: { shadow: (ny ? ['#ffffff' as const, c('ring')] : [c('ring')]).map((color, i) => ({ x: 0, y: 0, blur: 0, spread: i + 1, color })) } }],
        } as never,
        children: [
          {
            id: `${id}g`,
            kind: 'column',
            name: 'Grip',
            slot: {},
            style: {
              // the margin makes up for the line's border, which leaves its content box no width; a right-to-left page mirrors both
              base: { position: 'absolute', width: px(mark.w), height: px(mark.h), margin: across ? [0, 1, 0, 0] : [0, 0, 1, 0], bg: c('border'), border: { width: 1, color: ny ? c('border') : TRANSPARENT }, radius: ny ? 2 : mark.w < mark.h ? mark.w / 2 : mark.h / 2, ...(ny ? { justify: 'center', align: 'center' } : {}), ...(grip ? {} : { hidden: true }) },
            } as never,
            // the same nodes in every style (styles.spec.ts): nova's and rhea's grip is a plain bar
            children: [dots(`${id}d`, across, !ny)],
          },
        ],
      }
      return {
        // `bar`: the outer handle between columns, which the `rtl` setting orders
        id: top && across ? 'bar' : `${id}i`,
        kind: 'island',
        name: 'Script',
        slot: {},
        // the handle's name for a screen reader (a site's own words) and, on the outer handle, its first panel's limits
        props: { island: 'shadcn-resizable', settings: { name: 'Resize', ...(top ? { min: '0', max: '100' } : {}) } },
        style: { base: (across ? { width: px(1), minWidth: px(1) } : { width: 'fill', height: px(1), minHeight: px(1) }) as never },
        children: [node],
      } as Node
    }
    const build = (g: Group, id: string, size: Record<string, unknown>, top: boolean): Node => {
      // the outer handle is numbered before the panels' own
      const bar = handle(g.dir, top)
      const across = g.dir === 'row'
      const panel = (p: Panel, share: number): Node => {
        // a row group's own two panels have ids of their own: the `rtl` setting orders them, and a column's stay as they are
        const nid = top && across ? `e${++n}` : `p${++n}`
        const at = { [across ? 'width' : 'height']: pct(share), minWidth: px(0), minHeight: px(0) }
        const tall = top && p === g.panels[0] && typeof g.panels[1] !== 'string'
        // clipped: a group dragged shut would show a piece of its grip
        if (typeof p !== 'string') return build(p, nid, { ...at, overflow: 'clip' }, false)
        return {
          id: nid,
          kind: 'column',
          name: 'Panel',
          slot: {},
          // what a site puts in a panel stands as on the live page: at the top, stretched across, cut at the panel's end
          style: { base: { ...at, gap: 0, align: 'stretch', overflow: 'clip' } as never },
          // shadcn's box around the word (`flex h-full items-center justify-center p-6`, in the demo's first panel `h-[200px]`):
          // a block that takes the word's place is centred, one that takes the box's place is not, both as in shadcn's source.
          // As live's `p-6` box it is never under 48 px wide and starts where the panel does, so a narrow panel cuts the word at its end.
          // The 48 px are a minimum, not side padding: a site without core's centred width would break `Sidebar` in 96 px less 48.
          // Drawn from the right (`rtl` = mirror) the panel still reads left to right: `align: end` is what starts the box at the right
          children: [{
            id: `${nid}c`,
            kind: 'column',
            name: 'Panel content',
            slot: { ...(tall ? {} : { grow: 1 }), ...(rtl ? { align: 'end' } : {}) },
            style: { base: { gap: 0, justify: 'center', align: 'center', width: 'fill', minWidth: px(48), padding: [24, 0, 24, 0], minHeight: px(tall ? 200 : 0), ...(tall ? { height: px(200) } : {}) } as never },
            children: [{ id: `${nid}t`, kind: 'text', name: 'Panel text', slot: {}, props: { level: 'p', runs: [{ text: p }], ...(rtl ? { dir: 'rtl' } : {}) }, style: { base: { margin: 0, textAlign: 'center', size: ny ? 16 : 15, lineHeight: ny ? 1.5 : 1.75, weight: 600 } as never } }],
          }],
        } as Node
      }
      return {
        id,
        kind: g.dir,
        name: top ? 'Panels' : 'Group',
        slot: {},
        // core lays a row out as a column on a phone unless told otherwise
        style: { base: { ...size, gap: 0, align: 'stretch', ...(across ? { wrap: false } : {}) }, ...(across ? { phone: { direction: 'row' } } : {}) } as never,
        children: [panel(g.panels[0], g.sizes[0]), bar, panel(g.panels[1], g.sizes[1])],
      }
    }
    const picture = build(group, 'panels', { width: px(ny ? 450 : 384), maxWidth: pct(100), height: px(height[ny ? 'new-york' : 'other']), border: { width: 1, color: c('border') }, radius: 10, overflow: 'clip' }, true)
    // written first panel first, and drawn from the right by `order`: what is read out and tabbed through stays in the panels' own order
    const drawn = rtl ? { ...picture, children: picture.children!.map((k, i) => ({ ...k, style: { ...k.style, base: { ...k.style?.base, order: -i } as never } })) } : picture
    // in a column that starts its child: a `centreMaxWidth` site puts a max-width block in the middle of a box or a column with no `align` (centred-site.spec), and a root with an `align` of its own cannot be put in a box
    return { id: 'root', kind: 'column', name: 'Resizable', slot: {}, style: { base: { width: 'fill', gap: 0, align: 'start' } }, children: [drawn] } as Node
  }
  // both options write the outer handle's island as it is: a row look has that node, so it reads one of them, and a column, where an order changes
  // nothing, reads neither (hence no default, which the type asks for) and is not offered the setting. A choice clears every path it names first
  const order = Object.fromEntries(['e1', 'bar', 'e2'].map((id, i) => [`${id}.style.base.order`, -i]))
  const row = { 'bar.props.island': 'shadcn-resizable' }
  const ends = ['e1c', 'e2c', 'p3c', 'p4c'].map((id) => `${id}.slot.align`)
  const rtlOrder = { mirror: { write: { ...order, ...row, ...Object.fromEntries(ends.map((p) => [p, 'end'])) } }, site: { write: row, remove: [...Object.keys(order), ...ends] } }
  const settings: Setting[] = [
    { key: 'min', label: 'Smallest either panel beside the main handle (%)', type: 'select', options: MIN.map((value) => ({ label: value, value })), actions: ['bar', 'h1i'].map((id) => ({ do: 'set' as const, path: `${id}.props.settings.min` })) },
    { key: 'max', label: 'Largest first panel beside the main handle (%)', type: 'select', options: MAX.map((value) => ({ label: value, value })), actions: ['bar', 'h1i'].map((id) => ({ do: 'set' as const, path: `${id}.props.settings.max` })) },
    { key: 'name', label: 'Handle name', type: 'text', actions: ['bar', 'h1i', 'h2i'].map((id) => ({ do: 'set' as const, path: `${id}.props.settings.name` })) },
    { key: 'grip', label: 'Grip on the handles', type: 'switch', invert: true, actions: ['h1g', 'h2g'].map((id) => ({ do: 'set' as const, path: `${id}.style.base.hidden` })) },
    {
      key: 'rtl', label: 'Right to left', type: 'select', options: [{ label: 'Drawn from the right, on a left-to-right site', value: 'mirror' }, { label: 'As the site reads (a right-to-left site mirrors it)', value: 'site' }],
      actions: [{ do: 'choose', options: rtlOrder, default: undefined as never }],
    },
  ]
  return {
    id: 'shadcn.resizable',
    version: 1,
    name: 'Resizable',
    category: 'containers',
    guide:
      "Two panels and a handle: drag it, or focus it and press arrows, Home, End. Looks: default, handle, vertical, rtl (set rtl=site on a right-to-left site). Own block: remove Panel content, insert into Panel (cut at its edge); inside Panel content it is centred. Long content: shadcn.scroll-area at the panel's height. Settings: grip, min (either panel beside the main handle, percent), max (the first), name, rtl. A handle you add is unlimited unless its island settings say min and max. Site only.",
    looks: Object.entries(LOOKS).map(([id, l]) => ({ id, name: l.name, tree: tree(id) })),
    settings,
  }
}

/** New York's grip-vertical: lucide's six dots at 10 px, turned in a column group. */
function dots(id: string, across: boolean, hidden: boolean): Node {
  const at = [9, 15].flatMap((x) => [5, 12, 19].map((y) => (across ? [x, y] : [y, x])))
  // lucide's circles as they are: radius 1 with a 2 wide stroke
  const d = at.map(([x, y]) => `M${x + 1} ${y}a1 1 0 1 1-2 0a1 1 0 1 1 2 0Z`).join('')
  return { id, kind: 'shape', name: 'Grip dots', slot: {}, props: { geometry: { type: 'path', d, view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 }, label: 'grip' }, style: { base: { width: px(10), height: px(10), ...(hidden ? { hidden: true } : {}) } } } as never
}

export const resizableBlock: BlockDef = resizableKit('new-york')
