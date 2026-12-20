import type { BlockDef, Node, Setting } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { lucideShape } from './ai.ts'
import { traceParts } from './trace.ts'

// shadcn.ai.sources: ui.shadcn.com/docs/ai-elements/radix/sources. shadcn has no sources file: a `TraceCollapsible` whose trigger is "Used 3 sources" (a globe icon) and whose content is a nested `Trace` of `<a>` lines, each a title and an arrow-up-right icon (with "(opens in a new tab)" for a screen reader).
// The tree is shadcn.trace's collapsible row; each source is shadcn.trace's link row (title, arrow, a transparent link over the row).
const SOURCES = [
  ['Install Astro | docs.astro.build', 'https://docs.astro.build/en/install-and-setup/'],
  ['create-astro | npmjs.com', 'https://www.npmjs.com/package/create-astro'],
  ['pnpm create | pnpm.io', 'https://pnpm.io/cli/create'],
]

export function sourcesKit(style: StyleName): BlockDef {
  const { collapsible, root, line, overlay, v } = traceParts(style)
  const source = (n: number): Node => {
    const ids = { line: `src${n}`, icon: `src${n}icon`, title: `src${n}title`, description: `src${n}desc` }
    const l = line(ids, 'external', SOURCES[n - 1][0])
    const [arrow, title] = l.children!
    // `<TraceIcon>` after a title has `-ml-1`; the line is the link's row
    arrow.style = { ...arrow.style, base: { ...arrow.style!.base, margin: [0, 0, 0, -4] } }
    l.children = [title, lucideShape(arrow, 'arrow-up-right'), { ...overlay(`link${n === 1 ? '' : n}`, SOURCES[n - 1][0], { props: { link: { page: '/' } } }) }]
    l.style = { ...l.style, base: { ...l.style!.base, position: 'relative', radius: v.radius }, hover: { color: { style: 'shadcn-foreground' } } }
    return l
  }
  const list = root('list', [source(1), source(2), source(3)])
  const tree = collapsible({ icon: 'globe', title: 'Used 3 sources', content: [list] })
  const set = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: (Array.isArray(path) ? path : [path]).map((p) => ({ do: 'set' as const, path: p })) })
  return {
    id: 'shadcn.ai.sources',
    version: 1,
    name: 'Sources',
    category: 'content',
    guide:
      'The pages an answer drew on: a row that opens to a list of links. Settings: summary, summaryName, title to title3 (link names), name to name3 (the same for a screen reader), link to link3 (addresses). Starts closed; opens on click or Enter. Set each link: inserted ones point to the home page.',
    looks: [{ id: 'sources', name: 'Sources', tree }],
    settings: [
      set('summary', 'Summary', 'title.props.runs'),
      { key: 'summaryName', label: 'Summary name (screen readers)', type: 'text', actions: [{ do: 'set', path: 'trigger.props.label' }] },
      set('title', 'First source', 'src1title.props.runs'),
      set('title2', 'Second source', 'src2title.props.runs'),
      set('title3', 'Third source', 'src3title.props.runs'),
      { key: 'name', label: 'First link name (screen readers)', type: 'text', actions: [{ do: 'set', path: 'link.props.label' }] },
      { key: 'name2', label: 'Second link name (screen readers)', type: 'text', actions: [{ do: 'set', path: 'link2.props.label' }] },
      { key: 'name3', label: 'Third link name (screen readers)', type: 'text', actions: [{ do: 'set', path: 'link3.props.label' }] },
      { key: 'link', label: 'First link', type: 'link', actions: [{ do: 'set', path: 'link.props.link' }] },
      { key: 'link2', label: 'Second link', type: 'link', actions: [{ do: 'set', path: 'link2.props.link' }] },
      { key: 'link3', label: 'Third link', type: 'link', actions: [{ do: 'set', path: 'link3.props.link' }] },
    ],
  }
}

export const sourcesBlock: BlockDef = sourcesKit('new-york')
