import type { BlockDef, Node, StateDecl } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { lucideShape } from './lucide.ts'
import { screen, screenParts, limitSentence } from './sidebar-screens.ts'
import { ellipsize, placeholders, type Group, type Spec } from './sidebar.ts'
import { rowName, word } from './sidebar-settings.ts'

// shadcn's sidebar-11 (apps/v4/registry/new-york-v4/blocks/sidebar-11 at c666d3cf; Nova and Rhea take bases/base): a group of changed files (a badge each) and a file tree whose folders open and close.
// The tree is FLAT: shadcn nests a SidebarMenuSub in each folder, and core's 12 levels cannot hold that (gap sidebar-tree-flat). Here the tree is one list of rows, each indented by its depth (margins), one state per folder, and a row is hidden by the state of each of its ancestors, so closing a folder and opening it again leaves the folders inside as they were (each has its own state, as each Collapsible has its own).
// What shadcn's nested lists draw is drawn by the rows: the 2 px of padding at the start and end of every list (`py-0.5`) are the rows' margins (the first child of a folder 2 px below it, the last row of a list 2 px more above the next), and the rule of each level (`border-l`) is a 1 px box placed behind every row of that level, as tall as the row and the gap above it, so the rule is one line.
type T = string | T[]
const TREE: T[] = [
  ['app', ['api', ['hello', ['route.ts']], 'page.tsx', 'layout.tsx', ['blog', ['page.tsx']]]],
  ['components', ['ui', 'button.tsx', 'card.tsx'], 'header.tsx', 'footer.tsx'],
  ['lib', ['util.ts']],
  ['public', 'favicon.ico', 'vercel.svg'],
  '.eslintrc.json',
  '.gitignore',
  'next.config.js',
  'tailwind.config.js',
  'package.json',
  'README.md',
]
const CHANGES: [string, string][] = [['README.md', 'M'], ['api/hello/route.ts', 'U'], ['app/layout.tsx', 'M']]
type Row = { name: string; depth: number; folder: boolean; open: boolean; fold: string; ancestors: string[]; end: number }
const rowsOf = (): Row[] => {
  const out: Row[] = []
  const walk = (x: T, depth: number, anc: string[]): void => {
    const [name, ...items] = Array.isArray(x) ? x : [x]
    const i = out.length
    const folder = items.length > 0
    out.push({ name: name as string, depth, folder, open: name === 'components' || name === 'ui', fold: `ft${i}`, ancestors: anc, end: 0 })
    if (folder) for (const k of items) walk(k, depth + 1, [...anc, `ft${i}`])
    out[i].end = out.length
  }
  TREE.forEach((x) => walk(x, 0, []))
  return out
}
const px = (n: number) => ({ n, unit: 'px' as const })

export function sidebar11Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const { sp, v } = p
  const R = rowsOf()
  const tree = (pre: string): Node => {
    const states: StateDecl[] = R.filter((r) => r.folder).map((r) => ({ name: r.fold, values: 'on-off', initial: r.open ? 'on' : 'off' }) as StateDecl)
    const rows = R.map((r, i): Node => {
      const d = r.depth
      const id = `${pre}t${i}`
      const first = i > 0 && R[i - 1].folder && R[i - 1].depth === d - 1
      // the rows of the top level are `SidebarMenu`'s gap apart (4, 0 in Nova, 2 in Rhea), the rows of a folder `SidebarMenuSub`'s 4, and the first of a folder 2 (its `py-0.5`)
      const mt = i === 0 ? 0 : first ? 2 : d === 0 ? v.menuGap : 4
      const nd = R[r.end]?.depth ?? 0
      const ends = Math.max(0, d - nd)
      const btn = sp.button({ id: `${id}b`, label: r.name, link: !r.folder, fold: r.folder ? r.fold : undefined, current: r.name === 'button.tsx', kind: 'offcanvas', shape: false })
      const shapes: Node[] = r.folder
        ? [
            { ...lucideShape(`${id}ch`, 'chevron-right', v.button.iconPad, 8), style: { base: { width: px(16), height: px(16), transition: { what: 'transform', ms: 150, ease: 'smooth' } }, when: [{ state: r.fold, is: 'on', decl: { rotate: 90 } }] } } as Node,
            lucideShape(`${id}ic`, 'folder', v.button.iconPad + 24, 8) as Node,
          ]
        : [lucideShape(`${id}ic`, 'file', v.button.iconPad, 8) as Node]
      // the rule of each level the row is in: from the gap above the row to its bottom (and, where the level's list ends after it, the list's 2 px of padding; a closed folder is the last row of its lists for as long as it is closed)
      const rule = (k: number, closed: boolean): number => mt + 32 + (closed || !r.folder ? (k > nd ? 2 * (d - k + 1) : 2 * ends) : 0)
      const rules: Node[] = Array.from({ length: d }, (_, j) => j + 1).map((k) => ({
        id: `${id}r${k}`,
        kind: 'box',
        name: 'Rule',
        slot: {},
        placement: { mode: 'behind', x: 15 + 26 * (k - 1 - d), y: -mt },
        style: { base: { width: px(1), height: px(rule(k, false)), bg: c('sidebar-border') }, ...(r.folder && ends > 0 ? { when: [{ state: r.fold, is: 'off', decl: { height: px(rule(k, true)) } }] } : {}) },
      }) as Node)
      const li: Node = {
        id,
        kind: 'column',
        name: r.name,
        slot: {},
        style: {
          base: { margin: [mt, 23 * d, r.folder ? 0 : 2 * ends, 26 * d] },
          when: [...r.ancestors.map((a) => ({ state: a, is: 'off', decl: { hidden: true } })), ...(r.folder && ends > 0 ? [{ state: r.fold, is: 'off', decl: { margin: [mt, 23 * d, 2 * ends, 26 * d] } }] : [])],
        } as never,
        children: [...rules, ...shapes, btn],
      }
      ellipsize(v, li, btn, { h: 32, left: r.folder ? v.button.iconPad + 48 : v.button.iconPad + 24, right: v.button.px, current: r.name === 'button.tsx', noFill: style === 'new-york', margins: true })
      // ellipsize puts the button's own shapes first; the rules go before them in the row
      return li
    })
    return { id: `${pre}tree`, kind: 'list', name: 'Files', slot: {}, props: { marker: 'none' }, state: states, style: { base: {} }, children: rows } as Node
  }
  const groups: Group[] = [
    { key: 'changes', label: 'Changes', items: CHANGES.map(([f, b]) => ({ key: f, label: f, icon: 'file' as const, badge: b })) },
    { key: 'files', label: 'Files', items: [], rows: tree },
  ]
  const spec: Spec = {
    id: 'shadcn.sidebar-11',
    name: 'Sidebar 11',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: () => [],
    groups,
    bar: { h: 64, px: 16, border: true, ml: -4, crumbs: true, trail: ['components', 'ui', 'button.tsx'] },
    inset: [placeholders()],
    settings: [word('crumb2', 'Breadcrumb second name', 'bcl2a.props.label'), ...R.map((r, i) => rowName(`tree${i + 1}`, `file${i + 1}`, `${r.folder ? 'Folder' : 'File'} ${i + 1} name`))],
  }
  return screen(style, spec, "shadcn's sidebar-11: changed files and a file tree (flat rows).", `Copy a row to add one (26 px margin-left, 23 right, a level). ${limitSentence('shadcn.sidebar-11')}`)
}
