import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.terminal: ui.shadcn.com/docs/ai-elements/radix/terminal. shadcn has no terminal file: a `Trace` of `TraceCollapsible` rows, one per command ("Ran pnpm lint", a terminal icon), each over a `CodeBlock size="sm"` of its output; a failed run is a row in the error colour.
// Built by ai-rows.ts from shadcn.trace's parts and shadcn.code-block's small look. Live in shadcn: the output streams in; here it is the finished text. The code block does not wrap (gap code-block-wrap).
const LINT = ['> acme-chat@0.1.0 lint', '> eslint .']
const TEST = ['> acme-chat@0.1.0 test', '> vitest run', '', ' ✓ lib/ai.test.ts (6 tests) 41ms', ' ✓ components/chat.test.tsx (9 tests) 212ms', '', ' Test Files  2 passed (2)', '      Tests  15 passed (15)']
const BUILD = ['> acme-chat@0.1.0 build', '> next build', '', '   ▲ Next.js 16.3.0', '   Creating an optimized production build ...', ' ✓ Compiled successfully in 4.2s', ' ✓ Generating static pages (12/12)', '', 'Route (app)                Size  First Load JS', '┌ ○ /                     1.9 kB       112 kB', '└ ƒ /api/chat              141 B       102 kB']
const FAILED = ['> acme-chat@0.1.0 lint', '> eslint .', '', 'app/api/chat/route.ts', "  14:7  error  'model' is assigned a value but never used  no-unused-vars", '', 'components/chat.tsx', "  42:5  error  React Hook useEffect has a missing dependency: 'messages'  react-hooks/exhaustive-deps", '', '✖ 2 problems (2 errors, 0 warnings)', '', ' ELIFECYCLE  Command failed with exit code 1.']
const run = (title: string, lines: string[], open: boolean): Item => ({ t: 'row', icon: 'terminal', title, open, content: [{ t: 'code', lines }] })
export function terminalKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.terminal',
    name: 'Terminal',
    guide:
      'The commands an agent ran, each a row that opens to its output. Looks: runs (three commands, the last open), open (all open) and failed (a plain line, then a row in the error colour with the failing output). Settings title, title2 ... (the commands), code, code2 ... (the output), rowName ... (screen reader names, keep equal to the titles). Rows open on click or Enter. Only an output of 12 lines or more as inserted is capped (256 px, scrolls).',
    looks: [
      { id: 'runs', name: 'Runs', built: make([run('Ran pnpm lint', LINT, false), run('Ran pnpm test', TEST, false), run('Ran pnpm build', BUILD, true)]) },
      { id: 'open', name: 'Open', built: make([run('Ran pnpm lint', LINT, true), run('Ran pnpm test', TEST, true), run('Ran pnpm build', BUILD, true)]) },
      { id: 'failed', name: 'Failed', built: make([{ t: 'line', icon: 'terminal', title: 'Ran pnpm install' }, { t: 'row', icon: 'terminal', title: 'pnpm lint exited with code 1', status: 'error', open: true, content: [{ t: 'code', lines: FAILED }] }]) },
    ],
  })
}
export const terminalBlock: BlockDef = terminalKit('new-york')
