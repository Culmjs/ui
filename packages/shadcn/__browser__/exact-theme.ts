import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'
import { VALUES, type LookName } from '../src/palette.ts'
import { PIN_SLACK, pinsOf, type Gap, type PinTable } from './exact-style.ts'

// The exact spec of a theme (a Look): the kit's button, badge, card and input under the Look against shadcn's own markup under the theme's values
// (packages/base/gate/reference/shadcn-themes/: `cells.html`, the same for every theme, and `<name>.theme.css`, shadcn's themes.ts values for the theme). New York, the style shadcn's pages in that folder are made from.
// The cells: the default and secondary button (rest and hover), the default and secondary badge, the card with its footer button, the input (rest and focus-visible). A theme changes colours only, so these four blocks
// read every colour it sets (primary, secondary, their foregrounds, and for a base colour all 18 variables and the opacity entries). One thin spec file per theme calls `themeSuite`.
const REF = new URL('../../base/gate/reference/shadcn-themes/', import.meta.url)
const registry = createRegistry()
registry.use(ui)

// shadcn's input has `outline-none` and a 3 px ring; the focus layer writes no outline decl (the decl exists: gap outline-none, corrected) (SOURCE.md, Gaps: outline-none), so the browser's own focus outline is removed from both pages. The caret is hidden on both.
const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}'
const withCss = (html: string) => html.replace('</head>', `<style>${TEST_CSS}</style></head>`)

const BUTTONS = ['default', 'secondary']
const BADGES = ['default', 'secondary']
// cells of cells.html: the section of buttons and badges (1), the card (2), the form (3)
const inSection = (n: number) => `main > div > :nth-child(1) > :nth-child(${n})`
const CARD = 'main > div > :nth-child(2)'
// a Culm form carries two hidden fields before the first label (the spam trap, one of them a bare <input>), as exact-input.spec.ts's nth()
const INPUT = 'main > div > form > input:only-child, main > div > form > label:nth-child(3) > input'

const fails = (cells: Cell[], gap: Gap, label: string) =>
  cells.flatMap((c) => {
    const pinned = gap(label, c)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })

function block(id: string, blockId: string, lookId: string, settings: [string, string | boolean][] = []): Node {
  const r = insertBlock(registry, blockId, lookId, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

/** The page of cells.html built from the kit: a column (padding 24, gap 16, stretched) of a section of the buttons and the badges, the card, and a form holding the input. */
export function themePage(lookId: string): string {
  const look = ui.looks!.find((l) => l.id === lookId)
  assert.ok(look, `no Look ${lookId}`)
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true // as every `culm init` site: only then do a field's height and padding reach its <input>
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  const form = block('f1', 'shadcn.form', 'signup')
  form.style = { base: { gap: 16 } }
  form.children = [block('i1', 'shadcn.input', 'default', [['placeholder', ' ']])]
  const section: Node = {
    id: 's1',
    kind: 'column',
    name: 'Box',
    slot: {},
    style: { base: { gap: 16, align: 'start' } },
    children: [
      ...BUTTONS.map((v, i) => block(`b${i + 1}`, 'shadcn.button', 'default', [['variant', v], ['label', 'Button']])),
      ...BADGES.map((v, i) => block(`g${i + 1}`, 'shadcn.badge', 'default', [['variant', v]])),
    ],
  }
  root.children = [section, block('c1', 'shadcn.card', 'with-action'), form]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

/** `gap`: pinned counts of the cells core cannot draw under this theme (a `PinTable` by cell name: `button-default`, `button-secondary`, `badge-default`, `badge-secondary`, `card`, `input`). */
export function themeSuite(name: string, opts: { gap?: PinTable } = {}) {
  const gap = opts.gap ? pinsOf(opts.gap) : () => undefined
  const lookId = `shadcn-${name}`
  let reference: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL('cells.html', REF), 'utf8'), readFileSync(new URL(`${name}.theme.css`, REF), 'utf8'))
  })

  for (const [i, v] of BUTTONS.entries())
    test(`${lookId} button ${v} matches shadcn's theme at rest and on hover`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: themePage(lookId), selector: inSection(i + 1), states: ['rest', 'hover'] })
      assert.equal(cells.length, 12)
      assert.deepEqual(fails(cells, gap, `button-${v}`), [])
    })
  for (const [i, v] of BADGES.entries())
    test(`${lookId} badge ${v} matches shadcn's theme`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: themePage(lookId), selector: inSection(BUTTONS.length + i + 1), states: ['rest'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells, gap, `badge-${v}`), [])
    })
  test(`${lookId} card matches shadcn's theme`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference, culm: themePage(lookId), selector: CARD, states: ['rest'] })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails(cells, gap, 'card'), [])
  })
  test(`${lookId} input matches shadcn's theme at rest and focused`, { timeout: 180_000 }, async () => {
    const states: State[] = ['rest', 'focus-visible']
    const cells = await gate({ reference: withCss(reference), culm: withCss(themePage(lookId)), selector: INPUT, states })
    assert.equal(cells.length, 12)
    assert.deepEqual(fails(cells, gap, 'input'), [])
  })

  // The gate compares two pages, so two blank or equally wrong pages read 0: both pages' default button is the theme's --primary (palette.ts), in light and dark.
  // The colour is read as the pixel the browser paints for the computed value (the reference's is an oklch() string), after the scheme switch and the button's 150 ms transition.
  test(`${lookId}: the default button of both pages is the theme's primary`, { timeout: 120_000 }, async () => {
    for (const html of [reference, themePage(lookId)]) {
      const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, 1280, 900)
      try {
        for (const [i, scheme] of (['light', 'dark'] as const).entries()) {
          await page.setScheme(scheme)
          await new Promise((r) => setTimeout(r, 600))
          const painted = await page.eval<string>(`(() => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = getComputedStyle(document.querySelector(${JSON.stringify(inSection(1))})).backgroundColor; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('') })()`)
          assert.equal(painted, VALUES[name as LookName].primary[i], `${name} ${scheme}`)
        }
      } finally {
        await page.close()
      }
    }
  })
}
