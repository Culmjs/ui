import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.task: ui.shadcn.com/docs/ai-elements/radix/task. shadcn has no task file: a `Trace` of `TraceCollapsible` rows, one per task (a circle-check icon and its summary), each over a nested `Trace` of lines with no icon.
// Built by ai-rows.ts from shadcn.trace's parts. Live in shadcn: the tasks appear as the agent takes them; here the rows start closed (look `task`) or open (look `open`).
const rows = (open: boolean): Item[] => [
  { t: 'row', icon: 'circle-check', title: 'Found the project files', open, content: [{ t: 'list', items: ['Searched for generateMetadata', 'Read app/layout.tsx', 'Read app/page.tsx'].map((title) => ({ t: 'line' as const, icon: null, title })) }] },
  { t: 'row', icon: 'circle-check', title: 'Updated the page metadata', open, content: [{ t: 'list', items: ['Edited app/layout.tsx', 'Edited app/page.tsx'].map((title) => ({ t: 'line' as const, icon: null, title })) }] },
]
export function taskKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.task',
    name: 'Task',
    guide:
      'The steps an agent takes: one row per task, each opening to the lines under it. Looks: task (rows closed) and open (rows open). Settings title, title2 ... (each task and each line), rowName, rowName2 (screen reader names, keep equal to the task titles). Rows open on click or Enter.',
    looks: [
      { id: 'task', name: 'Task', built: make(rows(false)) },
      { id: 'open', name: 'Open', built: make(rows(true)) },
    ],
  })
}
export const taskBlock: BlockDef = taskKit('new-york')
