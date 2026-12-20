import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { renamed, write } from './ai.ts'
import { codeBlockBuilder } from './code-block.ts'
import { traceParts } from './trace.ts'

// shadcn.ai.tool: ui.shadcn.com/docs/ai-elements/radix/tool. shadcn has no tool file: a tool call is a `TraceLine` (a terminal icon and "Ran git status --short"), a `TraceCollapsible` once its output arrives, holding a `CodeBlock size="sm"` of the output.
// The tree is shadcn.trace's collapsible row with shadcn.code-block's small look as its content (the style's own numbers). The docs' states are looks: ran, failed (the row and its icon are destructive), running (a plain line, the title shimmers) and denied (a plain line).
// Live in shadcn: the line is "Running" while the call streams, becomes "Ran" (a collapsible) when the output arrives; here each state is its own look and the words are settings.
const OUTPUT = ['On branch main', 'Changes not staged for commit:', '  modified:   components/ui/button.tsx']

export function toolKit(style: StyleName): BlockDef {
  const { collapsible, single, v } = traceParts(style)
  const build = codeBlockBuilder(style)
  const code = (lines: string[]): Node => {
    const t = renamed(build({ size: 'sm', plain: lines }), (id) => (id === 'root' ? 'output' : id === 'content' ? 'outcontent' : id))
    return t
  }
  // the head's colour: the row is destructive when it failed (`has-[[data-status=error]]:text-destructive`, and `data-[status=error]:in-[a:hover,button:hover]:text-destructive`: it stays so under the pointer)
  const failed = (t: Node): Node => write(t, { 'head.style.base.color': c('destructive'), 'head.style.hover.color': c('destructive'), 'line.style.base.color': c('destructive') })
  const ran = collapsible({ icon: 'terminal', title: 'Ran git status --short', content: [code(OUTPUT)], contentStyle: { margin: [v.inner.top, 0, v.inner.bottom, v.inner.left] } })
  const error = failed(collapsible({ icon: 'terminal', title: 'Failed to run pnpm --version', content: [code(['command not found: pnpm'])] }))
  const running = single('terminal', 'Running pnpm test')
  write(running, { 'title.style.base.animate': 'shimmer' })
  const denied = single('terminal', 'Denied rm -rf dist')
  const set = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: (Array.isArray(path) ? path : [path]).map((p) => ({ do: 'set' as const, path: p })) })
  return {
    id: 'shadcn.ai.tool',
    version: 1,
    name: 'Tool',
    category: 'content',
    guide:
      'One tool call. Looks: ran (a row that opens to the output), failed (same, error colour), running (a line, the title shimmers) and denied (a plain line). Settings: title, rowName (screen reader name, keep equal to title; ran and failed), icon, output (ran and failed). Opens on click or Enter.',
    looks: [
      { id: 'ran', name: 'Ran', tree: ran },
      { id: 'failed', name: 'Failed', tree: error },
      { id: 'running', name: 'Running', tree: running },
      { id: 'denied', name: 'Denied', tree: denied },
    ],
    settings: [set('title', 'Title', 'title.props.runs'), { key: 'rowName', label: 'Row name (screen readers)', type: 'text', actions: [{ do: 'set', path: 'trigger.props.label' }] }, set('icon', 'Icon', 'icon.props.name'), set('output', 'Output', 'code.props.runs')],
  }
}

export const toolBlock: BlockDef = toolKit('new-york')
