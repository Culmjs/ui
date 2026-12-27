import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.queue: ui.shadcn.com/docs/ai-elements/radix/queue. shadcn has no queue file: a `Trace` of two `TraceCollapsible` sections ("3 to do", "2 completed"), each over a nested `Trace` whose items are lines or, with a note, rows.
// Built by ai-rows.ts from shadcn.trace's parts.
const done = (title: string): Item => ({ t: 'line', icon: 'circle-check', title })
const section = (open: boolean) => (): Item[] => [
  {
    t: 'row',
    icon: 'list-todo',
    title: '3 to do',
    open: true,
    content: [
      {
        t: 'list',
        items: [
          { t: 'row', icon: 'circle', title: 'Fix the focus ring on the select trigger', open, content: [{ t: 'text', text: 'It is clipped by overflow-hidden on the field.' }] },
          { t: 'line', icon: 'circle', title: 'Update the registry snapshots' },
          { t: 'row', icon: 'circle', title: 'Add tests for the combobox', open, content: [{ t: 'text', text: 'Typing, clearing and keyboard selection.' }] },
        ],
      },
    ],
  },
  {
    t: 'row',
    icon: 'list-checks',
    title: '2 completed',
    open,
    content: [{ t: 'list', items: [{ t: 'row', icon: 'circle-check', title: 'Write the migration guide', open, content: [{ t: 'text', text: 'Cover the renamed props and the new data attributes.' }] }, done('Add a changeset')] }],
  },
]
export function queueKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.queue',
    name: 'Queue',
    guide:
      "The agent's todo list in two sections, what is left and what is done, each opening to its items; an item with a note opens too. Looks: completed (one open section), backlog (two sections, items closed) and open (everything open). Settings title, title2 ... (each section, item and line), text, text2 (the notes), rowName ... (screen reader names, keep equal to the titles).",
    looks: [
      { id: 'completed', name: 'Completed', built: make([{ t: 'row', icon: 'list-checks', title: '4 completed', open: true, content: [{ t: 'list', items: ['Add a dark variant to the theme tokens', 'Read the theme from a cookie', 'Add a toggle to the settings page', 'Check contrast on the charts'].map(done) }] }]) },
      { id: 'backlog', name: 'Backlog', built: make(section(false)()) },
      { id: 'open', name: 'Open', built: make(section(true)()) },
    ],
  })
}
export const queueBlock: BlockDef = queueKit('new-york')
