import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ui from '../src/index.ts'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const SOURCE = read('../../base/gate/reference/SOURCE.md')
const README = read('../README.md')
const NOTICES = read('../THIRD_PARTY_NOTICES')

// Every named gap of SOURCE.md's Gaps section (a "not a gap" or "built" note is not one) is in the README, as is every block with a status.
const gaps = SOURCE.slice(SOURCE.indexOf('\n## Gaps')).split('\n')
  .flatMap((l) => /^- \*\*([^*]+?)\.\*\*/.exec(l)?.[1] ?? [])
  .filter((n) => !/not a gap|built;/.test(n) && n !== 'form submit')

test('the README names every gap of SOURCE.md and a status for every block', () => {
  assert.ok(gaps.length >= 50, `${gaps.length} gaps`)
  assert.deepEqual(gaps.filter((g) => !README.includes(`**${g}.**`)), [])
  for (const b of ui.blocks!) {
    const row = README.split('\n').find((l) => l.startsWith(`| \`${b.id}\` |`))
    assert.ok(row && /\| (exact|not exact yet: )[^|]+ \|$|\| exact \|$/.test(row), b.id)
  }
  // a status names only gaps that exist
  const named = [...README.matchAll(/not exact yet: ([^|]+)\|/g)].flatMap((m) => [...m[1].split(' (')[0].matchAll(/`([^`]+)`/g)].map((x) => x[1]))
  assert.deepEqual([...new Set(named)].filter((n) => !gaps.includes(n) && n !== 'marker-focus-outline'), [])
})

test('the README carries the notices the plan requires', () => {
  assert.ok(README.includes('Not affiliated with or endorsed by shadcn.'))
  assert.ok(README.includes('Continue has 17 px side padding instead of 16'))
  assert.ok(README.includes('#00000071'))
  assert.ok(README.includes('`shadcn.field`') && README.includes('`number` and `date` looks'))
  const sha = /^Commit: `([0-9a-f]{40})`/m.exec(SOURCE)![1]
  assert.ok(README.includes(sha) && NOTICES.includes(sha))
  assert.ok(NOTICES.includes('Permission is hereby granted'))
  // lucide's paths ship in dist (spinner, pagination, breadcrumb): its ISC text and the Feather MIT portion travel with them
  assert.ok(NOTICES.includes('ISC License') && NOTICES.includes('Permission to use, copy, modify, and/or distribute this software'))
  assert.ok(NOTICES.includes('Cole Bemis') && NOTICES.includes('The MIT License (MIT) (for the icons listed above)'))
  for (const b of ['shadcn.spinner', 'shadcn.pagination', 'shadcn.breadcrumb']) assert.ok(NOTICES.includes(b), b)
})
