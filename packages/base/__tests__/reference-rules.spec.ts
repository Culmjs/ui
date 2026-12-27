import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReference } from '../gate/build-reference.ts'
import { classesOfCss, findMissing, JUDGED } from '../gate/missing-rules.ts'

// A class of a reference page that Tailwind builds no rule for is judged once in gate/missing-rules.ts (JUDGED, with its reason); any other fails, so a page with a rule missing cannot be committed.

test('every class of every reference page has a rule, or is judged', async () => {
  const found = await findMissing()
  const unjudged = found.filter((f) => !f.supplied && !JUDGED.some(([re]) => re.test(f.cls)))
  assert.deepEqual(unjudged.map((f) => `${f.dir}/${f.page}: ${f.cls}`), [], 'a class has no rule: fix the page or its css (a utilities file beside theme.css), or judge it in JUDGED')
  const seen = new Set(found.map((f) => f.cls))
  for (const [re, why] of JUDGED.filter(([re]) => !re.test('recharts-wrapper'))) assert.ok([...seen].some((c) => re.test(c)), `no class matches any more: ${why}`)
})

test('a captured page that writes `&` and `>` of a class as entities (innerHTML does) gets the rule: buildReference decodes them and scans only the page', async () => {
  const html = `<div class="[&amp;&gt;svg]:size-3! [[data-slot=a]~&amp;]:-ml-1"><svg></svg></div>`
  const css = classesOfCss(await buildReference(html, ''))
  assert.ok(css.has('[&>svg]:size-3!'))
  assert.ok(css.has('[[data-slot=a]~&]:-ml-1'))
})

test('classesOfCss reads rule preludes, not declarations', () => {
  const got = classesOfCss('.a\\:b, .c { margin: 0.5rem; background: url(.x) } @media (min-width: 1px) { .d > .e { top: .5px } }')
  assert.deepEqual([...got].sort(), ['a:b', 'c', 'd', 'e'])
})
