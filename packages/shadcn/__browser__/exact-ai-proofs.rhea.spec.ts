import { CELLS } from './ai-cells.ts'
import { cellSuite } from './exact-n5.ts'

// The pins of exact-ai.rhea.spec.ts, each proved by removing its cause on the reference page and measuring again: with the cause removed the cell is at most 10 px over (no pin).
// A pin whose cause is not removed here is not proved.
const NO_MOTION = '*{transition:none!important}'
// the reference's code not wrapped, as the kit's `pre` is (gap ai-code-wrap): without it a 390 px cell differs in height and pins nothing
const NOWRAP = 'pre,pre code,[data-slot=code-block-content],[data-slot=code-block-code]{white-space:pre!important}'
const css = ['attachment-utilities.css']
// the third cell shimmers: its title is held at its first frame on both pages
// the kit's fade over code lines cut at the box's edge (`mask-image` on the scroller), which the reference not wrapped does not draw: taken off the kit's page in the suites that say so
const FADE = '*{mask-image:none!important;-webkit-mask-image:none!important}'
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

// test-results: a title is split text in React ("Ran ", "5 tests, 1 failed"; the file name, ", ", its count), with comment nodes between. With the nodes merged on the reference (ai-test-results-merged.html) the cells are measured again (390 px is the code's wrap, gap ai-code-wrap: not proved here).
cellSuite('rhea', {
  css,
  page: 'ai-test-results-merged',
  refCss: NO_MOTION + NOWRAP,
  culmCss: NO_MOTION,
  height: 2400,
  cells: [
    { name: 'test results, run, one text node', block: 'shadcn.ai.test-results', look: 'run' },
    { name: 'test results, suites, one text node', block: 'shadcn.ai.test-results', look: 'suites' },
  ],
  gap: (name, c) => (c.width === 390 ? (name.includes('suites') ? 420 : 409) : name.includes('suites') ? 155 : 158),
})
// ... and with the icons hidden on both pages too (the flask, file, check, cross and dashed circle are filled outlines of lucide's strokes, gap ai-icon-set)
// at 390 px: `run` (301) is the kit's fade over cut code lines (0 with it off, the second pass); `suites` (265) is the title's ellipsis, which cuts earlier than shadcn's (gap ai-ellipsis: 11 with both pages' titles clipped without one, measured 2026-12-24; the fade off changes nothing)
for (const [tag, off] of [['', ''], [', no fade', FADE]] as const)
  cellSuite('rhea', {
    css,
    page: 'ai-test-results-merged',
    refCss: NO_MOTION + NOWRAP + 'svg{visibility:hidden!important}',
    culmCss: NO_MOTION + 'svg{visibility:hidden!important}' + off,
    height: 2400,
    cells: [
      { name: `test results, run, one text node, no icons${tag}`, block: 'shadcn.ai.test-results', look: 'run' },
      { name: `test results, suites, one text node, no icons${tag}`, block: 'shadcn.ai.test-results', look: 'suites' },
    ],
    gap: (name, c) => (c.width === 390 ? (name.includes('suites') ? 265 : off ? undefined : 301) : name.includes('suites') ? undefined : 46),
  })
// subagent: the titles are split text in React ("Ran", " the research subagent"), the description "48s" is `tabular-nums`, and the check marks and the spinner are filled outlines of lucide's strokes (gap ai-icon-set). Merged and with the icons hidden on both pages; then also with the digits not tabular on the reference.
const HELD = 'main > div > :nth-child(3) *{animation-play-state:paused!important;animation-delay:-4s!important}'
// At 390 px `run-open` (781) is the fade over the cut code lines and one cut title: with the fade off (the last pass) it is 162, as `run`. That 162 is the one title cut at a word, "Ran sed -n 13,15p scripts/optimize-images.ts" (gap ai-ellipsis): with a short command in it on both pages `run` and `run-open` are 0 px (measured 2026-12-24).
for (const [tag, extra, off] of [['one text node', '', ''], ['one text node, no icons', 'svg{visibility:hidden!important}', ''], ['one text node, no icons, no tabular-nums', 'svg{visibility:hidden!important}[data-slot=trace-description]{font-variant-numeric:normal!important}', ''], ['one text node, no icons, no tabular-nums, no fade', 'svg{visibility:hidden!important}[data-slot=trace-description]{font-variant-numeric:normal!important}', FADE]] as const)
  cellSuite('rhea', {
    css,
    page: 'ai-subagent-merged',
    refCss: NO_MOTION + HELD + NOWRAP + extra,
    culmCss: NO_MOTION + HELD + extra.replace('[data-slot=trace-description]{font-variant-numeric:normal!important}', '') + off,
    height: 2400,
    cells: ['run', 'run-open', 'running', 'details'].map((look) => ({ name: `subagent, ${look}, ${tag}`, block: 'shadcn.ai.subagent', look })),
    // the details: 142 px with the titles merged, 103 without the icons too, 0 without tabular-nums too
    gap: (n, c) => {
      const look = n.split(', ')[1]!
      // at 390 px, per look, as measured: with the icons; without them; without the tabular digits too (the details)
      if (c.width === 390) return tag === 'one text node' ? { run: 169, 'run-open': 789, running: 115, details: 472 }[look] : { run: 162, 'run-open': off ? 162 : 781, running: 107, details: tag.endsWith('no icons') ? 431 : 330 }[look]
      return look === 'details' ? (tag === 'one text node' ? 142 : tag.endsWith('no icons') ? 103 : undefined) : undefined
    },
  })

// chat: the empty frame is 81 px over from its icons (the dashed circle and the reset arrow are stroked with butt caps: gap ai-icon-set): with every icon hidden on both pages it is 0 px over.
// chat thread, cause by cause (12,747 px at 1280 with everything on the page):
// 1. icons hidden on both pages: 12,735 (the icons are 12 px).
// 2. plus the inline code's padding off on the reference: 0 px at 1280 and 834, the code line's colours and split runs included. So the rest is the padding (a run takes none: gap ai-chat-markdown).
// 3. at 390 px 4,816 stay, the wrapped list lines: shadcn's `list-inside` puts them under the disc and the kit's row hangs them. With the reference's list outside (20 px in) 464 to 498 stay: the discs this stand-in moves, the code box's bottom edge (same 82.75 px height on both pages, one pixel row apart) and the fade over the cut word (measured, not proved).
const ICONS = 'svg{visibility:hidden!important}'
// shadcn's thread has `scrollbar-gutter: stable`, which keeps its room even where the test browser hides scrollbars; core has no such declaration (gap ai-chat-scroller), so the reference's is taken off. exact-ai-computed asserts the gap.
const NO_GUTTER = '*{scrollbar-gutter:auto!important}'
const NO_PAD = 'main p code,main li code{padding:0!important}'
const LIST = 'main ul{list-style-position:outside!important;padding-left:20px!important}'
for (const [tag, extra, gap] of [
  ['no icons', '', (w: number) => (w === 390 ? 13528 : 12735)],
  ['no icons, no code padding', NO_PAD, (w: number) => (w === 390 ? 4816 : undefined)],
  ['no icons, no code padding, list outside', NO_PAD + LIST, (w: number) => (w === 390 ? 498 : 84)],
] as const)
  cellSuite('rhea', {
    css: ['attachment-utilities.css'],
    page: 'ai-chat',
    refCss: NO_MOTION + ICONS + NO_GUTTER + extra,
    culmCss: NO_MOTION + ICONS,
    height: 2400,
    cells: [
      { name: `chat, empty, ${tag}`, block: 'shadcn.ai.chat', look: 'empty' },
      { name: `chat, thread, ${tag}`, block: 'shadcn.ai.chat', look: 'thread' },
    ],
    gap: (name, c) => (name.startsWith('chat, thread') ? gap(c.width) : undefined),
  })

// terminal: shadcn wraps its code (`data-wrap`, pre-wrap). With the reference's code not wrapped the three cells are 0 to 13 px at 1280 and 834 (from 197 to 675): the pins are gap ai-code-wrap, lines that fit included, not the output's glyphs.
// At 390 px (`runs` 150, `open` 171, `failed` 466) it is the kit's fade over the cut code lines: with it off (the second pass) they are 0, 14 and 0.
for (const [tag, off] of [['', ''], [', no fade', FADE]] as const)
  cellSuite('rhea', {
    css: ['attachment-utilities.css'],
    page: 'ai-terminal',
    refCss: NO_MOTION + NOWRAP,
    culmCss: NO_MOTION + off,
    height: 2400,
    cells: CELLS['ai-terminal']!.map((c) => ({ ...c, name: `${c.name}, not wrapped${tag}` })),
    gap: (name, c) => (c.width !== 390 ? 13 : !off ? 466 : name.includes('open') ? 14 : undefined),
  })
// stack trace and chain of thought: code not wrapped and every icon hidden on both pages, and the stack trace's titles merged into one text node as the kit's are (ai-stack-trace-merged.html: every `<!-- -->` removed). All frames are then 0 px at 1280: their pins are those three causes.
const ICONLESS = 'svg{visibility:hidden!important}'
for (const page of ['ai-stack-trace', 'ai-chain-of-thought'])
  cellSuite('rhea', {
    css: ['attachment-utilities.css'],
    page: page === 'ai-stack-trace' ? 'ai-stack-trace-merged' : page,
    refCss: NO_MOTION + NOWRAP + ICONLESS,
    culmCss: NO_MOTION + ICONLESS,
    height: 2400,
    cells: CELLS[page]!.map((c) => ({ ...c, name: `${c.name}, not wrapped, no icons` })),
    // at 390 px the cut titles stay (core's clampLines cuts at a word: gap ai-ellipsis)
    gap: (name, c) => (page === 'ai-chain-of-thought' || c.width !== 390 ? undefined : name.includes('reset open') ? 44 : name.includes('reset') ? 21 : 172),
  })
