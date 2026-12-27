import { cellSuite } from './exact-n5.ts'

// shadcn.ai.chat, look `exchange`, against the docs' message pattern (ai-chat-exchange.html).
// The reference's inline code has its padding taken off (a run takes none: gap ai-chat-markdown; with the padding on: 8,428 px over at 1280, 7,275 at 834, 5,444 at 390).
// What stays is the two icons the kit draws as shapes, the question's pencil (6 to 8 px) and Retry (20 px): with both hidden on both pages the cell is 0 px over at every width and scheme (the second suite).
// Their butt caps (gap ai-icon-set) are about half of it: butt caps and miter joins on the reference's two give 12 to 13 px; the other half is not proved.
const NO_MOTION = '*{transition:none!important}'
const NO_PAD = 'main p code{padding:0!important}'
const SHAPES = 'svg:has(path[d^="M21.174"]),svg:has(path[d^="M21 12a9 9 0 0 0-9-9"]){visibility:hidden!important}'
for (const [name, hidden, gap] of [['exchange', '', 28], ['exchange, without the two shape icons', SHAPES, undefined]] as const)
  cellSuite('rhea', {
    css: ['attachment-utilities.css'],
    page: 'ai-chat-exchange',
    refCss: NO_MOTION + NO_PAD + hidden,
    culmCss: NO_MOTION + hidden,
    height: 2400,
    cells: [{ name, block: 'shadcn.ai.chat', look: 'exchange' }],
    gap: () => gap,
  })
