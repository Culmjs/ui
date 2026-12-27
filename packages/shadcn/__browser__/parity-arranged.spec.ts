// The AI cells of the docs page that are an arrangement of blocks (scripts/parity-have.mts), each against the captured live preview (packages/base/gate/reference/shadcn-rhea/ai-demo-<name>.html), Rhea, light and dark at 1280, 834 and 390 px.
// The kit's side is the page parity-site.mts builds, with its scheme class on `auto` so that the dark cells are the frame in Dark. Nothing else sees a part gone, moved or added in one of these cells.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildReference, gate, MAX_OVER } from '@culmjs/ui-base'
import { HAVE } from '../../../scripts/parity-have.mts'

const ROOT = join(import.meta.dirname, '../../..')
const REF = new URL('../../base/gate/reference/', import.meta.url)
const NO_MOTION = '*{transition:none!important}'
// shadcn wraps its code and a core `pre` does not (gap code-block-wrap): with the wrap left on, these two cells are some 190,000 px over and a pin that size hides anything
const NOWRAP = 'pre,pre code,[data-slot=code-block-content],[data-slot=code-block-code]{white-space:pre!important}'

// Pinned where a named gap stays, as one quiet run measured them (CULM_PINS=1 prints): [light 1280, 834, 390, dark 1280, 834, 390]. No entry: MAX_OVER.
const PINS: Record<string, number[]> = {
  queue: [6, 6, 6, 11, 11, 11], // the check marks (gap ai-icon-set)
  plan: [283, 283, 283, 282, 282, 282], // `tabular-nums` on the description (gap tabular-nums)
  terminal: [0, 0, 16, 0, 0, 16], // with the reference's code not wrapped (gap code-block-wrap); the 16 px at 390 is not isolated
  'stack-trace': [401, 401, 231, 398, 398, 228], // the title cut at a word (gap ai-ellipsis)
  'test-results': [351, 351, 441, 351, 351, 444], // with the reference's code not wrapped; split text and filled icons (gaps ai-split-text, ai-icon-set)
  subagent: [260, 260, 542, 264, 264, 549], // split text (gap ai-split-text); at 390 also the title's ellipsis (gap ai-ellipsis)
}
// the capture's name, and the docs frames it is drawn in: the demo's own cell and the element page's
const CASES: [string, string[]][] = [
  ['tool-states', ['tool-states']],
  ...['checkpoint', 'plan', 'task', 'queue', 'chain-of-thought', 'terminal', 'stack-trace', 'test-results', 'subagent'].map((n): [string, string[]] => [n, [`${n}-demo`, n]]),
]

let dir = ''
let theme = ''
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-arranged-'))
  execFileSync('node', ['--import', 'tsx', join(ROOT, 'scripts/parity-site.mts'), join(dir, 'site')], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } })
  theme = ['shadcn-rhea/theme.css', 'shadcn/attachment-utilities.css'].map((f) => readFileSync(new URL(f, REF), 'utf8')).join('\n')
}, { timeout: 600_000 })
after(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

test('every arranged AI cell has a capture here', () => {
  const arranged = Object.entries(HAVE).filter(([, g]) => g.group === 'column' && g.parts.length > 1 && JSON.stringify(g).includes('"shadcn.ai.')).map(([n]) => n)
  assert.deepEqual(CASES.flatMap(([, frames]) => frames).sort(), arranged.sort())
})

for (const [name, frames] of CASES)
  for (const frame of frames)
    test(`${frame}: the docs frame is the captured preview, light and dark`, { timeout: 300_000 }, async () => {
      // the preview's own padding box is dropped, and the demo's py-6 and min-h-72: the page's room, not the cell's
      const inner = readFileSync(new URL(`shadcn-rhea/ai-demo-${name}.html`, REF), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '').trim()
        .replace(/^<div[^>]*class="preview[^"]*"[^>]*>/, '').replace(/<\/div>$/, '').replace('min-h-72 ', '').replace(' py-6', '').replace('mt-auto ', '').replace('mx-auto ', '')
      const css = NO_MOTION + (name === 'terminal' || name === 'test-results' ? NOWRAP : '')
      const reference = (await buildReference(`<main><div class="flex flex-col gap-4 p-4">${inner}</div></main>`, theme)).replace('</head>', `<style>${css}</style></head>`)
      const built = readFileSync(join(dir, 'site/dist/view/rhea', frame, 'index.html'), 'utf8')
      assert.ok(built.includes('class="s-site s-scheme-light'), 'the frame opens light')
      const culm = built.replace('class="s-site s-scheme-light', 'class="s-site s-scheme-auto').replace('</head>', `<style>${NO_MOTION}</style></head>`)
      // tool-states' animations held 1 s in: the running title's shimmer is at the same place on both pages (a scroll-driven edge fade, in other cells, takes no time)
      const cells = await gate({ reference, culm, selector: 'main > div > :nth-child(1)', states: ['rest'], height: 2400, pause: name === 'tool-states' ? 1000 : undefined })
      const got = (['light', 'dark'] as const).flatMap((s) => [1280, 834, 390].map((w) => cells.find((c) => c.width === w && c.scheme === s)!.over))
      if (process.env.CULM_PINS) console.log(`PIN ${frame} [${got.join(', ')}]`)
      else for (const [i, n] of got.entries()) assert.ok(n <= Math.max(MAX_OVER, PINS[name]?.[i] ?? 0), `${frame}, ${i < 3 ? 'light' : 'dark'} ${[1280, 834, 390][i % 3]}: ${n} px over (${Math.max(MAX_OVER, PINS[name]?.[i] ?? 0)} allowed)`)
    })
