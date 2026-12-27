import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { rowsBlock, rowsKit, type Item } from './ai-rows.ts'

// shadcn.ai.test-results: ui.shadcn.com/docs/ai-elements/radix/test-results. shadcn has no such file: a `TraceCollapsible` in the error colour ("Ran 5 tests, 1 failed", a flask) over a nested `Trace` of one row per test file ("payment.test.ts, 2 tests, 1 failed"), each over its tests: a check line, a skipped line (circle-dashed), and a failed test that is a row in the error colour over a small code block with its message.
// Built by ai-rows.ts from shadcn.trace's parts and shadcn.code-block's small look: rows three deep (the run, a file, a failed test), each with its own state (`expanded`, `expanded2`, `expanded3`). Live in shadcn: the run arrives as the tests finish; here every state is a look.
const pass = (title: string): Item => ({ t: 'line', icon: 'check', title })
const fail = (title: string, message: string[], open: boolean): Item => ({ t: 'row', icon: 'x', title, status: 'error', open, content: [{ t: 'code', lines: message }] })
const file = (name: string, summary: string, open: boolean, failed: boolean, tests: Item[]): Item => ({ t: 'row', icon: 'file-code', title: `${name}, ${summary}`, status: failed ? 'error' : undefined, open, content: [{ t: 'list', items: tests }] })
const run = (title: string, open: boolean, files: Item[]): Item[] => [{ t: 'row', icon: 'flask-conical', title, status: 'error', open, content: [{ t: 'list', items: files }] }]

// every look takes `all`: open every row (the docs' demo loads with the failing files open and the others closed)
const small = (all: boolean, top = true) => ({
  run: run('Ran 5 tests, 1 failed', top, [
    file('cart.test.ts', '3 tests', all, false, [pass('adds an item'), pass('removes an item'), pass('applies a discount code')]),
    file('payment.test.ts', '2 tests, 1 failed', top, true, [pass('charges the saved card'), fail('retries a declined card', ['Expected 2 charge attempts, received 1', '', '  at Object.<anonymous> (src/payment.test.ts:58:22)'], top)]),
  ]),
  suites: run('Ran 8 tests, 2 failed, 1 skipped', top, [
    file('auth.test.ts', '3 tests', all, false, [pass('logs in with valid credentials'), pass('rejects an invalid password'), pass('refreshes an expired token')]),
    file('user-api.test.ts', '3 tests, 1 failed, 1 skipped', top, true, [pass('creates a user'), fail('updates a user profile', ['Expected status 200, received 500', '', '  at Object.<anonymous> (src/user-api.test.ts:45:12)'], all), { t: 'line', icon: 'circle-dashed', title: 'Skipped deletes a user' }]),
    file('db.test.ts', '2 tests, 1 failed', top, true, [pass('connects to the database'), fail('times out a slow query', ['Exceeded timeout of 5000 ms for a test.', '', '  at Object.<anonymous> (src/db.test.ts:22:3)'], all)]),
  ]),
})
export function testResultsKit(style: StyleName): BlockDef {
  const make = rowsKit(style)
  return rowsBlock({
    id: 'shadcn.ai.test-results',
    name: 'Test results',
    guide:
      'A test run that opens to its files and tests: a row in the error colour ("Ran 5 tests, 1 failed"), a row per file, a check, skipped or failed line per test, and a failed test is a row over its message. Looks: run (the docs demo), closed, run-open, suites, suites-open. Settings title, title2 ... (the words, in order), rowName ... (screen reader names: keep equal), code ... (messages). Rows open on click or Enter.',
    looks: [
      { id: 'run', name: 'Run', built: make(small(false).run, { single: true }) },
      { id: 'run-open', name: 'Run, open', built: make(small(true).run, { single: true }) },
      { id: 'closed', name: 'Closed', built: make(small(false, false).run, { single: true }) },
      { id: 'suites', name: 'Suites', built: make(small(false).suites, { single: true }) },
      { id: 'suites-open', name: 'Suites, open', built: make(small(true).suites, { single: true }) },
    ],
  })
}
export const testResultsBlock: BlockDef = testResultsKit('new-york')
