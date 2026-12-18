import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import ui from '../src/index.ts'
import { variantLayers, VARIANTS } from '../src/blocks/button.ts'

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

// A block's row lists the gaps of every node its looks draw, an embedded shadcn.button included: outline-none for every variant, dark-after-state for outline, ghost and destructive, marked "via shadcn.button".
// A button node is one with the button's base (weight 500, centred, no wrap, a height) whose hover layer and focus shadow are a variant's; other blocks' buttons may change other paths (radius, colour, minHeight).
type N = { kind: string; style?: { base?: Record<string, unknown>; hover?: unknown; focus?: { shadow?: unknown } }; children?: N[] }
const buttonVariants = (n: N, out = new Set<string>()): Set<string> => {
  const { base, hover, focus } = n.style ?? {}
  if (n.kind === 'button' && base?.height && base.weight === 500 && base.justify === 'center' && base.align === 'center' && base.nowrap === true)
    for (const v of VARIANTS) if (isDeepStrictEqual(hover, variantLayers(v).hover) && isDeepStrictEqual(focus?.shadow, variantLayers(v).focus!.shadow)) out.add(v)
  for (const c of n.children ?? []) buttonVariants(c, out)
  return out
}

test('a block that embeds a shadcn.button lists its gaps, marked via shadcn.button', () => {
  const embedding = new Map<string, string[]>()
  for (const b of ui.blocks!) {
    if (b.id === 'shadcn.button') continue
    const used = new Set<string>()
    for (const l of b.looks) buttonVariants(l.tree as unknown as N, used)
    if (used.size) embedding.set(b.id, [...used])
  }
  // the scan finds the blocks the button style is known to reach (a floor, so a refactor that hides the button from it fails here)
  for (const id of ['alert-dialog', 'attachment', 'attachment-group', 'bubble', 'button-group', 'card', 'dialog', 'empty', 'field-layout', 'form', 'input-group', 'item', 'item-group', 'message', 'pagination'])
    assert.ok(embedding.has(`shadcn.${id}`), id)
  for (const [id, variants] of embedding) {
    const row = README.split('\n').find((l) => l.startsWith(`| \`${id}\` |`))!
    assert.ok(row.includes('via shadcn.button'), `${id}: not marked via shadcn.button`)
    assert.ok(row.includes('`outline-none`'), `${id} lists no outline-none`)
    if (variants.some((v) => ['outline', 'ghost', 'destructive'].includes(v))) assert.ok(row.includes('`dark-after-state`'), `${id} (${variants}) lists no dark-after-state`)
  }
})

test('the README carries the notices the plan requires', () => {
  assert.ok(README.includes('Not affiliated with or endorsed by shadcn.'))
  assert.ok(README.includes('Continue has 17 px side padding instead of 16'))
  assert.ok(README.includes('#00000080') && README.includes('#00000071'), 'the overlay is #00000080; #00000071 stays only as history')
  assert.ok(!/cannot restyle/.test(SOURCE), 'core restyles ::backdrop since beta.10')
  assert.ok(README.includes('`shadcn.field`') && README.includes('`number` and `date` looks'))
  const sha = /^Commit: `([0-9a-f]{40})`/m.exec(SOURCE)![1]
  assert.ok(README.includes(sha) && NOTICES.includes(sha))
  assert.ok(NOTICES.includes('Permission is hereby granted'))
  // lucide's paths ship in dist (spinner, pagination, breadcrumb): its ISC text and the Feather MIT portion travel with them
  assert.ok(NOTICES.includes('ISC License') && NOTICES.includes('Permission to use, copy, modify, and/or distribute this software'))
  assert.ok(NOTICES.includes('Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.'))
  assert.ok(NOTICES.includes('Cole Bemis') && NOTICES.includes('The MIT License (MIT) (for the icons listed above)'))
  for (const b of ['shadcn.spinner', 'shadcn.pagination', 'shadcn.breadcrumb']) assert.ok(NOTICES.includes(b), b)
})

// M3 fix round 1 (review I2, I3, N3): the two dialog gaps are written down in the README and SOURCE.md with their figures, and the version 4 migration says what `updateBlock` loses.
test('the dialog gaps carry their costs and the version 4 migration says the overlay and content edits are lost', () => {
  for (const [name, doc] of [['README', README], ['SOURCE.md', SOURCE]] as const) {
    assert.ok(doc.includes('dialog-ease-curve') && doc.includes('cubic-bezier(0.25,0.1,0.25,1)') && doc.includes('0.225'), `${name}: gap dialog-ease-curve with its figures`)
    assert.ok(/regression against 93ebc64/.test(doc) && doc.includes('15.21') && /lever goes/.test(doc), `${name}: both costs of dialog-width-font-size and when the lever goes`)
  }
  assert.ok(/nodes `overlay` and `content` are gone[^.]*lost on `updateBlock`/.test(README), 'README migration: edits on overlay and content are lost on updateBlock')
  assert.ok(/larger than 2,000 px|taller than 2,000 px/.test(SOURCE), 'SOURCE.md: content taller than 2,000 px is squeezed')
})
