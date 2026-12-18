import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.accordion: shadcn v4 (new-york) accordion.tsx at c666d3cf. AccordionItem is `border-b last:border-b-0`; AccordionTrigger a `py-4 text-sm font-medium` button with `hover:underline`; AccordionContent `text-sm` over a `pt-0 pb-4` div.
// An item is a native <details> (no script): its padding is the trigger's py-4 above the summary and the content's pb-4 below; the summary line is the trigger's 14 over 20 at weight 500, the answer a 14 over 20 text at weight 400 with a 16 px gap above.
// The summary takes no style of its own (core writes the details' style to the <details>), so what shadcn puts on the trigger button is drawn on the item: the underline on hover (gap accordion-hover-region). The chevron is core's marker
// (a .5em wedge in the item's colour that turns over in 200 ms: gap accordion-chevron), and the focus ring is not drawn (gap accordion-focus-ring).
// The answer slides open and closed in 200 ms, ease-out, as shadcn's accordion-down and accordion-up do: `opening` on the item's transition (core beta10 952ca886, compile/opening.ts:68-72, called at compile/stylesRules.ts:315: a ::details-content transition, clipped only while closed or sliding). The slide takes the transition's one `ms`, so the item's own transition-all, 150 ms in shadcn's trigger, is 200 here.
const item = (i: number, q: string, a: string): Node => ({
  id: `i${i}`,
  kind: 'details',
  name: `Item ${i}`,
  slot: {},
  props: { summary: q, name: 'faq', marker: 'chevron', markerMs: 200 },
  style: {
    base: { padding: [16, 0, 16, 0], size: 14, lineHeight: 20 / 14, weight: 500, color: c('foreground'), overflow: 'scroll-y', transition: { what: 'all', ms: 200, ease: 'out', opening: true }, ...(i < 3 ? { borderBottom: { width: 1, color: c('border') } } : {}) },
    hover: { underline: true },
  },
  children: [
    {
      id: `i${i}b`,
      kind: 'text',
      name: `Answer ${i}`,
      slot: {},
      props: { level: 'p', runs: [{ text: a }] },
      style: { base: { float: 'start', width: 'fill', padding: [16, 0, 0, 0], size: 14, lineHeight: 20 / 14, weight: 400, color: c('foreground') } },
    },
  ],
})

const samples = [
  ['What is included?', 'Everything on the plan, with no extra fees.'],
  ['Can I cancel?', 'Yes, at any time, from your account page.'],
  ['Where do I get help?', 'Write to us and we reply within a day.'],
]

const OPEN = ['none', '1', '2', '3']
// Choosing clears every path any option writes, then writes the chosen one; "none" writes nothing, so it reads back as the default.
const open = Object.fromEntries(OPEN.map((k) => [k, { write: k === 'none' ? {} : { [`i${k}.props.open`]: true }, remove: [1, 2, 3].map((i) => `i${i}.props.open`).filter((p) => p !== `i${k}.props.open`) }]))

const text = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export const accordion: BlockDef = {
  id: 'shadcn.accordion',
  version: 3,
  name: 'Accordion',
  category: 'content',
  guide:
    'Three questions that open to an answer, native details: no script. Safe in a surface: the profile needs the column, details and text kinds, and shadcn.accordion in blocks. Settings question1..3, answer1..3, open (none, 1, 2 or 3: the item that starts open), group (the shared name, default faq; 1-32 lowercase letters, digits or dashes). Give each accordion on a page its own group; an empty group lets several open.',
  looks: [
    {
      id: 'faq',
      name: 'FAQ',
      tree: { id: 'root', kind: 'column', name: 'FAQ', slot: {}, style: { base: { gap: 0 } }, children: samples.map(([q, a], i) => item(i + 1, q, a)) },
    },
  ],
  settings: [
    ...[1, 2, 3].flatMap((i) => [text(`question${i}`, `Question ${i}`, `i${i}.props.summary`), text(`answer${i}`, `Answer ${i}`, `i${i}b.props.runs`)]),
    { key: 'open', label: 'Open item', type: 'select', options: OPEN.map((value) => ({ label: value === 'none' ? 'None' : `Item ${value}`, value })), actions: [{ do: 'choose', options: open, default: 'none' }] },
    // One text setting writes the three items; empty clears the name, so they open independently.
    // A switch cannot do this: a choose reads its option key back as a string, so off would read as on.
    { key: 'group', label: 'Group', type: 'text', actions: [{ do: 'set', path: [1, 2, 3].map((i) => `i${i}.props.name`), unsetWhenEmpty: true }] },
  ],
}
