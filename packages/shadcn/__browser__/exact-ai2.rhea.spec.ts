import type { State } from '@culmjs/ui-base'
import { cellSuite } from './exact-n5.ts'
import { CELLS } from './ai-cells.ts'

// The AI elements after the pilot (plan, task, queue, chain of thought, terminal, stack trace, file tree, context, chat) against the radix-rhea docs previews: packages/base/gate/reference/shadcn-rhea/ai-<name>.html (SOURCE.md, AI elements).
// Rhea is the only style shadcn draws them in (README: Nova and New York have no reference page). Same widths (1280, 834, 390), both schemes, MAX_OVER 10; a pin has its todo.
const NO_MOTION = '*{transition:none!important}'
// shadcn's thread has `scrollbar-gutter: stable`, which keeps its room even where the test browser hides scrollbars; core has no such declaration (gap ai-chat-scroller), so the reference's is taken off. exact-ai-computed asserts the gap.
const NO_GUTTER = '*{scrollbar-gutter:auto!important}'
const base = { css: ['attachment-utilities.css'], refCss: NO_MOTION, culmCss: NO_MOTION, height: 2400 }
// Pinned (CULM_PINS=1 prints them); the cause of each is in the todo of the same name, and what is proved by removing it is in exact-ai-proofs.rhea.spec.ts.
// plan: shadcn's `tabular-nums` on the description (gap tabular-nums, proved there). queue completed: the check marks (gap ai-icon-set). terminal, stack trace and chain of thought: gap code-block-wrap (the pre is not wrapped) and the icons; at 390 px the boxes differ in height and the whole cell reads as over.
const PINS: Record<string, Partial<Record<number, number>>> = {
  // chat: the empty frame's icons (ai-icon-set); the thread's inline code without padding (ai-chat-markdown)
  'chat, empty|rest': { 1280: 81, 834: 81, 390: 81 },
  'chat, empty|hover': { 1280: 81, 834: 81, 390: 81 },
  'chat, empty|focus-visible': { 1280: 81, 834: 81, 390: 81 },
  'chat, thread|rest': { 1280: 12747, 834: 12747, 390: 13540 },
  'chain of thought, open|rest': { 1280: 26, 834: 26, 390: 22 },
  'plan, done|focus-visible': { 1280: 286, 834: 286, 390: 286 },
  'plan, done|hover': { 1280: 285, 834: 285, 390: 285 },
  'plan, done|rest': { 1280: 283, 834: 283, 390: 283 },
  'plan, in progress|rest': { 1280: 564, 834: 564, 390: 562 },
  'queue, completed|rest': { 1280: 11, 834: 11, 390: 11 },
  'queue, completed|focus-visible': { 1280: 11, 834: 11, 390: 11 },
  'queue, completed|hover': { 1280: 14, 834: 14, 390: 14 },
  'terminal, runs|focus-visible': { 1280: 373, 834: 373, 390: 126024 },
  'terminal, runs|hover': { 1280: 373, 834: 373, 390: 126024 },
  'stack trace, reset|focus-visible': { 1280: 116, 834: 116, 390: 137 },
  'stack trace, reset|hover': { 1280: 116, 834: 116, 390: 137 },
  'test results, run|focus-visible': { 1280: 203, 834: 203, 390: 101244 },
  'test results, run|hover': { 1280: 201, 834: 201, 390: 101244 },
  'subagent, run|focus-visible': { 1280: 264, 834: 264, 390: 388 },
  'subagent, run|hover': { 1280: 268, 834: 268, 390: 392 },
  'stack trace, invoice open|rest': { 1280: 102, 834: 102, 390: 96642 },
  'stack trace, invoice|rest': { 1280: 102, 834: 102, 390: 56994 },
  'stack trace, reset open|rest': { 1280: 190, 834: 190, 390: 174168 },
  'stack trace, reset|rest': { 1280: 116, 834: 116, 390: 137 },
  'test results, run|rest': { 1280: 201, 834: 201, 390: 101244 },
  'test results, suites|rest': { 1280: 275, 834: 275, 390: 569 },
  'subagent, run|rest': { 1280: 264, 834: 264, 390: 388 },
  'subagent, run open|rest': { 1280: 261, 834: 261, 390: 178416 },
  'subagent, running|rest': { 390: 32922 },
  'subagent, details|rest': { 1280: 142, 834: 142, 390: 5219 },
  'terminal, failed|rest': { 1280: 197, 834: 196, 390: 116466 },
  'terminal, open|rest': { 1280: 675, 834: 675, 390: 227622 },
  'terminal, runs|rest': { 1280: 373, 834: 373, 390: 126024 },
}
function gap(name: string, c: { state: string; width: number }): number | undefined {
  return PINS[`${name}|${c.state}`]?.[c.width]
}
const TODOS = [
  'gap tabular-nums: shadcn.ai.plan\'s description ("4 of 4 done") is `tabular-nums`; core has no `font-variant-numeric` declaration (283 to 286 px over, 564 for "1 of 4 done"; proved in exact-ai-proofs.rhea.spec.ts)',
  'gap ai-icon-set: the check marks of shadcn.ai.queue (circle-check, circle, list-checks, list-todo) and the file, folder and layers icons of the stack trace are filled outlines or stroked shapes of lucide\'s paths, where core has no such icon (11 px over on the queue)',
  'gap ai-ellipsis: core\'s clampLines breaks at a word, shadcn\'s truncate at a letter (390 px)',
  'gap ai-reset-forced-colors: forced colours draw core\'s clear refresh-cw over the reset button\'s rotate-cw (asserted in ai-behaviour)',
  'gap ai-code-wrap: shadcn wraps its code (`data-wrap`, pre-wrap) and the kit\'s `pre` does not (gap code-block-wrap). At 1280 px that alone is 197 to 675 px in shadcn.ai.terminal (0 to 13 with the reference not wrapped); at 390 px the output boxes of shadcn.ai.terminal and .stack-trace differ in height and the cell reads as over (exact-ai-proofs.rhea.spec.ts)',
  'gap ai-code-max-height: shadcn caps an output at 256 px (`max-h-64`) with a vertical scroll and a scrollbar track; core\'s overflow is one axis, so shadcn.ai.terminal draws the cap with a vertical scroll and no track, and a long line is cut (at 390 px the cut lines)',
  'gap ai-code-wrap (test-results): the failing test\'s message is wrapped by shadcn (`data-wrap`), and the kit\'s pre is not: at 390 px the run cell is 101,244 px over; with the wrap removed on the reference it is 0 px over at 1280 and 834 px (exact-ai-proofs.rhea.spec.ts)',
  'gap ai-split-text and ai-icon-set (test-results): the titles are split text in React ("Ran ", "5 tests..."; the file name, ", ", its count) and the flask, file, check, cross and dashed circle are filled outlines of lucide\'s strokes: 201 and 275 px over at 1280 px; merged and without icons both pages are 0 px over at 1280 and 834 px (exact-ai-proofs.rhea.spec.ts: merged alone 158 and 155, with the icons hidden 46 and 0, with the wrap removed 0)',
  'gap ai-chat-markdown (chat): a run takes no padding, so inline code has none (shadcn: px-1 py-0.5, 12,735 of the thread\'s 12,747 px at 1280) and the text after it starts a few px earlier; at 390 px a wrapped list line hangs under the text (shadcn: under the disc); the empty state\'s icon is a stroked shape (ai-icon-set). Proved by removal in exact-ai-proofs.rhea.spec.ts',
  'gap ai-chat-scroller: no scroller that keeps its place while a reply grows (shadcn.message-scroller is not in the kit): the thread is a column that scrolls; not visible in the compared cells',
  'gap ai-split-text, ai-icon-set and tabular-nums (subagent): the run is 264 px over at 1280 from React\'s split title (merged: 0 px over), the details 142 from the "48s" (`tabular-nums`) and the check icons (without both: 0 px over; exact-ai-proofs.rhea.spec.ts). At 390 px the run open is 178,416 px over from the wrapped code (ai-code-wrap) and the running and details cells from the title\'s ellipsis, which cuts a few characters earlier than shadcn\'s',
]
let first = true
const HOVERED = ['ai-queue', 'ai-chain-of-thought', 'ai-terminal', 'ai-stack-trace', 'ai-test-results', 'ai-subagent', 'ai-chat']
// subagent's third cell spins its icon and shimmers its title: both are held at their first frame
// (paused 4 s in, a whole number of turns of the 1 s spin and of the 2 s shimmer, and past the 200 ms fade of the content that opens on load)
const HELD = 'main > div > :nth-child(3) *{animation-play-state:paused!important;animation-delay:-4s!important}'
for (const [page, cells] of Object.entries(CELLS)) {
  const held = page === 'ai-subagent' ? { refCss: NO_MOTION + HELD, culmCss: NO_MOTION + HELD } : {}
  // hover and focus on the first row of each element whose cells here only had rest (plan and task have theirs in ai-cells.ts)
  const states = HOVERED.includes(page) ? cells.map((c, i) => (i === 0 ? { ...c, states: ['rest', 'hover', 'focus-visible'] as State[], // the chat: the Add context button (the reset button opens its tooltip in the kit, which a static reference cannot)
    part: page === 'ai-chat' ? 'form button' : 'button, a' } : c)) : cells
  const gutter = page === 'ai-chat' ? { refCss: NO_MOTION + NO_GUTTER } : {}
  cellSuite('rhea', { ...base, ...held, ...gutter, gap, page, cells: states, todos: first ? TODOS : [] })
  first = false
}
