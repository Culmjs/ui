import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { badgeKit } from './badge.ts'
import { badgeValues } from '../styles/badge.ts'
import { iconNode, lucideShape, renamed, write } from './ai.ts'
import { paths } from './style.ts'
import { codeBlockBuilder } from './code-block.ts'
import { LUCIDE } from './icon-shape.ts'
import { traceParts } from './trace.ts'

// The engine of the AI elements that are a Trace of rows (plan, task, queue, chain of thought, terminal, stack trace): a declarative tree of lines, collapsible rows, nested lists, text and code, built from shadcn.trace's own parts (traceParts) and shadcn.code-block's builder,
// with a setting for every word and every screen-reader name it draws. A row is shadcn.trace's collapsible (its own `expanded` state: a nested row's state is the nearest one), a list is a nested `Trace`, a line is a TraceLine.
export type Status = 'pending' | 'running' | 'error'
export type Line = { icon?: string | null; title: string; description?: string; status?: Status }
export type Item =
  | ({ t: 'line' } & Line)
  | ({ t: 'row'; open?: boolean; /** the content's `flex flex-col gap-*`, where a row holds more than one part */ gap?: number; content: Item[] } & Line)
  | { t: 'list'; items: Item[] }
  | { t: 'text'; text: string; /** `font-mono text-xs text-destructive`, the stack trace's message: a 12 px type in a 16 px line (Tailwind's --tw-leading does not inherit, so the parent's leading-relaxed does not reach it) */ mono?: boolean }
  | { t: 'code'; lines: string[]; destructive?: boolean }
  /** a line that is a link (`<a><TraceLine>`): a transparent link over the row, with the arrow after the title when `arrow` */
  | { t: 'link'; title: string; icon?: string | null; arrow?: boolean }
  /** a wrapping row of badges: secondary and mono by default (the chain of thought's), or the given variants in the badge's own type (the subagent's) */
  | { t: 'badges'; items: string[]; variants?: ('secondary' | 'outline')[]; mono?: boolean | boolean[] }
  /** a mono list on a muted fill (stack frames) */
  | { t: 'frames'; items: string[] }

export function rowsKit(style: StyleName) {
  const P = traceParts(style)
  const build = codeBlockBuilder(style)
  const { v } = P
  const find = (root: Node, id: string): Node | undefined => (root.id === id ? root : root.children?.map((x) => find(x, id)).find(Boolean))
  /** One look: its tree and the settings for its words. */
  return (items: Item[], opts: { gap?: number; /** a single row is the tree's root (a level less: core refuses a layout more than 12 deep, and the gallery adds three) */ single?: boolean } = {}): { tree: Node; settings: Setting[] } => {
    const settings: Setting[] = []
    const count: Record<string, number> = {}
    const key = (kind: string) => {
      count[kind] = (count[kind] ?? 0) + 1
      return count[kind] === 1 ? kind : `${kind}${count[kind]}`
    }
    const label = (kind: string, k: string, words: string) => `${kind} ${k.replace(/^\D+/, '') || '1'}: ${words.slice(0, 24)}`
    const text = (kind: string, path: string, words: string, what: string): void => {
      const k = key(kind)
      settings.push({ key: k, label: label(what, k, words), type: 'text', actions: [{ do: 'set', path }] })
    }
    let n = 0
    const glyph = (node: Node, icon: string | null | undefined, id: string): Node => {
      // the line's icon node is core's `icon`; a lucide icon core lacks is a shape, one core has stays core's
      if (icon && icon in LUCIDE) {
        const i = node.children!.findIndex((k) => k.id === id)
        node.children![i] = iconNode(id, icon)
      }
      return node
    }
    const status = (line: Node, s: Status | undefined, titleId: string, headId?: string, root: Node = line): void => {
      if (s === 'pending') write(line, { [`${line.id}.style.base.opacity`]: 0.6 })
      if (s === 'running') write(line, { [`${titleId}.style.base.animate`]: 'shimmer' })
      if (s === 'error') {
        write(line, { [`${line.id}.style.base.color`]: c('destructive') })
        // the row's head holds the chevron too: `has-[[data-status=error]]:text-destructive` on the trigger, and it stays so under the pointer
        if (headId) write(root, { [`${headId}.style.base.color`]: c('destructive'), [`${headId}.style.hover.color`]: c('destructive') })
      }
    }
    const lineOf = (l: Line, k: number): Node => {
      const ids = { line: `l${k}`, icon: `l${k}i`, title: `l${k}t`, description: `l${k}d` }
      const node = P.line(ids, l.icon && !(l.icon in LUCIDE) ? l.icon : 'file', l.title, l.description)
      if (l.icon === null) node.children = node.children!.filter((x) => x.id !== ids.icon)
      else glyph(node, l.icon, ids.icon)
      if (l.icon === 'loader-circle') write(node, { [`${ids.icon}.style.base.animate`]: 'spin' })
      status(node, l.status, ids.title)
      write(node, { [`${ids.title}.style.base.clampLines`]: 1 })
      text('title', `${ids.title}.props.runs`, l.title, 'Line')
      if (l.description) text('description', `${ids.description}.props.runs`, l.description, 'Description')
      return node
    }
    const itemOf = (it: Item, depth = 0): Node => {
      n += 1
      const k = n
      if (it.t === 'line') return lineOf(it, k)
      if (it.t === 'list') return P.root(`t${k}`, it.items.map((x) => itemOf(x, depth)))
      if (it.t === 'text') {
        const t = P.text(`x${k}`, 'Text', it.text, it.mono ? { size: 12, lineHeight: 16 / 12, font: 'sys:mono', color: c('destructive') } : { size: 14, lineHeight: v.inner.leading })
        text('text', `x${k}.props.runs`, it.text, 'Text')
        return t
      }
      if (it.t === 'code') {
        const node = renamed(build({ size: 'sm', plain: it.lines, destructive: it.destructive }), (id) => (id === 'root' ? `c${k}` : `c${k}${id}`))
        // `max-h-64` on the content: a long output scrolls (core's overflow is one axis: the vertical one here, the long lines of such an output are cut, where shadcn wraps them: gap code-block-wrap)
        if (it.lines.length >= 12) Object.assign(find(node, `c${k}content`)!.style!.base!, { maxHeight: { n: 256, unit: 'px' }, overflow: 'scroll-y' })
        text('code', `c${k}code.props.runs`, it.lines[0] ?? '', 'Code')
        return node
      }
      if (it.t === 'link') {
        const ids = { line: `l${k}`, icon: `l${k}i`, title: `l${k}t`, description: `l${k}d` }
        const l = P.line(ids, it.icon && !(it.icon in LUCIDE) ? it.icon : 'file', it.title)
        if (it.icon === null) l.children = l.children!.filter((x) => x.id !== ids.icon)
        else glyph(l, it.icon, ids.icon)
        if (it.arrow) {
          const arrow = lucideShape(iconNode(`l${k}a`, 'file'), 'arrow-up-right')
          arrow.style!.base!.margin = [0, 0, 0, -4] as never
          l.children!.push(arrow)
        }
        const over = P.overlay(`k${k}`, it.title, { props: { link: { page: '/' } } })
        l.children!.push(over)
        l.style = { ...l.style, base: { ...l.style!.base, position: 'relative', radius: v.radius }, hover: { color: c('foreground') } }
        write(l, { [`${ids.title}.style.base.clampLines`]: 1 })
        text('title', `${ids.title}.props.runs`, it.title, 'Link')
        text('linkName', `k${k}.props.label`, it.title, 'Link name (screen readers)')
        settings.push({ key: key('link'), label: `Link ${count.link}: address`, type: 'link', actions: [{ do: 'set', path: `k${k}.props.link` }] })
        return l
      }
      if (it.t === 'badges') {
        const row: Node = { id: `b${k}`, kind: 'row', name: 'Badges', slot: {}, style: { base: { wrap: true, gap: 6 }, phone: { direction: 'row' } }, children: [] }
        it.items.forEach((words, j) => {
          const look = badgeKit(style).looks![0].tree as Node
          const tree = renamed(look, (id) => (id === 'root' ? `b${k}${j}` : `b${k}${j}${id}`))
          const badge = tree.children![0]
          // the look is the default variant (a primary fill): a variant that has no fill of its own (outline) starts from none
          const variant = it.variants?.[j] ?? 'secondary'
          if (!('bg' in (badgeValues[style].variants[variant].badge.base ?? {}))) {
            delete (badge.style!.base as Record<string, unknown>).bg
            delete (badge.style as Record<string, unknown>).dark
          }
          write(tree, paths(badgeValues[style].variants[variant].badge, badge.id))
          badge.children = badge.children!.filter((x) => !x.id.endsWith('icon'))
          const label = badge.children![0]
          label.props = { level: 'span', runs: [{ text: words }] }
          // `font-mono` on the chain of thought's badges (the demo's class)
          if (Array.isArray(it.mono) ? it.mono[j] : it.mono !== false) label.style = { ...label.style, base: { ...label.style!.base, font: 'sys:mono' } }
          // the badge itself, not the look's wrapper row
          row.children!.push(badge)
          text('badge', `${label.id}.props.runs`, words, 'Badge')
        })
        return row
      }
      if (it.t === 'frames') {
        const frames: Node = { id: `f${k}`, kind: 'column', name: 'Frames', slot: {}, style: { base: { gap: 4, padding: 12, radius: 8, bg: c('muted'), overflow: 'scroll-x', width: 'fill' } }, children: [] }
        it.items.forEach((words, j) => {
          frames.children!.push({ id: `f${k}${j}`, kind: 'text', name: 'Frame', slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { font: 'sys:mono', size: 12, lineHeight: 16 / 12, nowrap: true } } })
          text('frame', `f${k}${j}.props.runs`, words, 'Frame')
        })
        return frames
      }
      return rowOf(it, k, depth)
    }
    const rowOf = (it: Extract<Item, { t: 'row' }>, k: number, depth: number): Node => {
      const r = (id: string) => (id === 'root' ? `r${k}` : `r${k}${id}`)
      // the row's own words are keyed before its content's
      const head = P.collapsible({ icon: it.icon === null ? null : it.icon && !(it.icon in LUCIDE) ? it.icon : 'file', title: it.title, description: it.description, open: it.open, state: depth ? `expanded${depth + 1}` : 'expanded', content: [] })
      const t = renamed(head, r)
      if (it.icon && it.icon in LUCIDE) {
        const line = find(t, `r${k}line`)!
        glyph(line, it.icon, `r${k}icon`)
      }
      if (it.icon === 'loader-circle') write(t, { [`r${k}icon.style.base.animate`]: 'spin' })
      write(t, { [`r${k}title.style.base.clampLines`]: 1 })
      text('title', `r${k}title.props.runs`, it.title, 'Row')
      if (it.description) text('description', `r${k}description.props.runs`, it.description, 'Description')
      text('rowName', `r${k}trigger.props.label`, it.title, 'Row name (screen readers)')
      const content = find(t, `r${k}content`)!
      // a row's content that is one nested Trace holds its items directly, at the Trace's gap (a level less: core refuses a layout more than 12 deep, and the gallery adds three)
      if (it.content.length === 1 && it.content[0].t === 'list') {
        n += 1 // the list's own number, so that the ids stay as they were with the list node (the allows and rows of check.spec name them)
        content.children = it.content[0].items.map((x) => itemOf(x, depth + 1))
        content.style!.base!.gap = v.gap
      } else content.children = it.content.map((x) => itemOf(x, depth + 1))
      if (it.gap) content.style!.base!.gap = it.gap
      status(find(t, `r${k}line`)!, it.status, `r${k}title`, `r${k}head`, t)
      return t
    }
    let tree = P.root('root', items.map((x) => itemOf(x)))
    if (opts.single && tree.children?.length === 1) tree = { ...tree.children[0], id: 'root' }
    if (opts.gap !== undefined) tree.style!.base!.gap = opts.gap
    return { tree, settings }
  }
}

/** A block of looks built by `rowsKit`. A key names the same n-th title in every look, so a setting's paths are the union of its paths in the looks (a look skips the paths it has no node for). */
export function rowsBlock(o: { id: string; name: string; guide: string; looks: { id: string; name: string; built: { tree: Node; settings: Setting[] } }[] }): BlockDef {
  const seen = new Map<string, Setting & { actions: { do: 'set'; path: string[] }[] }>()
  for (const l of o.looks)
    for (const s of l.built.settings) {
      const path = (s.actions![0] as { path: string }).path
      const have = seen.get(s.key)
      if (have) have.actions[0].path.push(path)
      else seen.set(s.key, { ...s, actions: [{ do: 'set', path: [path] }] })
    }
  return { id: o.id, version: 1, name: o.name, category: 'content', guide: o.guide, looks: o.looks.map((l) => ({ id: l.id, name: l.name, tree: l.built.tree })), settings: [...seen.values()] }
}
