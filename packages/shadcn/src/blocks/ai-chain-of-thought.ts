import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.chain-of-thought: ui.shadcn.com/docs/ai-elements/radix/chain-of-thought. shadcn has no such file: a `TraceCollapsible` ("Researched in 3 steps") over a nested `Trace` of rows, one per step: a code block, a list of source links, a row of secondary badges.
// Built by ai-rows.ts from shadcn.trace's parts, shadcn.code-block's small look and shadcn.badge. Live in shadcn: the steps arrive as the agent works.
const steps = (open: boolean): Item[] => [
  {
    t: 'row',
    icon: 'circle-check',
    title: 'Researched in 3 steps',
    open,
    content: [
      {
        t: 'list',
        items: [
          { t: 'row', icon: 'circle-check', title: 'Read the build log for dpl_8Kx2', open, content: [{ t: 'code', lines: ['install    41s', 'compile    38s', 'images   3m 52s'] }] },
          { t: 'row', icon: 'circle-check', title: 'Searched the web for next.js image cache key', open, content: [{ t: 'list', items: [{ t: 'link', icon: 'globe', arrow: true, title: 'Image component | nextjs.org' }, { t: 'link', icon: 'globe', arrow: true, title: 'Build cache | vercel.com' }] }] },
          { t: 'row', icon: 'circle-check', title: 'Searched the code for cacheKey', open, content: [{ t: 'badges', items: ['next.config.ts', 'scripts/optimize-images.ts'] }] },
        ],
      },
    ],
  },
]
export function chainOfThoughtKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.chain-of-thought',
    name: 'Chain of thought',
    guide:
      'A summary that opens to the steps an agent took: a code block, a list of source links, a row of badges. Looks: collapsed (the summary) and open (every row open). Settings title, title2 ... (the rows), rowName ... (screen reader names, keep equal), code, link, link2 (addresses), linkName, linkName2, badge, badge2. Rows open on click or Enter.',
    looks: [
      { id: 'collapsed', name: 'Collapsed', built: make(steps(false).map((r) => (r.t === 'row' ? { ...r, open: false } : r))) },
      { id: 'open', name: 'Open', built: make(steps(true)) },
    ],
  })
}
export const chainOfThoughtBlock: BlockDef = chainOfThoughtKit('new-york')
