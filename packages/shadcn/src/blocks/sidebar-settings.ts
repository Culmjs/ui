import type { Node, Setting, SettingFn } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import type { Group, Spec } from './sidebar.ts'

// The settings of the sidebar and its screens, made from the spec so that every visible word and address has one, and the guide's list of them is made from the same settings.
// A sidebar is two copies of its content (the page's, and the phone's sheet, whose ids start with `m`), so every setting writes both: `both` gives the two paths of a node.
// What cannot be a setting is the list itself (adding, removing or reordering rows): an edit by hand goes to the node and to its `m` twin (`g1i2b` and `mg1i2b`), and the ids say where a row is: `g<group>i<row>b` is a row's button, `g<group>i<row>s<n>b` a sub-menu row's.
export const both = (id: string, field: string): string[] => [`${id}.${field}`, `m${id}.${field}`]
export const word = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
export const address = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'link', actions: [{ do: 'set', path }] })

/** A row's name is two nodes (the button's label for a screen reader, the text that ends in an ellipsis) and core writes a text setting in one form: the n-th row's setting is a function, `shadcn.sidebar.item<n>` or `.sub<n>`. */
const nameSetting = (kind: 'item' | 'sub', n: number, label: string): Setting => ({ key: `${kind}${n}`, label, type: 'text', fn: `shadcn.sidebar.${kind}${n}` })
const nameNode = (kind: 'item' | 'sub') => (kind === 'item' ? /\.g\d+i\d+b$/ : /\.g\d+i\d+s\d+b$/)
const nameFn = (kind: 'item' | 'sub', n: number): SettingFn => {
  const nth = (root: Node): string | undefined => { let k = 0; let id: string | undefined; walk(root, (x) => { if (!id && x.kind === 'button' && nameNode(kind).test(x.id) && ++k === n) id = x.id }); return id }
  return {
    read: (root) => { const id = nth(root); let out: string | undefined; if (id) walk(root, (x) => { if (x.id === id) out = String((x.props as { label?: unknown }).label ?? '') }); return out },
    apply: (root, value) => {
      const id = nth(root)
      const next = structuredClone(root)
      if (!id) return next
      const here = id.replace(/^(.*)\.(g\d)/, '$1.$2')
      walk(next, (x) => {
        const bare = x.id.replace(/\.m(g\d)/, '.$1')
        if (bare === here) (x.props as { label?: string }).label = String(value)
        if (bare === `${here}n`) (x.props as { runs?: unknown }).runs = [{ text: String(value) }]
      })
      return next
    },
  }
}
/** A row of a header or a popover (sidebar-10's `mn<i>b`, `apg<g>r<r>b`): the same two nodes, named by id (`.m` twins too). */
const idFn = (target: string): SettingFn => ({
  read: (root) => { let out: string | undefined; walk(root, (x) => { if (x.id.endsWith(`.${target}`)) out = String((x.props as { label?: unknown }).label ?? '') }); return out },
  apply: (root, value) => {
    const next = structuredClone(root)
    walk(next, (x) => {
      const bare = x.id.replace(/\.m(?=mn|apg|g\d|t\d)/, '.')
      if (bare.endsWith(`.${target}`)) (x.props as { label?: string }).label = String(value)
      if (bare.endsWith(`.${target}n`)) (x.props as { runs?: unknown }).runs = [{ text: String(value) }]
    })
    return next
  },
})
/** the setting of a header row or popover row named by `idFn` */
export const rowName = (fn: string, key: string, label: string): Setting => ({ key, label, type: 'text', fn: `shadcn.sidebar.${fn}` })
export const NAME_FNS: Record<string, SettingFn> = Object.fromEntries([...(['item', 'sub'] as const).flatMap((k) => Array.from({ length: 80 }, (_, i) => [`shadcn.sidebar.${k}${i + 1}`, nameFn(k, i + 1)] as const)), ...Array.from({ length: 8 }, (_, i) => [`shadcn.sidebar.main${i + 1}`, idFn(`mn${i}b`)] as const), ...Array.from({ length: 40 }, (_, i) => [`shadcn.sidebar.tree${i + 1}`, idFn(`t${i}b`)] as const), ...Array.from({ length: 20 }, (_, i) => [`shadcn.sidebar.action${i + 1}`, idFn(`apg${Math.floor(i / 5)}r${i % 5}b`)] as const)])

/** The setting of every group label, row (its words, its address when it is a link), sub-menu row and tooltip of a spec's groups. */
export function groupSettings(groups: Group[]): Setting[] {
  const out: Setting[] = []
  let g = 0
  let item = 0
  let sub = 0
  let tip = 0
  let menu = 0
  let badge = 0
  const foldTargets = groups.flatMap((grp, gi) => grp.items.flatMap((it, ii) => (it.foldBy ? [`g${gi}i${ii}ai`] : [])))
  groups.forEach((grp, gi) => {
    if (grp.label) out.push(word(`group${++g}`, `Group ${g} label`, both(`g${gi}lb`, grp.collapses ? 'props.label' : 'props.runs')))
    grp.items.forEach((it, ii) => {
      const id = `g${gi}i${ii}`
      const key = `item${++item}`
      out.push(it.menu ? word(key, `Row ${item} words`, both(`${id}b`, 'props.label')) : nameSetting('item', item, `Row ${item} words`))
      // the tooltip's words are the row's in shadcn (`tooltip={item.title}`); a label and a text cannot be one setting (core writes a text setting in one form), so they are two. A look with no tooltip has no such node, and a target that is missing is skipped
      if (it.tip) out.push(word(`tip${++tip}`, `Row ${item} tooltip words`, both(`${id}t1`, 'props.runs')))
      if (!it.folds && !it.muted && !it.menu && !it.plain) out.push(address(`${key}Link`, `Row ${item} address`, both(`${id}b`, 'props.link')))
      if (it.badge) out.push(word(`badge${++badge}`, `Badge ${badge}`, both(`${id}bd`, 'props.runs')))
      it.menuRows?.forEach((_, ri) => {
        const mk = `menu${++menu}`
        out.push(word(mk, `Menu row ${menu} words`, both(`${id}pm${ri}b`, 'props.label')), address(`${mk}Link`, `Menu row ${menu} address`, both(`${id}pm${ri}b`, 'props.link')))
      })
      it.sub?.forEach((_, si) => {
        const sid = `${id}s${si}b`
        const sk = `sub${++sub}`
        out.push(nameSetting('sub', sub, `Sub-menu row ${sub} words`), address(`${sk}Link`, `Sub-menu row ${sub} address`, both(sid, 'props.link')))
      })
    })
  })
  // the fold actions' name for a screen reader (`<span className="sr-only">Toggle</span>`), one setting for all
  if (foldTargets.length) out.push(word('foldName', 'Fold action name (read by a screen reader)', foldTargets.flatMap((t) => both(t, 'props.label'))))
  return out
}

/** The words every sidebar has: the name of the aside and of the sheet, and the toggle's name (the trigger, its phone twin and the rail). */
export const frameSettings = (): Setting[] => [
  word('sidebarName', 'Sidebar name (read by a screen reader)', both('ttl', 'props.runs')),
  word('toggleName', 'Toggle name (read by a screen reader)', ['trigic.props.label', 'mtrigic.props.label', 'railic.props.label']),
]

/** The breadcrumb's parent, and the open page (`shadcn.sidebar.page`: the breadcrumb's words and the marked row, in both copies). */
export const pageSettings = (parent = true): Setting[] => [
  ...(parent ? [word('crumb', 'Breadcrumb parent', 'bcl1a.props.label')] : []),
  { key: 'page', label: 'Open page', type: 'text', fn: 'shadcn.sidebar.page' },
]

const walk = (n: Node, f: (n: Node) => void) => { f(n); n.children?.forEach((c) => walk(c, f)) }

type Field = 'label' | 'runs' | 'mark1'
/** A setting that writes one word to nodes that keep it in different forms (a button's label, a text's runs, a scene's mark): core writes a text setting in one form, so this is a function. Each target is written in the page's copy and the phone's (`m` prefix). */
const wordFn = (targets: [string, Field][]): SettingFn => {
  const hit = (n: Node, id: string) => n.id.endsWith(`.${id}`) || n.id.endsWith(`.m${id}`)
  return {
    read: (root) => {
      let out: string | undefined
      walk(root, (n) => {
        for (const [id, f] of targets) if (!out && n.id.endsWith(`.${id}`)) out = f === 'label' ? String((n.props as { label?: unknown }).label ?? '') : (n.props as { runs?: { text?: string }[] }).runs?.[0]?.text
      })
      return out
    },
    apply: (root, value) => {
      const next = structuredClone(root)
      const text = String(value)
      walk(next, (n) => {
        for (const [id, f] of targets) {
          if (!hit(n, id)) continue
          const p = n.props as { label?: string; runs?: unknown; marks?: { label?: string }[] }
          if (f === 'label') p.label = text
          else if (f === 'runs') p.runs = [{ text }]
          else if (p.marks?.[1]) p.marks[1].label = text
        }
      })
      return next
    },
  }
}
/** The user's name and initials: the footer button's label and the menu's text, and the avatar's scene mark and the menu's text. */
export const USER_FNS = {
  'shadcn.sidebar.userName': wordFn([['userb', 'label'], ['usert1', 'runs'], ['umenu0vt', 'runs']]),
  /** the first line of the header's `lg` button (a label for a screen reader and the text that ends in an ellipsis): the version switcher, the documentation link, the team */
  'shadcn.sidebar.headerTitle': wordFn([['verb', 'label'], ['vert1', 'runs'], ['docb', 'label'], ['doct1', 'runs'], ['teamb', 'label'], ['teamt1', 'runs']]),
  /** sidebar-09's folder: the button's label, its tooltip and the list's title */
  ...Object.fromEntries(['inbox', 'drafts', 'sent', 'junk', 'trash'].map((f, i) => [`shadcn.sidebar.folder${i + 1}`, wordFn([[`g0i${i}b`, 'label'], [`g0i${i}t1`, 'runs'], [`title${f}`, 'runs']])])),
  'shadcn.sidebar.unreads': wordFn([['unreads', 'label'], ['uword', 'runs']]),
  'shadcn.sidebar.userInitials': wordFn([['userbx', 'mark1'], ['umenu0va', 'mark1']]),
}

/** `page`: the words of the open page. Writes the breadcrumb and marks the rows (both copies) whose words are them; a value that is no row's words marks none. */
export const sidebarSettingFns = (style: StyleName = 'new-york'): Record<string, SettingFn> => ({
  ...USER_FNS,
  ...NAME_FNS,
  'shadcn.sidebar.page': {
    read: (root) => {
      let out: string | undefined
      walk(root, (n) => { if (n.id.endsWith('.bcpga')) out = (n.props as { runs?: { text?: string }[] }).runs?.[0]?.text })
      return out
    },
    apply: (root, value) => {
      const next = structuredClone(root)
      const byId = new Map<string, Node>()
      walk(next, (n) => byId.set(n.id, n))
      walk(next, (n) => {
        if (n.id.endsWith('.bcpga')) (n.props as { runs: unknown }).runs = [{ text: String(value) }]
        if (n.kind === 'button' && /\.m?(g\d+i\d+(s\d+)?|t\d+)b$/.test(n.id) && (n.props as { link?: unknown }).link) {
          const p = n.props as { label?: string; current?: boolean }
          if (p.label === String(value)) p.current = true
          else delete p.current
          // a row's name is a text under the button, and the row takes the fill: they follow the button's `current` (the kit's rows are built that way; see ellipsize)
          const row = byId.get(`${n.id.slice(0, -1)}r`) ?? byId.get(n.id.slice(0, -1))
          const name = byId.get(`${n.id}n`)
          if (row?.style?.base && name?.style?.base) {
            const tree = /\.m?t\d+b$/.test(n.id)
            const sub = /s\d+b$/.test(n.id)
            const base = row.style.base as Record<string, unknown>
            if (p.current && !(tree && style === 'new-york')) base.bg = c('sidebar-accent')
            else delete base.bg
            base.color = p.current ? c('sidebar-accent-foreground') : c('sidebar-foreground')
            ;(name.style.base as Record<string, unknown>).weight = p.current && !sub ? 500 : 400
          }
        }
      })
      return next
    },
  },
})

/** The guide's list of settings: each family of numbered ones (`item1`, ..., `item22`) as `item1 to item22`, its addresses (`item1Link`, ...) as `(+Link)`, and `page`; every other word has one setting named by its place (`headerTitle`, `userName`, `crumb`), which the settings list shows. All from the settings themselves. */
export function settingList(settings: Setting[]): string {
  const fam = new Map<string, string[]>()
  for (const s of settings) {
    const f = s.key.replace(/\d+/, '#')
    fam.set(f, [...(fam.get(f) ?? []), s.key])
  }
  const out: string[] = []
  for (const [f, keys] of [...fam].sort((x, y) => x[0].localeCompare(y[0]))) {
    if (!f.includes('#') || (f.endsWith('Link') && fam.has(f.slice(0, -4)))) continue
    out.push((keys.length > 1 ? `${keys[0]} to ${keys[keys.length - 1]}` : keys[0]) + (fam.has(`${f}Link`) ? ' (+Link)' : ''))
  }
  if (settings.some((s) => s.key === 'page')) out.push('page')
  return `${out.join(', ')}; one setting for each other word`
}

/** What every sidebar guide says after its settings. Core allows 500 characters in all. */
export const SHARED_GUIDE = 'Settings write the page and the phone sheet (ids with an m prefix); a hand edit goes in both. One wrapper at most. Starts open.'
export const specSettings = (spec: Spec): Setting[] => groupSettings(spec.groups)
