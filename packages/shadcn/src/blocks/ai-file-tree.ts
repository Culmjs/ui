import type { BlockDef, Node, Setting } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { write } from './ai.ts'
import { iconShape } from './icon-shape.ts'
import { c } from '../palette.ts'
import { chooseOf } from './style.ts'
import { buttonKit } from './button.ts'

// shadcn.ai.file-tree: ui.shadcn.com/docs/ai-elements/radix/file-tree. shadcn has no file-tree file: a folder is a `Collapsible` (`group/folder`) whose trigger is a ghost sm Button (`w-full justify-start font-normal`, a chevron that turns 90 degrees, a folder icon, the name) over a `ml-4 flex flex-col` of more folders and file Buttons (a file icon and the name).
// Each row is shadcn.button's ghost sm in the style (its radius, height, padding, gap and hover) as a row of icons and a name, with a transparent button over it that takes the click, the ring and the screen reader's name (core's button holds one icon, and none that turns; the same as shadcn.trace's rows). A folder holds `expanded` (a nested folder its own: core refuses a state held by a node around it); the files do nothing as inserted (type button).
// A fixed tree of three levels, as the docs' demo: app (layout.tsx, page.tsx) and components (ui (button.tsx), login-form.tsx). Recursion is not data in a block: a deeper tree is more rows of the same shape.
const NAMES = ['app', 'layout.tsx', 'page.tsx', 'components', 'ui', 'button.tsx', 'login-form.tsx']
const FILES = [2, 3, 6, 7]

export function fileTreeKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  // shadcn's row is a Button: here too, a real button (its own ring with the border colour, hover, label for a screen reader) whose icons are shapes behind its label (the sidebar's rows), the label starting after them
  const row = (n: number, folder: boolean, extra: Partial<Node> = {}): Node => {
    const st = styleOf('ghost', 'sm')
    st.base = { ...st.base, width: 'fill', justify: 'start', weight: 400, padding: [0, 12, 0, folder ? 52 : 32] } as never
    // the icons are decoration: the row's name is its words
    const deco = (x: Node): Node => ({ ...x, props: { ...x.props, label: '' } })
    // the icons sit in the middle of the row, whose height is the style's (inside its border, where it has one)
    const base = st.base as { height: { n: number }; border?: unknown }
    const y = (base.height.n - 16) / 2 - (base.border ? 1 : 0)
    const icons: Node[] = (folder
      ? [iconShape(`k${n}`, 'chevron-right', 12, y), iconShape(`i${n}`, 'folder', 32, y)]
      : [iconShape(`i${n}`, 'file', 12, y)]).map(deco)
    return { id: `r${n}`, kind: 'button', name: folder ? 'Folder' : 'File', slot: {}, props: { label: NAMES[n - 1], type: 'button' } as never, style: st, children: icons, ...extra }
  }
  const file = (n: number): Node => row(n, false)
  // the chevron turns 90 degrees as the folder opens (shadcn: transition-transform, group-data-[state=open]/folder:rotate-90)
  const turn = (r: Node, state: string): Node => {
    const k = r.children![0]
    k.style = { base: { ...k.style!.base, transition: { what: 'transform', ms: 150, ease: 'smooth' } } as never, when: [{ state, is: 'on', decl: { rotate: 90 } }] } as never
    return r
  }
  const folder = (n: number, state: string, open: boolean, content: Node[]): Node => ({
    id: `f${n}`,
    kind: 'column',
    name: 'Folder',
    slot: {},
    state: [{ name: state, values: 'on-off', initial: open ? 'on' : 'off' }],
    style: { base: { width: 'fill', gap: 0 } },
    children: [
      turn(row(n, true, { on: [{ on: 'click', do: { toggle: state } }] }), state),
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
    ...NAMES.map((w, i): Setting => ({ key: i === 0 ? 'name' : `name${i + 1}`, label: `Name ${i + 1}: ${w}`, type: 'text', actions: [{ do: 'set', path: `r${i + 1}.props.label` }] })),
    { key: 'selected', label: 'File in view', type: 'select', options: ['none', ...FILES.map((n) => NAMES[n - 1])].map((value) => ({ label: value, value })), actions: [{ do: 'choose', options: selectable, default: 'none' }] },
  ]
  return {
    id: 'shadcn.ai.file-tree',
    version: 1,
    name: 'File tree',
    category: 'content',
    guide:
      'A tree of folders and files, three levels deep: app (layout.tsx, page.tsx) and components (ui (button.tsx), login-form.tsx). Looks: open (every folder open, button.tsx in view, as in the docs demo) and closed. Setting selected: which file is in view (a muted accent fill). Settings name to name7 (the words, and the name a screen reader reads). Folders open on click or Enter; files do nothing as inserted (type button).',
    looks: [
      { id: 'open', name: 'Open', tree: tree(true, 6) },
      { id: 'closed', name: 'Closed', tree: tree(false) },
    ],
    settings,
  }
}
export const fileTreeBlock: BlockDef = fileTreeKit('new-york')
