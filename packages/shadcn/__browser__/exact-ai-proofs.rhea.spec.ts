import { cellSuite } from './exact-n5.ts'
import { card, nth, popupSuite } from './exact-anchored.ts'

// The pins of exact-ai.rhea.spec.ts, each proved by removing its cause on the reference page and measuring again: with the cause removed the cell is at most 10 px over (no pin).
// A pin whose cause is not removed here is not proved.
const NO_MOTION = '*{transition:none!important}'
const css = ['attachment-utilities.css']
// the third cell shimmers: its title is held at its first frame on both pages
const PAUSED = 'main > div > :nth-child(3) *{animation-play-state:paused!important}'

// 1. tabular-nums: shadcn's `tabular-nums` on the duration "12s". Removed on the reference (`font-variant-numeric: normal`), core's digits are proportional too.
cellSuite('rhea', {
  css,
  page: 'ai-reasoning',
  refCss: NO_MOTION + '[data-slot=trace-description]{font-variant-numeric:normal!important}',
  culmCss: NO_MOTION,
  cells: [
    { name: 'thought for 5s, open', block: 'shadcn.ai.reasoning', look: 'thought', click: ['button, a'] },
    { name: 'duration without tabular-nums', block: 'shadcn.ai.reasoning', look: 'duration', before: ['main > div > :nth-child(1) button'], states: ['rest', 'hover', 'focus-visible'], part: 'button, a' },
  ],
})
// 2. the title of the open error row: React writes "Failed to run", " " and the command as three text nodes (comment nodes between them), and Chrome places a split run up to half a pixel off a single run
// (the "i" of "version" is 0.5 px left in the kit's single run: 29 px over). With the nodes merged on the reference (ai-tool-merged.html: every `<!-- -->` removed) it drops from 29 px to 13: the split run is most of the pin, 13 px stay unexplained (pinned in exact-ai.rhea.spec.ts as 29 until it is).
cellSuite('rhea', {
  css,
  page: 'ai-tool-merged',
  refCss: NO_MOTION + PAUSED,
  culmCss: NO_MOTION + PAUSED,
  cells: [
    { name: 'ran', block: 'shadcn.ai.tool', look: 'ran' },
    { name: 'failed closed', block: 'shadcn.ai.tool', look: 'failed', settings: [['title', 'Failed to run pnpm dev']] },
    { name: 'running', block: 'shadcn.ai.tool', look: 'running' },
    { name: 'denied', block: 'shadcn.ai.tool', look: 'denied' },
    { name: 'failed, open, one text node', block: 'shadcn.ai.tool', look: 'failed', click: ['button, a'] },
  ],
  // the open row after merging: 13 px (measured), under the 29 it has with the split nodes
  gap: (name) => (name === 'failed, open, one text node' ? 13 : undefined),
})

// 3. the plan's description ("4 of 4 done", "1 of 4 done"): `tabular-nums` and, as in the title above, text split across nodes (React writes "4", " of ", "4", " done" apart). With both removed on the reference (ai-plan-merged.html, tabular-nums off)
// both plan cells should match (283 to 286 px and 564 px over without this); with the tabular digits removed alone they did not (measured), so the split text is a second cause.
cellSuite('rhea', {
  css,
  page: 'ai-plan-merged',
  refCss: NO_MOTION + '[data-slot=trace-description]{font-variant-numeric:normal!important}',
  culmCss: NO_MOTION,
  cells: [
    { name: 'plan, done without tabular-nums', block: 'shadcn.ai.plan', look: 'done', states: ['rest', 'hover', 'focus-visible'], part: 'button, a' },
    { name: 'plan, in progress without tabular-nums', block: 'shadcn.ai.plan', look: 'in-progress' },
  ],
  // what is left once both are removed (measured: 11 to 15 px): the check marks and rings of the steps (gap ai-icon-set), 11 px in shadcn.ai.queue's completed look too
  gap: () => 15,
})

// file tree: the 44 px of the open cell are the four file icons' folded corner (lucide's stroke has round caps and joins, a shape's stroke has butt caps: gap ai-icon-set; 11 px each, at x 44 to 64 of the shot, the corner of the page). With every icon hidden on both pages the cell is 0 px over.
cellSuite('rhea', {
  css,
  page: 'ai-file-tree',
  refCss: NO_MOTION + 'svg{visibility:hidden!important}',
  culmCss: NO_MOTION + 'svg{visibility:hidden!important}',
  cells: [{ name: 'tree, open without icons', block: 'shadcn.ai.file-tree', look: 'open', states: ['rest', 'hover', 'focus-visible'], part: 'button, a' }],
})

// context: the trigger's text is two nodes in React ("8", "% context"). With the nodes merged on the reference (ai-context-merged.html) the trigger and the card are 0 px over.
popupSuite('rhea', {
  block: 'shadcn.ai.context',
  page: 'ai-context-merged',
  align: 'center',
  blocks: [{ look: 'context' }, { look: 'context' }],
  cells: [
    { name: 'closed trigger, one text node', selector: nth(1) },
    { name: 'open trigger, one text node', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open card, one text node', selector: card(2), click: [`${nth(2)} button`] },
  ],
  // measured: 13 to 17 px stay in the card (the bar's rounded fill and the figures' split text; not reduced further)
  gap: (name) => (name === 'open card, one text node' ? 17 : undefined),
})
