import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { scripted } from './scripted.ts'

// shadcn.resizable: shadcn v4 resizable.tsx at c666d3cf (react-resizable-panels), the docs' previews. new-york sizes are the v4 examples' (max-w-md md:min-w-[450px]), nova and rhea what ui.shadcn.com/docs/components/base/resizable shows (max-w-sm, read 2026-12-28).
// Core has no splitter, so the island `shadcn-resizable` (src/islands/resizable.ts) drags the handles (pointer, arrows, Home, End) and names them as separators. Without script the panels stand at these sizes.
type Panel = string | Group
type Group = { dir: 'row' | 'column'; sizes: [number, number]; panels: [Panel, Panel] }

const LOOKS: Record<string, { name: string; grip: boolean; group: Group; height: Record<'new-york' | 'other', number> }> = {
  default: { name: 'Default', grip: true, height: { 'new-york': 202, other: 240 }, group: { dir: 'row', sizes: [50, 50], panels: ['One', { dir: 'column', sizes: [25, 75], panels: ['Two', 'Three'] }] } },
  handle: { name: 'Handle', grip: true, height: { 'new-york': 200, other: 208 }, group: { dir: 'row', sizes: [25, 75], panels: ['Sidebar', 'Content'] } },
  vertical: { name: 'Vertical', grip: false, height: { 'new-york': 200, other: 208 }, group: { dir: 'column', sizes: [25, 75], panels: ['Header', 'Content'] } },
}
/** The smallest and largest share a panel can be dragged to, in percent: the group's `data-s-min` and `data-s-max`, which the island reads. */
const MIN = ['0', '10', '20', '25', '30']
const MAX = ['100', '90', '80', '75', '70']

const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

export function resizableKit(style: StyleName): BlockDef {
  const ny = style === 'new-york'
  const tree = (look: string): Node => {
    const { grip, group, height } = LOOKS[look]
    let n = 0
    const handle = (id: string, dir: Group['dir']): Node => {
      const across = dir === 'row'
      const mark = ny ? { w: across ? 12 : 16, h: across ? 16 : 12 } : { w: across ? 4 : 24, h: across ? 24 : 4 }
      return {
        id,
        kind: 'column',
        name: 'Handle',
        slot: {},
        state: [
          { name: 'handle', values: ['x', 'y'], initial: across ? 'x' : 'y' },
          { name: 'focus', values: ['off', 'on'], initial: 'off' },
        ],
        style: {
          base: { position: 'relative', z: 1, bg: c('border'), ...(across ? { width: px(1), minWidth: px(1) } : { width: 'fill', height: px(1), minHeight: px(1) }) },
          when: [{ state: 'focus', is: 'on', decl: { shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: c('ring') }] } }],
        } as never,
        children: [
          {
            id: `${id}g`,
            kind: 'column',
            name: 'Grip',
            slot: {},
            style: {
              base: { position: 'absolute', inset: { left: pct(50), top: pct(50) }, width: px(mark.w), height: px(mark.h), margin: [-mark.h / 2, 0, 0, -mark.w / 2], bg: c('border'), radius: ny ? 2 : mark.w < mark.h ? mark.w / 2 : mark.h / 2, ...(ny ? { border: { width: 1, color: c('border') }, justify: 'center', align: 'center' } : {}), ...(grip ? {} : { hidden: true }) },
            } as never,
            // the same nodes in every style (styles.spec.ts): nova's and rhea's grip is a plain bar
            children: [dots(`${id}d`, across, !ny || !grip)],
          },
        ],
      }
    }
    const build = (g: Group, id: string, size: Record<string, unknown>, top: boolean): Node => {
      const across = g.dir === 'row'
      const panel = (p: Panel, share: number): Node => {
        const nid = `p${++n}`
        const at = { [across ? 'width' : 'height']: pct(share), minWidth: px(0), minHeight: px(0) }
        if (typeof p !== 'string') return build(p, nid, at, false)
        return {
          id: nid,
          kind: 'column',
          name: 'Panel',
          slot: {},
          style: { base: { ...at, justify: 'center', align: 'center', overflow: 'clip' } as never },
          children: [{ id: `${nid}t`, kind: 'text', name: 'Panel text', slot: {}, props: { level: 'p', runs: [{ text: p }] }, style: { base: { margin: 0, size: 15, lineHeight: 1.75, weight: 600 } } }],
        }
      }
      return {
        id,
        kind: g.dir,
        name: top ? 'Panels' : 'Group',
        slot: {},
        // one pair of limits for the whole block: a state name is held once on a path, and the island reads the nearest
        ...(top ? { state: [{ name: 'min', values: MIN, initial: '0' }, { name: 'max', values: MAX, initial: '100' }] } : {}),
        // core lays a row out as a column on a phone unless told otherwise
        style: { base: { ...size, gap: 0, align: 'stretch', ...(across ? { wrap: false } : {}) }, ...(across ? { phone: { direction: 'row' } } : {}) } as never,
        children: [panel(g.panels[0], g.sizes[0]), handle(`${id}h`, g.dir), panel(g.panels[1], g.sizes[1])],
      }
    }
    const picture = build(group, 'root', { width: px(ny ? 450 : 384), maxWidth: pct(100), height: px(height[ny ? 'new-york' : 'other']), border: { width: 1, color: c('border') }, radius: 10, overflow: 'clip' }, true)
    // the group's width stands on the block's root, so that a narrow page shrinks it through the island
    const { width, maxWidth, ...base } = picture.style!.base as Record<string, unknown>
    const group2: Node = { ...picture, id: 'group', style: { ...picture.style, base: { ...base, width: 'fill' } as never } }
    return { id: 'root', kind: 'column', name: 'Resizable', slot: {}, style: { base: { width, maxWidth } as never }, children: [scripted('resizable', [group2], { width: 'fill' })] }
  }
  const settings: Setting[] = [
    { key: 'min', label: 'Smallest panel (%)', type: 'select', options: MIN.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: 'group.state.0.initial' }] },
    { key: 'max', label: 'Largest first panel (%)', type: 'select', options: MAX.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: 'group.state.1.initial' }] },
  ]
  return {
    id: 'shadcn.resizable',
    version: 1,
    name: 'Resizable',
    category: 'containers',
    guide:
      "Two panels and a handle to resize them: drag it, or focus it and use the arrow keys, Home and End. Looks: default (two panels, the second split top and bottom), handle (a narrow sidebar with a grip), vertical (header and content). Put your own blocks in the panels. Settings: min and max (the first panel's limits, percent). Without script the panels stand at their sizes. Site only.",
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
