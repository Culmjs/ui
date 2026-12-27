import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.subagent: ui.shadcn.com/docs/ai-elements/radix/subagent. shadcn has no such file: a `TraceCollapsible` ("Ran the research subagent", a check) over a nested `Trace` of the agent's own tool calls, each a row over a small code block, then what the agent concluded; the details preview adds the model and tool as badges, the task and the duration; the running preview a spinner and a shimmering title.
// Built by ai-rows.ts from shadcn.trace's parts, shadcn.code-block's small look and shadcn.badge: rows two deep (the agent, a tool call: `expanded`, `expanded2`). Live in shadcn: the calls arrive as the agent works; here each state is a look.
const call = (cmd: string, output: string[], open: boolean): Item => ({ t: 'row', icon: 'circle-check', title: `Ran ${cmd}`, open, content: [{ t: 'code', lines: output }] })
const calls = (open: boolean): Item[] => [
  call('grep -rn cacheKey scripts', ['scripts/optimize-images.ts:14:  const cacheKey = process.env.COMMIT_SHA'], open),
  call('sed -n 13,15p scripts/optimize-images.ts', ['const cacheDir = ".next/cache/images"', 'const cacheKey = process.env.COMMIT_SHA', 'const cached = await restoreCache(cacheDir, cacheKey)'], open),
  call('ls public/images | wc -l', ['1240'], open),
]
const run = (open: boolean, top = true): Item[] => [{ t: 'row', icon: 'circle-check', title: 'Ran the research subagent', open: top, gap: 12, content: [{ t: 'list', items: calls(open) }, { t: 'text', text: 'The cache is keyed on the commit SHA, so every deploy misses it and optimizes all 1,240 images again.' }] }]
const running: Item[] = [{ t: 'row', icon: 'loader-circle', title: 'Running the research agent', status: 'running', open: true, content: [{ t: 'list', items: [{ t: 'line', icon: 'circle-check', title: 'Ran grep -rn cacheKey scripts' }, { t: 'line', icon: 'loader-circle', title: 'Running sed -n 13,15p scripts/optimize-images.ts', status: 'running' }] }] }]
const details: Item[] = [
  {
    t: 'row',
    icon: 'circle-check',
    title: 'Ran the research agent',
    description: '48s',
    open: true,
    gap: 12,
    content: [
      { t: 'badges', items: ['anthropic/claude-sonnet-4.5', 'runCommand'], variants: ['secondary', 'outline'], mono: [false, true] },
      { t: 'text', text: 'Find out why image optimization reruns on every deploy.' },
      { t: 'list', items: [{ t: 'line', icon: 'circle-check', title: 'Ran grep -rn cacheKey scripts' }, { t: 'line', icon: 'circle-check', title: 'Ran sed -n 13,15p scripts/optimize-images.ts' }] },
      { t: 'text', text: 'The cache is keyed on the commit SHA.' },
    ],
  },
]
export function subagentKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.subagent',
    name: 'Subagent',
    guide:
      'What a subagent did, as a row that opens to its tool calls and its conclusion. Looks: run (the docs demo: three calls, each a row over its output), closed (the summary alone), run-open (every call open), running (a spinner, a shimmering title), details (badges, task, calls, answer, time). Settings title, title2 ... , description, badge, badge2, text ... , code ... , rowName ... (screen reader names: keep equal). Rows open on click or Enter.',
    looks: [
      { id: 'run', name: 'Run', built: make(run(false)) },
      { id: 'run-open', name: 'Run, open', built: make(run(true)) },
      { id: 'closed', name: 'Closed', built: make(run(false, false)) },
      { id: 'running', name: 'Running', built: make(running) },
      { id: 'details', name: 'Details', built: make(details) },
    ],
  })
}
export const subagentBlock: BlockDef = subagentKit('new-york')
