import { cellSuite } from './exact-n5.ts'
import { CELLS } from './ai-cells.ts'

// The AI elements after the pilot (plan, task, queue, chain of thought, terminal, stack trace, file tree, context) against the radix-rhea docs previews: packages/base/gate/reference/shadcn-rhea/ai-<name>.html (SOURCE.md, AI elements).
// Rhea is the only style shadcn draws them in (README: Nova and New York have no reference page). Same widths (1280, 834, 390), both schemes, MAX_OVER 10; a pin has its todo.
const NO_MOTION = '*{transition:none!important}'
const base = { css: ['attachment-utilities.css', 'ai-utilities.css'], refCss: NO_MOTION, culmCss: NO_MOTION, height: 2400 }
// Pinned (CULM_PINS=1 prints them); the cause of each is in the todo of the same name, and what is proved by removing it is in exact-ai-proofs.rhea.spec.ts.
// plan: shadcn's `tabular-nums` on the description (gap tabular-nums, proved there). queue completed: the check marks (gap ai-icon-set). terminal, stack trace and chain of thought: gap code-block-wrap and the glyphs of the output (the pre is not wrapped, box-drawing and symbol glyphs come from another fallback font), so at 390 px the boxes differ in height and the whole cell reads as over.
const PINS: Record<string, Partial<Record<number, number>>> = {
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
  'terminal, failed|rest': { 1280: 2940, 834: 7441, 390: 116466 },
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
  'gap ai-code-max-height: shadcn caps an output at 256 px (`max-h-64`) with a vertical scroll and a scrollbar track; core\'s overflow is one axis, so shadcn.ai.terminal draws the cap with a vertical scroll and no track, and a long line is cut (the failed run: 2,940 px over at 1280 px)',
]
let first = true
for (const [page, cells] of Object.entries(CELLS)) {
  cellSuite('rhea', { ...base, gap, page, cells, todos: first ? TODOS : [] })
  first = false
}
