import type { BlockDef, Node, Setting } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { iconNode, px, write } from './ai.ts'
import { c } from '../palette.ts'
import { chooseOf } from './style.ts'
import { buttonKit } from './button.ts'
import { traceParts } from './trace.ts'

// shadcn.ai.file-tree: ui.shadcn.com/docs/ai-elements/radix/file-tree. shadcn has no file-tree file: a folder is a `Collapsible` (`group/folder`) whose trigger is a ghost sm Button (`w-full justify-start font-normal`, a chevron that turns 90 degrees, a folder icon, the name) over a `ml-4 flex flex-col` of more folders and file Buttons (a file icon and the name).
// Each row is shadcn.button's ghost sm in the style (its radius, height, padding, gap and hover) as a row of icons and a name, with a transparent button over it that takes the click, the ring and the screen reader's name (core's button holds one icon, and none that turns; the same as shadcn.trace's rows). A folder holds `expanded` (a nested folder its own: core refuses a state held by a node around it); the files do nothing as inserted (type button).
// A fixed tree of three levels, as the docs' demo: app (layout.tsx, page.tsx) and components (ui (button.tsx), login-form.tsx). Recursion is not data in a block: a deeper tree is more rows of the same shape.
const NAMES = ['app', 'layout.tsx', 'page.tsx', 'components', 'ui', 'button.tsx', 'login-form.tsx']
const FILES = [2, 3, 6, 7]
const KINDS = ['folder', 'file', 'file', 'folder', 'folder', 'file', 'file'] as const

export function fileTreeKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const P = traceParts(style)
  const rowStyle = (folder: boolean) => {
    const st = styleOf('ghost', 'sm')
    st.base = { ...st.base, position: 'relative', width: 'fill', justify: 'start', weight: 400, gap: 4 } as never
    // an open folder's trigger has no fill at rest (`aria-expanded:bg-transparent`) and keeps the hover fill; the base ghost button has none at rest
    // the ring and the press belong to the transparent button over the row (a row takes neither)
    const { pressed: _p, focus: _f, darkFocus: _d, ...rest } = st
    return { ...rest, phone: { direction: 'row' } } as NonNullable<Node['style']>
  }
  const label = (n: number, kind: 'folder' | 'file'): Node => {
    const t = P.text(`n${n}`, 'Name', NAMES[n - 1])
    t.style = { base: { size: 14, lineHeight: 20 / 14, nowrap: true } } as never
    void kind
    return t
  }
  const cover = (n: number, on?: Node['on']): Node => {
    const o = P.overlay(`c${n}`, NAMES[n - 1], { props: {}, ...(on ? { on } : {}) } as Partial<Node>)
    o.props = { label: NAMES[n - 1], type: 'button', iconOnly: true, ...(KINDS[n - 1] === 'folder' ? { icon: 'chevron-right' } : { icon: 'chevron-right' }) }
    o.style = { ...o.style, base: { ...o.style!.base, radius: 18 } as never }
    return o
  }
  const file = (n: number): Node => ({ id: `r${n}`, kind: 'row', name: 'File', slot: {}, style: rowStyle(false), children: [iconNode(`i${n}`, 'file'), label(n, 'file'), cover(n)] })
  const folder = (n: number, state: string, open: boolean, content: Node[]): Node => ({
    id: `f${n}`,
    kind: 'column',
    name: 'Folder',
    slot: {},
    state: [{ name: state, values: 'on-off', initial: open ? 'on' : 'off' }],
    style: { base: { width: 'fill', gap: 0 } },
    children: [
      {
        id: `r${n}`,
        kind: 'row',
        name: 'Folder row',
        slot: {},
        style: rowStyle(true),
        children: [
          { ...P.icon(`k${n}`, 'chevron-right', { transition: { what: 'transform', ms: 150, ease: 'smooth' } }, [{ state, is: 'on', decl: { rotate: 90 } }]) },
          iconNode(`i${n}`, 'folder'),
          label(n, 'folder'),
          cover(n, [{ on: 'click', do: { toggle: state } }]),
        ],
      },
      { id: `d${n}`, kind: 'column', name: 'Contents', slot: {}, style: { base: { hidden: true, margin: [0, 0, 0, 16], gap: 0 }, when: [{ state, is: 'on', decl: { hidden: false } }] }, children: content },
    ],
  })
  const tree = (open: boolean, selected = 0): Node => write({
    id: 'root',
    kind: 'column',
    name: 'File tree',
    slot: {},
    style: { base: { width: 'fill', gap: 0, size: 14, lineHeight: 20 / 14 } },
    children: [folder(1, 'expanded', open, [file(2), file(3)]), folder(4, 'expanded2', open, [folder(5, 'expanded3', open, [file(6)]), file(7)])],
  }, selected ? SELECT(selected) : {})
  // the demo marks button.tsx as the file in view: `bg-accent text-accent-foreground` on its Button (hover still takes bg-muted)
  const SELECT = (n: number) => ({ [`r${n}.style.base.bg`]: c('accent'), [`r${n}.style.base.color`]: c('accent-foreground') })
  const selectable = chooseOf({ none: {}, ...Object.fromEntries(FILES.map((n) => [NAMES[n - 1], SELECT(n)])) })
  const settings: Setting[] = [
    ...NAMES.map((w, i): Setting => ({ key: i === 0 ? 'name' : `name${i + 1}`, label: `Name ${i + 1}: ${w}`, type: 'text', actions: [{ do: 'set', path: `n${i + 1}.props.runs` }] })),
    { key: 'selected', label: 'File in view', type: 'select', options: ['none', ...FILES.map((n) => NAMES[n - 1])].map((value) => ({ label: value, value })), actions: [{ do: 'choose', options: selectable, default: 'none' }] },
    ...NAMES.map((w, i): Setting => ({ key: i === 0 ? 'rowName' : `rowName${i + 1}`, label: `Screen reader name ${i + 1}: ${w}`, type: 'text', actions: [{ do: 'set', path: `c${i + 1}.props.label` }] })),
  ]
  return {
    id: 'shadcn.ai.file-tree',
    version: 1,
    name: 'File tree',
    category: 'content',
    guide:
      'A tree of folders and files, three levels deep: app (layout.tsx, page.tsx) and components (ui (button.tsx), login-form.tsx). Looks: open (every folder open, button.tsx in view, as in the docs demo) and closed. Setting selected: which file is in view (a muted accent fill). Settings name to name7 (the words) and rowName to rowName7 (the names a screen reader reads: keep them equal). Folders open on click or Enter; files do nothing as inserted (type button).',
    looks: [
      { id: 'open', name: 'Open', tree: tree(true, 6) },
      { id: 'closed', name: 'Closed', tree: tree(false) },
    ],
    settings,
  }
}
export const fileTreeBlock: BlockDef = fileTreeKit('new-york')
void px
