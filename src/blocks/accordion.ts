import type { BlockDef, Node, Setting } from '@culmjs/core'

// A native <details>: it opens and closes with no script, and the shared name closes the others.
// The line border is on the bottom side only and `line` is not chromatic, so culm check does not read it as a side-stripe.
const item = (i: number, q: string, a: string): Node => ({
  id: `i${i}`,
  kind: 'details',
  name: `Item ${i}`,
  slot: {},
  props: { summary: q, name: 'faq', marker: 'chevron-end' },
  style: { base: { padding: [16, 0, 16, 0], size: 16, weight: 500, color: 'ink', borderBottom: { width: 1, color: 'line' } } },
  children: [
    {
      id: `i${i}b`,
      kind: 'text',
      name: `Answer ${i}`,
      slot: {},
      props: { level: 'p', runs: [{ text: a }] },
      style: { base: { padding: [8, 0, 0, 0], size: 15, weight: 400, color: 'ink' } },
    },
  ],
})

const samples = [
  ['What is included?', 'Everything on the plan, with no extra fees.'],
  ['Can I cancel?', 'Yes, at any time, from your account page.'],
  ['Where do I get help?', 'Write to us and we reply within a day.'],
]

const text = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

// A switch cannot drive this (a choose reads its option key back as a string, so off reads as on), so one/many is a select.
// Many has nothing to read back, so it is the choose default: it is what reads when no item holds the name.
const single = {
  one: { write: Object.fromEntries([1, 2, 3].map((i) => [`i${i}.props.name`, 'faq'])) },
  many: { remove: [1, 2, 3].map((i) => `i${i}.props.name`) },
}

export const accordion: BlockDef = {
  id: 'ui.accordion',
  version: 1,
  name: 'Accordion',
  category: 'content',
  guide:
    'Three questions that open to an answer, native details: no script. Safe in a surface: the profile needs the column, details and text kinds, and ui.accordion in blocks. Settings question1..3, answer1..3, single (one: opening an item closes the others; many: items open independently).',
  looks: [
    {
      id: 'faq',
      name: 'FAQ',
      tree: { id: 'root', kind: 'column', name: 'FAQ', slot: {}, children: samples.map(([q, a], i) => item(i + 1, q, a)) },
    },
  ],
  settings: [
    ...[1, 2, 3].flatMap((i) => [text(`question${i}`, `Question ${i}`, `i${i}.props.summary`), text(`answer${i}`, `Answer ${i}`, `i${i}b.props.runs`)]),
    {
      key: 'single',
      label: 'Open one at a time',
      type: 'select',
      options: [
        { label: 'One at a time', value: 'one' },
        { label: 'Each on its own', value: 'many' },
      ],
      actions: [{ do: 'choose', options: single, default: 'many' }],
    },
  ],
}
