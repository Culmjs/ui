import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { accordionValues } from '../styles/accordion.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.accordion: shadcn v4 (new-york) accordion.tsx at c666d3cf. AccordionItem is `border-b last:border-b-0`; AccordionTrigger a `flex flex-1 items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium outline-none hover:underline focus-visible:ring-[3px] ring-ring/50` button holding a `size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-200` chevron that turns 180 degrees when open; AccordionContent `text-sm` over a `pt-0 pb-4` div.
// An item is a native <details> (no script). Core beta10 styles its summary (Task 1.8), which is the trigger: `style.base.summary` is the trigger's box (py-4, rounded-md), `style.hover.summary` its underline (the trigger alone: the answer inherits none, so the answer needs no float and the item no overflow),
// `style.focus` the focus ring (`outline: 'none'` and `summary.shadow`, a 3 px ring-ring/50: core draws it on keyboard focus only, as focus-visible does) and `props.summaryIcon` lucide's chevron-down (16 px, muted-foreground) that turns over in 200 ms (`turn`, `markerMs`) with the browser's marker gone (`marker: 'none'`).
// The text the summary shows (14 over 20 at weight 500) is the item's own, which the summary inherits; the answer is a 14 over 20 text at weight 400 with its pb-4 and nothing above it (the 16 px between the question and the answer is the trigger's py-4).
// Core lays the summary out with `align-items: center` and a .5em gap where shadcn's trigger is `items-start gap-4`: a one-line question matches (the 16 px chevron is nudged 2 px down in a 20 px line, which is its centre), a two-line one centres the chevron where shadcn's stays by the first line (gaps accordion-chevron-align, accordion-trigger-gap). The trigger is exact at rest and in its end states, which is all the gate sees (it waits 400 ms); the ring is whole at once where shadcn's fades in over 150 ms, the chevron eases with CSS `ease` where shadcn's is cubic-bezier(0.4,0,0.2,1), and under reduced motion it is at 180 degrees at once where shadcn's still turns (gap accordion-trigger-motion).
// The answer slides open and closed in 200 ms, ease-out, as shadcn's accordion-down and accordion-up do: `opening` on the item's transition (core beta10 952ca886, compile/opening.ts:68-72, called at compile/stylesRules.ts:315: a ::details-content transition, clipped only while closed or sliding). The slide takes the transition's one `ms`, so the item's own transition-all, 150 ms in shadcn's trigger, is 200 here.
// Nova and Rhea (src/styles/accordion.ts): the trigger's padding and corner, the answer's padding, Rhea's frame and its open item's fill. The chevron turns in every style where Base swaps a down and an up icon (the end state is the same chevron); Nova and Rhea have no `translate-y-0.5` on it, so core's centred chevron sits 2 px lower than theirs (gap accordion-chevron-offset). Nova's trigger has `focus-visible:border-ring` on a 1 px transparent border, which a summary cannot draw (gap accordion-trigger-border); Rhea's has no focus ring at all.
const samples = [
  ['What is included?', 'Everything on the plan, with no extra fees.'],
  ['Can I cancel?', 'Yes, at any time, from your account page.'],
  ['Where do I get help?', 'Write to us and we reply within a day.'],
]

const OPEN = ['none', '1', '2', '3']
// Choosing clears every path any option writes, then writes the chosen one; "none" writes nothing, so it reads back as the default.
const open = Object.fromEntries(OPEN.map((k) => [k, { write: k === 'none' ? {} : { [`i${k}.props.open`]: true }, remove: [1, 2, 3].map((i) => `i${i}.props.open`).filter((p) => p !== `i${k}.props.open`) }]))

const text = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export function accordionKit(style: StyleName): BlockDef {
  const v = accordionValues[style]
  const ring = { x: 0, y: 0, blur: 0, spread: 3, color: v.ring ?? c('ring-50') }
  const item = (i: number, q: string, a: string): Node => ({
    id: `i${i}`,
    kind: 'details',
    name: `Item ${i}`,
    slot: {},
    props: { summary: q, name: 'faq', marker: 'none', markerMs: 200, summaryIcon: { name: 'chevron-down', size: 16, color: c('muted-foreground'), turn: true } },
    style: {
      base: { size: 14, lineHeight: 20 / 14, weight: 500, color: c('foreground'), transition: { what: 'all', ms: 200, ease: 'out', opening: true }, summary: { padding: v.trigger.padding, radius: v.trigger.radius }, ...(i < 3 ? { borderBottom: { width: 1, color: c('border') } } : {}) },
      hover: { summary: { underline: true } },
      ...(v.ring ? { focus: { outline: 'none' as const, summary: { shadow: [ring] } } } : {}),
      ...(v.openFill ? { open: { bg: v.openFill } } : {}),
    },
    children: [
      {
        id: `i${i}b`,
        kind: 'text',
        name: `Answer ${i}`,
        slot: {},
        props: { level: 'p', runs: [{ text: a }] },
        style: { base: { padding: v.answer.padding, size: 14, lineHeight: 20 / 14, weight: 400, color: c('foreground') } },
      },
    ],
  })

  return {
    id: 'shadcn.accordion',
    version: 4,
    name: 'Accordion',
    category: 'content',
    guide:
      'Three questions that open to an answer, native details: no script. Safe in a surface: the profile needs the column, details and text kinds, and shadcn.accordion in blocks. Settings question1..3, answer1..3, open (none, 1, 2 or 3: the item that starts open), group (the shared name, default faq; 1-32 lowercase letters, digits or dashes). Give each accordion on a page its own group; an empty group lets several open.',
    looks: [
      {
        id: 'faq',
        name: 'FAQ',
        tree: {
          id: 'root',
          kind: 'column',
          name: 'FAQ',
          slot: {},
          style: { base: { gap: 0, ...(v.root ? { border: { width: 1, color: c('border') }, radius: v.root.radius, overflow: 'clip' as const } : {}) } },
          children: samples.map(([q, a], i) => item(i + 1, q, a)),
        },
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
}

export const accordion: BlockDef = accordionKit('new-york')
