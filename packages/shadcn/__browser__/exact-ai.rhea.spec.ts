import { cellSuite } from './exact-n5.ts'

// The AI elements (shadcn.ai.*) against ui.shadcn.com's radix-rhea docs previews, read in a browser: packages/base/gate/reference/shadcn-rhea/ai-<name>.html (SOURCE.md, AI elements).
// Rhea is the only style shadcn draws them in. Nova and New York have no reference page: the parts (button, item, marker, trace, code-block) are compared in all three by their own specs.
// A cell is a child of the page's column; the reference's n-th child is the n-th cell. Same widths (1280, 834, 390), both schemes, MAX_OVER 10 as every exact spec.
const NO_MOTION = '*{transition:none!important}'
const base = {
  css: ['attachment-utilities.css'],
  refCss: NO_MOTION,
  culmCss: NO_MOTION,
  gap,
}
const TODOS = [
    'gap tabular-nums: shadcn.ai.reasoning\'s duration ("12s") is `tabular-nums`; core has no `font-variant-numeric` declaration, so its digits are proportional (245 px over, 432 with the focus ring)',
    'gap ai-icon-set: core\'s icon set has no circle-check and no arrow-up-right: shadcn.ai.reasoning\'s duration look and shadcn.ai.sources draw them as the filled outline of lucide\'s round-capped stroke (a shape\'s stroke has butt caps); 0 px over in both (the sources\' 213 px was the reference page missing shadcn\'s `-ml-1` rule: gate/missing-rules.ts)',
    'gap ai-split-text: shadcn\'s title is three text nodes ("Failed to run", " ", the command) and Chrome places a split run up to half a pixel off a single run: the "i" of "--version" in the open error row (29 px over, proved by merging the nodes on the reference: exact-ai-proofs.rhea.spec.ts)',
    'gap ai-trigger-name: a row\'s button and a link\'s name for a screen reader are their own settings (rowName, summaryName, name to name3): a text setting writes runs, and core\'s button label is a plain string, so one setting cannot write the title and the name',
    'gap ai-checkpoint-name: shadcn\'s Restore button has the name "Restore to <label>"; core\'s button has no aria-label, so its name is its words, "Restore"',
    'gap ai-live: streaming text, the elapsed-time counter, a row that opens while the model thinks and closes when it finishes, and a confirmation that becomes a tool line once answered need script and live data; the kit draws each state as a look (thought, duration, thinking, ran, failed, running, denied, confirmation)',
    'gap ai-sources-new-tab: shadcn\'s source links have target=_blank and "(opens in a new tab)" for a screen reader; a core button link opens in the same tab (the same gap as shadcn.trace\'s link look)',
    'gap ai-file-focus: shadcn.ai.file-tree\'s focus ring is shadcn\'s Button ring: ring-3 ring-ring/30 and the 1 px border in the ring colour (`focus-visible:border-ring`); the kit\'s ring belongs to the transparent button over the row and has no border to colour (1,640 to 5,200 px over in the first row\'s focus cell, the same ring in a lighter edge)',
    'gap ai-file-selected-edge: the file in view (`bg-accent`) is 44 px over at every width: the fill\'s rounded ends, the row\'s radius being a 1 px border (transparent in shadcn, absent from the kit\'s row fill) away; measured, not yet reduced',
    'gap trace-content-slide: shadcn.ai.reasoning, .tool and .sources open with shadcn.trace\'s collapsible: the content fades in over 200 ms where shadcn slides its height, and closing is instant',
]
// only the running cell (the third child) is held: the open cells' content fades in with an animation that must finish
const PAUSED = 'main > div > :nth-child(3) *{animation-play-state:paused!important}'
// Pinned (CULM_PINS=1 prints them; the cause of each is in the todo of the same name). The numbers are the same at 1280, 834 and 390 px, light and dark.
const PINS: Record<string, number> = {
  // "12s": shadcn's `tabular-nums` makes the digits one width (gap tabular-nums); the focus ring and the box edge move with the row's width
  'thought with a duration, closed|rest': 245,
  'thought with a duration, closed|hover': 249,
  'thought with a duration, closed|focus-visible': 432,
  // the title of the open error row: three text nodes in shadcn's, one run here (gap ai-split-text)
  'failed, open over its output|rest': 29,
}
// the file tree: shadcn's focus ring also colours the row's 1 px border (focus-visible:border-ring); the kit's ring is the transparent button's, with no border (gap ai-file-focus). The rest cells are 44 px at every width: the in-view row's rounded ends (gap ai-file-selected-edge)
const TREE_FOCUS: Record<number, number> = { 1280: 5200, 834: 3416, 390: 1640 }
function gap(name: string, c: { state: string; width?: number }): number | undefined {
  if (name === 'tree, open') return c.state === 'focus-visible' ? TREE_FOCUS[c.width ?? 0] : 44
  return PINS[`${name}|${c.state}`]
}
const button = 'button'
const row = 'button, a'

cellSuite('rhea', { ...base, todos: TODOS, page: 'ai-checkpoint', cells: [{ name: 'checkpoint', block: 'shadcn.ai.checkpoint', look: 'checkpoint', states: ['rest', 'hover', 'focus-visible'], part: button }] })
cellSuite('rhea', { ...base, page: 'ai-confirmation', cells: [{ name: 'confirmation', block: 'shadcn.ai.confirmation', look: 'confirmation', states: ['rest', 'hover', 'focus-visible'], part: button }] })
cellSuite('rhea', { ...base, page: 'ai-suggestion', cells: [{ name: 'suggestions', block: 'shadcn.ai.suggestion', look: 'row', states: ['rest', 'hover', 'focus-visible'], part: button }] })
cellSuite('rhea', {
  ...base,
  page: 'ai-reasoning',
  cells: [
    { name: 'thought for 5s, open', block: 'shadcn.ai.reasoning', look: 'thought', click: [row] },
    { name: 'thought with a duration, closed', block: 'shadcn.ai.reasoning', look: 'duration', before: ['main > div > :nth-child(1) button'], states: ['rest', 'hover', 'focus-visible'], part: row },
    // the third child: open as inserted, its title shimmers: every animation is put 200 ms in on both pages (the content's fade is over, the shimmer is 10% along its 2 s cycle)
    { name: 'thinking, open and shimmering', block: 'shadcn.ai.reasoning', look: 'thinking', before: ['main > div > :nth-child(1) button'], pause: 200 },
  ],
})
cellSuite('rhea', {
  ...base,
  // the running title shimmers: both pages are held at their first frame (the page also holds scroll-driven edge fades, which `pause` cannot set a time on)
  refCss: NO_MOTION + PAUSED,
  culmCss: NO_MOTION + PAUSED,
  page: 'ai-tool',
  cells: [
    { name: 'ran, closed', block: 'shadcn.ai.tool', look: 'ran', states: ['rest', 'hover', 'focus-visible'], part: row },
    { name: 'failed, closed', block: 'shadcn.ai.tool', look: 'failed', settings: [['title', 'Failed to run pnpm dev']], states: ['rest', 'hover'], part: row },
    { name: 'running', block: 'shadcn.ai.tool', look: 'running' },
    { name: 'denied', block: 'shadcn.ai.tool', look: 'denied' },
    { name: 'failed, open over its output', block: 'shadcn.ai.tool', look: 'failed', click: [row] },
  ],
})
cellSuite('rhea', { ...base, page: 'ai-sources', cells: [{ name: 'sources, open', block: 'shadcn.ai.sources', look: 'sources', click: [row] }] })
cellSuite('rhea', {
  ...base,
  page: 'ai-file-tree',
  cells: [
    { name: 'tree, open', block: 'shadcn.ai.file-tree', look: 'open', states: ['rest', 'hover', 'focus-visible'], part: row },
    { name: 'tree, closed', block: 'shadcn.ai.file-tree', look: 'closed' },
  ],
})
