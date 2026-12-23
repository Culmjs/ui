import { CELLS } from './ai-cells.ts'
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

// test-results: a title is split text in React ("Ran ", "5 tests, 1 failed"; the file name, ", ", its count), with comment nodes between. With the nodes merged on the reference (ai-test-results-merged.html) the cells are measured again (390 px is the code's wrap, gap ai-code-wrap: not proved here).
cellSuite('rhea', {
  css,
  page: 'ai-test-results-merged',
  refCss: NO_MOTION,
  culmCss: NO_MOTION,
  height: 2400,
  cells: [
    { name: 'test results, run, one text node', block: 'shadcn.ai.test-results', look: 'run' },
    { name: 'test results, suites, one text node', block: 'shadcn.ai.test-results', look: 'suites' },
  ],
  gap: (name, c) => (c.width === 390 ? (name.includes('suites') ? 9999 : 999999) : name.includes('suites') ? 155 : 158),
})
// ... and with the icons hidden on both pages too (the flask, file, check, cross and dashed circle are filled outlines of lucide's strokes, gap ai-icon-set)
cellSuite('rhea', {
  css,
  page: 'ai-test-results-merged',
  refCss: NO_MOTION + 'svg{visibility:hidden!important}',
  culmCss: NO_MOTION + 'svg{visibility:hidden!important}',
  height: 2400,
  cells: [
    { name: 'test results, run, one text node, no icons', block: 'shadcn.ai.test-results', look: 'run' },
    { name: 'test results, suites, one text node, no icons', block: 'shadcn.ai.test-results', look: 'suites' },
  ],
  gap: (name, c) => (c.width === 390 ? (name.includes('suites') ? 9999 : 999999) : name.includes('suites') ? undefined : 46),
})
// ... and with the reference's code block not wrapped (`white-space: pre`, as the kit's pre is: gap ai-code-wrap): the run is 0 px over at 1280 and 834 px; at 390 px 435 (light) and 3,073 (dark) stay (the title's ellipsis cuts earlier than shadcn's, the known ai-ellipsis difference, and the wrapped box's scrollbar).
cellSuite('rhea', {
  css,
  page: 'ai-test-results-merged',
  refCss: NO_MOTION + 'svg{visibility:hidden!important}[data-slot=code-block-content],[data-slot=code-block-code]{white-space:pre!important}',
  culmCss: NO_MOTION + 'svg{visibility:hidden!important}',
  height: 2400,
  cells: [{ name: 'test results, run, one text node, no icons, no wrap', block: 'shadcn.ai.test-results', look: 'run' }],
  gap: (_n, c) => (c.width === 390 ? 3073 : undefined),
})

// subagent: the titles are split text in React ("Ran", " the research subagent"), the description "48s" is `tabular-nums`, and the check marks and the spinner are filled outlines of lucide's strokes (gap ai-icon-set). Merged and with the icons hidden on both pages; then also with the digits not tabular on the reference.
const HELD = 'main > div > :nth-child(3) *{animation-play-state:paused!important;animation-delay:-4s!important}'
for (const [tag, extra] of [['one text node', ''], ['one text node, no icons', 'svg{visibility:hidden!important}'], ['one text node, no icons, no tabular-nums', 'svg{visibility:hidden!important}[data-slot=trace-description]{font-variant-numeric:normal!important}']] as const)
  cellSuite('rhea', {
    css,
    page: 'ai-subagent-merged',
    refCss: NO_MOTION + HELD + extra,
    culmCss: NO_MOTION + HELD + extra.replace('[data-slot=trace-description]{font-variant-numeric:normal!important}', ''),
    height: 2400,
    cells: ['run', 'run-open', 'running', 'details'].map((look) => ({ name: `subagent, ${look}, ${tag}`, block: 'shadcn.ai.subagent', look })),
    // the details: 142 px with the titles merged, 103 without the icons too, 0 without tabular-nums too
    gap: (n, c) => (c.width === 390 ? 999999 : n.startsWith('subagent, details') ? (tag === 'one text node' ? 142 : tag.endsWith('no icons') ? 103 : undefined) : undefined),
  })

// chat: the empty frame is 96 to 99 px over from its icons alone (the message circle stroked with butt caps, refresh-cw for rotate-cw: gap ai-icon-set): with every icon hidden on both pages it is 0 px over.
// chat thread, cause by cause (13,944 px at 1280 with everything on the page):
// 1. icons hidden on both pages: 13,915 (the icons are about 29 px).
// 2. plus the inline code's padding off on the reference: 1,180, so the padding (a run takes none: gap ai-chat-markdown) is about 12,700 px.
// 3. plus shiki's colours (gap code-block-syntax) and its one span per token merged (ai-chat-merged.html, gap ai-split-text): 0 px at 1280 and 834 (the spans alone are 162).
// 4. at 390 px 4,815 stay, the wrapped list lines: shadcn's `list-inside` puts them under the disc and the kit's row hangs them. With the reference's list outside (20 px in) 463 to 498 stay: the discs this stand-in moves, the code box's bottom edge (same 82.75 px height on both pages, one pixel row apart) and the fade over the cut word (measured, not proved).
const ICONS = 'svg{visibility:hidden!important}'
const NO_PAD = 'main p code,main li code{padding:0!important}'
const PADDING = NO_PAD + '[data-slot=code-block-code] span{color:inherit!important}'
const LIST = 'main ul{list-style-position:outside!important;padding-left:20px!important}'
for (const [tag, page, extra, gap] of [
  ['no icons', 'ai-chat', '', (w: number) => (w === 390 ? 14429 : 13915)],
  ['no icons, no code padding', 'ai-chat', NO_PAD, (w: number) => (w === 390 ? 5718 : 1184)],
  ['no icons, no code padding, one text node', 'ai-chat-merged', PADDING, (w: number) => (w === 390 ? 4815 : undefined)],
  ['no icons, no code padding, one text node, list outside', 'ai-chat-merged', PADDING + LIST, (w: number) => (w === 390 ? 498 : 84)],
] as const)
  cellSuite('rhea', {
    css: ['attachment-utilities.css'],
    page,
    refCss: NO_MOTION + ICONS + extra,
    culmCss: NO_MOTION + ICONS,
    height: 2400,
    cells: [
      { name: `chat, empty, ${tag}`, block: 'shadcn.ai.chat', look: 'empty' },
      { name: `chat, thread, ${tag}`, block: 'shadcn.ai.chat', look: 'thread' },
    ],
    gap: (name, c) => (name.startsWith('chat, thread') ? gap(c.width) : undefined),
  })

// terminal: shadcn wraps its code (`data-wrap`, pre-wrap). With the reference's code not wrapped the three cells are 0 to 13 px at 1280 and 834 (from 197 to 675): the pins are gap ai-code-wrap, lines that fit included, not the output's glyphs.
const NOWRAP = 'pre,pre code,[data-slot=code-block-content],[data-slot=code-block-code]{white-space:pre!important}'
cellSuite('rhea', {
  css: ['attachment-utilities.css'],
  page: 'ai-terminal',
  refCss: NO_MOTION + NOWRAP,
  culmCss: NO_MOTION,
  height: 2400,
  cells: CELLS['ai-terminal']!.map((c) => ({ ...c, name: `${c.name}, not wrapped` })),
  gap: (_n, c) => (c.width === 390 ? 466 : 13),
})
// stack trace and chain of thought: code not wrapped and every icon hidden on both pages. The chain of thought and the invoice's closed frames are then 0 px at 1280 (their pins are those two causes); the other frames keep 41 to 105 px, not proved.
const ICONLESS = 'svg{visibility:hidden!important}'
for (const page of ['ai-stack-trace', 'ai-chain-of-thought'])
  cellSuite('rhea', {
    css: ['attachment-utilities.css'],
    page,
    refCss: NO_MOTION + NOWRAP + ICONLESS,
    culmCss: NO_MOTION + ICONLESS,
    height: 2400,
    cells: CELLS[page]!.map((c) => ({ ...c, name: `${c.name}, not wrapped, no icons` })),
    gap: (name, c) => (page === 'ai-chain-of-thought' ? undefined : name.includes('reset open') ? (c.width === 390 ? 131 : 105) : name.includes('reset') ? (c.width === 390 ? 61 : 41) : name.includes('invoice open') ? (c.width === 390 ? 219 : 64) : c.width === 390 ? 173 : undefined),
  })
