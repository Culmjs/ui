import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.plan: ui.shadcn.com/docs/ai-elements/radix/plan. shadcn has no plan file: a `Trace` holding a `TraceCollapsible` (a route icon, "Plan: ...", a `TraceDescription` "4 of 4 done") over a nested `Trace` of lines whose icons are circle-check (done) and circle (to do, `opacity-60`).
// Built by ai-rows.ts from shadcn.trace's parts. Live in shadcn: the steps tick off as the agent works; here each state is a look.
const done = (title: string): Item => ({ t: 'line', icon: 'circle-check', title })
const todo = (title: string): Item => ({ t: 'line', icon: 'circle', title, status: 'pending' })

export function planKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.plan',
    name: 'Plan',
    guide:
      'The steps an agent plans, and how far it has got: a row that opens to a list of steps, a tick for each done and a ring for each to do. Looks: done (all four steps ticked) and in-progress (a note, one tick, three to do). Settings title, title2 ... (the row and each step), description (4 of 4 done), text (the note), rowName (screen reader name, keep equal to the title). Opens on click or Enter.',
    looks: [
      { id: 'done', name: 'Done', built: make([{ t: 'row', icon: 'route', title: 'Plan: migrate to Base UI', description: '4 of 4 done', open: true, content: [{ t: 'list', items: [done('Install @base-ui/react'), done('Replace the Radix imports'), done('Rename asChild to render'), done('Run the type checker')] }] }]) },
      {
        id: 'in-progress',
        name: 'In progress',
        built: make([
          {
            t: 'row',
            icon: 'route',
            title: 'Plan: add dark mode',
            description: '1 of 4 done',
            open: true,
            gap: 12,
            content: [
              { t: 'text', text: 'Store the theme in a cookie so the server renders the right one and the page does not flash on load.' },
              { t: 'list', items: [done('Add a dark variant to the theme tokens'), todo('Read the theme from a cookie on the server'), todo('Add a toggle to the settings page'), todo('Check contrast on the charts')] },
            ],
          },
        ]),
      },
    ],
  })
}

export const planBlock: BlockDef = planKit('new-york')
