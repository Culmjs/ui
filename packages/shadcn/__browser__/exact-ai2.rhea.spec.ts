import { cellSuite } from './exact-n5.ts'
import { CELLS } from './ai-cells.ts'

// The AI elements after the pilot (plan, task, queue, chain of thought, terminal, stack trace, file tree, context, chat) against the radix-rhea docs previews: packages/base/gate/reference/shadcn-rhea/ai-<name>.html (SOURCE.md, AI elements).
// Rhea is the only style shadcn draws them in (README: Nova and New York have no reference page). Same widths (1280, 834, 390), both schemes, MAX_OVER 10; a pin has its todo.
const NO_MOTION = '*{transition:none!important}'
const base = { css: ['attachment-utilities.css'], refCss: NO_MOTION, culmCss: NO_MOTION, height: 2400 }
// Pinned (CULM_PINS=1 prints them); the cause of each is in the todo of the same name, and what is proved by removing it is in exact-ai-proofs.rhea.spec.ts.
// plan: shadcn's `tabular-nums` on the description (gap tabular-nums, proved there). queue completed: the check marks (gap ai-icon-set). terminal, stack trace and chain of thought: gap code-block-wrap and the glyphs of the output (the pre is not wrapped, box-drawing and symbol glyphs come from another fallback font), so at 390 px the boxes differ in height and the whole cell reads as over.
const PINS: Record<string, Partial<Record<number, number>>> = {
  // chat: the empty frame's icons (ai-icon-set); the thread's inline code without padding (ai-chat-markdown)
  'chat, empty|rest': { 1280: 98, 834: 99, 390: 98 },
  'chat, thread|rest': { 1280: 13944, 834: 13945, 390: 14458 },
  'chain of thought, open|rest': { 1280: 26, 834: 26, 390: 22 },
  'plan, done|focus-visible': { 1280: 286, 834: 286, 390: 286 },
  'plan, done|hover': { 1280: 285, 834: 285, 390: 285 },
  'plan, done|rest': { 1280: 283, 834: 283, 390: 283 },
  'plan, in progress|rest': { 1280: 564, 834: 564, 390: 562 },
  'queue, completed|rest': { 1280: 11, 834: 11, 390: 11 },
  'stack trace, invoice open|rest': { 1280: 165, 834: 165, 390: 101952 },
  'stack trace, invoice|rest': { 1280: 102, 834: 102, 390: 56994 },
  'stack trace, reset open|rest': { 1280: 247, 834: 247, 390: 179478 },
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
  'gap ai-glyph-fallback: the symbols of a terminal\'s output (a triangle, check marks, box-drawing characters, an f with a hook) come from another fallback font than shadcn\'s page uses (373 to 675 px over at 1280 px in shadcn.ai.terminal; the ASCII of the same lines matches). Not proved by removing it.',
  'gap ai-code-wrap: at 390 px shadcn wraps a long line of a code block (`data-wrap`, pre-wrap) and the kit\'s `pre` does not (gap code-block-wrap): the output boxes of shadcn.ai.terminal and .stack-trace differ in height there, and the cell reads as over',
  'gap ai-code-max-height: shadcn caps an output at 256 px (`max-h-64`) with a vertical scroll and a scrollbar track; core\'s overflow is one axis, so shadcn.ai.terminal draws the cap with a vertical scroll and no track, and a long line is cut (at 1280 px the failed run is 197 px over: single ASCII characters a subpixel apart, cause not proved (the fade mask, grid and scroll box of the reference change nothing); at 390 px the cut lines)',
  'gap ai-code-wrap (test-results): the failing test\'s message is wrapped by shadcn (`data-wrap`), and the kit\'s pre is not: at 390 px the run cell is 101,244 px over; with the wrap removed on the reference it is 0 px over at 1280 and 834 px (exact-ai-proofs.rhea.spec.ts)',
  'gap ai-split-text and ai-icon-set (test-results): the titles are split text in React ("Ran ", "5 tests..."; the file name, ", ", its count) and the flask, file, check, cross and dashed circle are filled outlines of lucide\'s strokes: 201 and 275 px over at 1280 px; merged and without icons both pages are 0 px over at 1280 and 834 px (exact-ai-proofs.rhea.spec.ts: merged alone 158 and 155, with the icons hidden 46 and 0, with the wrap removed 0)',
  'gap ai-chat-markdown (chat): a run takes no padding, so inline code has none (shadcn: px-1 py-0.5, about 13,750 of the thread\'s 13,944 px at 1280) and the text after it starts a few px earlier; at 390 px a wrapped list line hangs under the text (shadcn: under the disc); the reset button draws core\'s refresh-cw for rotate-cw and the empty state\'s icon is a stroked shape (ai-icon-set). Proved by removal in exact-ai-proofs.rhea.spec.ts',
  'gap ai-chat-scroller: no scroller that keeps its place while a reply grows (shadcn.message-scroller is not in the kit): the thread is a column that scrolls; not visible in the compared cells',
  'gap ai-split-text, ai-icon-set and tabular-nums (subagent): the run is 264 px over at 1280 from React\'s split title (merged: 0 px over), the details 142 from the "48s" (`tabular-nums`) and the check icons (without both: 0 px over; exact-ai-proofs.rhea.spec.ts). At 390 px the run open is 178,416 px over from the wrapped code (ai-code-wrap) and the running and details cells from the title\'s ellipsis, which cuts a few characters earlier than shadcn\'s',
]
let first = true
// subagent's third cell spins its icon and shimmers its title: both are held at their first frame
// (paused 4 s in, a whole number of turns of the 1 s spin and of the 2 s shimmer, and past the 200 ms fade of the content that opens on load)
const HELD = 'main > div > :nth-child(3) *{animation-play-state:paused!important;animation-delay:-4s!important}'
for (const [page, cells] of Object.entries(CELLS)) {
  const held = page === 'ai-subagent' ? { refCss: NO_MOTION + HELD, culmCss: NO_MOTION + HELD } : {}
  cellSuite('rhea', { ...base, ...held, gap, page, cells, todos: first ? TODOS : [] })
  first = false
}
