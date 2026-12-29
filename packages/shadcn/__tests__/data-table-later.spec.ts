// shadcn.data-table's `later` setting: the rows after the first page, a row a line. What it stores, and the words it refuses a wrong line with.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, type Node } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const demo = (): Node => {
  const r = insertBlock(registry, 'shadcn.data-table', 'default', 'dt')
  assert.ok(r.ok, JSON.stringify(r))
  return structuredClone(r.root)
}
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : (n.children ?? []).map((c) => find(c, id)).find(Boolean))
const set = (root: Node, value: string) => applySetting(registry, root, 'later', value)
/** The words a setting is refused with: the function throws them. */
const refused = (root: Node, value: string, words: RegExp) => assert.throws(() => set(root, value), words)

test('later rows: stored as one text, blank lines dropped; a comma, a quote and markup are values like any other', () => {
  const r = set(demo(), 'Success | a@b.c | $1,000.00 | x1\n\n  Failed|"q"@b.c|<b>$2</b>|x2  \n')
  assert.ok(r.ok, JSON.stringify(r))
  assert.deepEqual((find(r.root, 'dt.later')!.props as { runs: unknown }).runs, [{ text: 'Success | a@b.c | $1,000.00 | x1\nFailed|"q"@b.c|<b>$2</b>|x2' }])
})

test('later rows: a line with too few or too many values is refused by its number, with the columns a row takes', () => {
  refused(demo(), 'Success | a@b.c | $1 | x1\nSuccess | a@b.c | $1', /Line 2 has 3 value\(s\), a row takes 4: Status \| Email \| Amount \| Payment ID\./)
  refused(demo(), 'Success | a|b@b.c | $1 | x1', /Line 1 has 5 value/)
})

test("later rows: a site's own column is one more value, named in the message", () => {
  const root = demo()
  find(root, 'dt.r1c1')!.children!.push({ id: 'dt.note', kind: 'text', name: 'Note', slot: {}, props: { level: 'p', runs: [{ text: 'n' }] } })
  refused(root, 'Success | a@b.c | $1 | x1', /a row takes 5: Status \| Email \| Amount \| Payment ID \| Note\./)
  assert.ok(set(root, 'Success | a@b.c | $1 | x1 | hello').ok)
})

test('later rows: over 5,000 characters, and a table with no row left, are refused in words', () => {
  refused(demo(), Array.from({ length: 200 }, (_, i) => `Success | user${i}@example.com | $1.00 | pay${i}`).join('\n'), /At most 5,000 characters/)
  const root = demo()
  const table = find(root, 'dt.tbl')!
  table.children = [table.children![0], table.children!.at(-1)!]
  refused(root, 'Success | a@b.c | $1 | x1', /Keep one row/)
})
