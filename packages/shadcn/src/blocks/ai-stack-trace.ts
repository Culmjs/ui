import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.stack-trace: ui.shadcn.com/docs/ai-elements/radix/stack-trace. shadcn has no such file: a failed run is a `TraceCollapsible` in the error colour ("Failed: TypeError: ...") over the message, a `Trace` of link lines (a file-code icon, "seedUsers in prisma/seed.ts:27") and a nested row "4 framework frames" over a mono list.
// Built by ai-rows.ts from shadcn.trace's parts. The frames are links with the home page as address as inserted: set each.
const SEED = ['Database reset successful', '', 'The following migrations have been applied:', '', 'migrations/', '  └─ 20260912_init/', '  └─ 20260920_add_profiles/']
const frame = (title: string): Item => ({ t: 'link', icon: 'file-code', title })
const failed = (message: string, frames: string[], framework: string[], icon: string, open: boolean): Item => ({
  t: 'row',
  icon,
  title: `Failed: ${message}`,
  status: 'error',
  open: true,
  gap: 8,
  content: [{ t: 'text', text: message, mono: true }, { t: 'list', items: [...frames.map(frame), { t: 'row', icon: 'layers', title: '4 framework frames', open, content: [{ t: 'frames', items: framework }] }] }],
})
const EMAIL = "TypeError: Cannot read properties of undefined (reading 'email')"
const TOTAL = "TypeError: Cannot read properties of undefined (reading 'total')"
const SEED_FRAMES = ['seedUsers in prisma/seed.ts:27', 'main in prisma/seed.ts:51']
const SEED_FW = ['at Module._compile (node:internal/modules/cjs/loader:1554:14)', 'at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)', 'at Module.load (node:internal/modules/cjs/loader:1289:32)', 'at process.processTicksAndRejections (node:internal/process/task_queues:105:5)']
const BILL_FRAMES = ['formatInvoice in app/lib/billing.ts:42', 'InvoiceRow in app/components/invoice-row.tsx:18']
const BILL_FW = ['at renderWithHooks (node_modules/react-dom/cjs/react-dom.development.js:14985:18)', 'at beginWork (node_modules/react-dom/cjs/react-dom.development.js:19049:16)', 'at performUnitOfWork (node_modules/react-dom/cjs/react-dom.development.js:22776:12)', 'at workLoopSync (node_modules/react-dom/cjs/react-dom.development.js:22707:5)']
const ran = (open: boolean): Item => ({ t: 'row', icon: 'terminal', title: 'Ran pnpm prisma migrate reset --skip-seed', open, content: [{ t: 'code', lines: SEED }] })
export function stackTraceKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.stack-trace',
    name: 'Stack trace',
    guide:
      'A failed tool call and its stack: a row in the error colour over the message, the frames that are yours as links, and a nested row for the framework frames. Looks: reset (a run, then the failure), reset-open (all open), invoice (the failure alone) and invoice-open. Settings title, title2 ... , text, link, link2 ... (frame addresses), linkName ..., frame, frame2 ..., rowName ... (screen reader names).',
    looks: [
      { id: 'reset', name: 'Reset', built: make([ran(false), failed(EMAIL, SEED_FRAMES, SEED_FW, 'terminal', false)]) },
      { id: 'reset-open', name: 'Reset, open', built: make([ran(true), failed(EMAIL, SEED_FRAMES, SEED_FW, 'terminal', true)]) },
      { id: 'invoice', name: 'Invoice', built: make([failed(TOTAL, BILL_FRAMES, BILL_FW, 'circle-x', false)]) },
      { id: 'invoice-open', name: 'Invoice, open', built: make([failed(TOTAL, BILL_FRAMES, BILL_FW, 'circle-x', true)]) },
    ],
  })
}
export const stackTraceBlock: BlockDef = stackTraceKit('new-york')
