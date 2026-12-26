import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, compare, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// input-group.html: children 1 addon at the start and input, 2 input and button at the end, 3 the first disabled, 4 the first invalid.
const box = (n: number) => `main > div > div:nth-of-type(${n}), main form > div:nth-of-type(${n})`
const button = `main > div > div:nth-of-type(2) button, main form > div:nth-of-type(2) button`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('input-group.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function group(id: string, groupLook: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.input-group', groupLook, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

// The four groups of input-group.html in a form. `centreMaxWidth` is on, as on every `culm init` site: only then do the height and padding of a field reach its control. The compositions with no text carry a blank placeholder, so the control draws only its box.
const BLANK: [string, string][] = [['placeholder', ' ']]
function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [
    group('g1', 'start', BLANK),
    group('g2', 'end', BLANK),
    group('g3', 'start', [...BLANK, ['disabled', true]]),
    group('g4', 'start', [...BLANK, ['invalid', true]]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The same test setup as exact-input.spec.ts: the browser outline and the caret removed from both pages (outline-none).
const TEST_CSS = '*:focus-visible{outline:none!important}input{caret-color:transparent!important}'
const pages = () => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells, and every gap cell is over: a gap that closed fails here, so its todo cannot go stale. */
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap')
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}
const run = async (selector: string, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector, states })
}
const NONE = () => false
test('shadcn.input-group start matches shadcn in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(1), ['rest', 'hover'])
  assert.equal(cells.length, 12)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, NONE)
})
test('shadcn.input-group end matches shadcn in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(2), ['rest', 'hover'])
  assert.equal(cells.length, 12)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, NONE)
})
// the addon and the input at 50% (group-data-[disabled=true]/input-group:opacity-50, disabled:opacity-50): the group keeps its border and fill
test('shadcn.input-group disabled matches shadcn at rest', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(3), ['rest'])
  assert.equal(cells.length, 6)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
  pinned(cells, NONE)
})
test('shadcn.input-group invalid matches shadcn at rest (the destructive border)', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(4), ['rest'])
  assert.equal(cells.length, 6)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
  pinned(cells, NONE)
})
// InputGroupButton (ghost, xs): 24 px, text-sm, rounded 5 px, muted-foreground; its hover is the ghost's accent fill
// the dark hover fill: dark:hover:bg-accent/50 sits on a state and core writes the dark layer after the hover layer (SOURCE.md, Gaps: dark-after-state)
test('shadcn.input-group button matches shadcn\'s InputGroupButton in every cell but the dark hover fill', { timeout: 180_000 }, async (t) => {
  const cells = await run(button, ['rest', 'hover', 'focus-visible'])
  assert.equal(cells.length, 18)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, (c) => c.scheme === 'dark' && c.state === 'hover')
})

// The group's ring when its input has focus (gap group-focus): the gate focuses the element it clips, and a group cannot be focused, so this test focuses the input and clips the group. The cells that compare the two are over the gate: shadcn rings the group, Culm does not.
const GROUP = 'main > div > div:nth-of-type(1), main form > div:nth-of-type(1)'
const INPUT = 'main > div > div:nth-of-type(1) input, main form > div:nth-of-type(1) input'
async function focusedGroup(): Promise<Cell[]> {
  const p = pages()
  const dir = mkdtempSync(join(tmpdir(), 'culm-group-focus-'))
  writeFileSync(join(dir, 'reference.html'), p.reference)
  writeFileSync(join(dir, 'culm.html'), p.culm)
  const page = await openPage('about:blank', 1280, 900)
  const cells: Cell[] = []
  try {
    const shots = new Map<string, string>()
    for (const width of [1280, 834, 390]) {
      for (const file of ['reference', 'culm']) {
        await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${file}.html`)).href })
        for (let i = 0; i < 200 && !(await page.eval<boolean>("document.readyState === 'complete'")); i++) await new Promise((r) => setTimeout(r, 25))
        for (const scheme of ['light', 'dark'] as const) {
          await page.setScheme(scheme)
          await page.eval('document.activeElement && document.activeElement.blur()')
          await page.focusVisible(INPUT)
          await new Promise((r) => setTimeout(r, 400))
          const r = await page.eval<{ x: number; y: number; w: number; h: number }>(`(() => { const b = document.querySelector(${JSON.stringify(GROUP)}).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } })()`)
          const x = Math.max(0, Math.floor(r.x) - 6)
          const y = Math.max(0, Math.floor(r.y) - 6)
          shots.set(`${width}|${file}|${scheme}`, await page.shot({ x, y, width: Math.ceil(r.x + r.w) + 6 - x, height: Math.ceil(r.y + r.h) + 6 - y }))
        }
      }
      for (const scheme of ['light', 'dark'] as const)
        cells.push({ width, scheme, state: 'focus-visible', over: (await compare(page, shots.get(`${width}|reference|${scheme}`)!, shots.get(`${width}|culm|${scheme}`)!)).over })
    }
  } finally {
    await page.close()
    rmSync(dir, { recursive: true, force: true })
  }
  return cells
}
test('shadcn.input-group with the input focused: shadcn rings the group, Culm does not, so every cell is over the gate (a gap)', { timeout: 180_000 }, async (t) => {
  const cells = await focusedGroup()
  assert.equal(cells.length, 6)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
  pinned(cells, () => true)
})

test.todo('gap group-focus: shadcn rings the group (border-ring and a 3 px ring-ring/50) when its input has focus-visible (has-[[data-slot=input-group-control]:focus-visible]); a node cannot style a parent by its child\'s focus, so the group does not change (every cell of the focused-input test is over the gate)')
test.todo('gap addon-focus: shadcn\'s InputGroupAddon focuses the group\'s input on a click (cursor-text, an onClick handler); core\'s field kind draws the label above its control in a column and no layout key reaches it, so the addon text cannot be the input\'s own <label>, and a click on the addon text does nothing without a script (the group looks the same; only a click on the input itself focuses it)')
test.todo('gap input-group-submit: the end look\'s button is a <button type="submit"> because core makes every link-less button in a form a submit (shadcn\'s InputGroupButton is type="button"): clicking "Search" posts the form. A state with a click trigger gives type="button" at the cost of a script, and probably of the surface tier; the owner decides')
test.todo('gap dark-after-state: the ghost button\'s dark:hover:bg-accent/50 and the dark:has-[aria-invalid]:ring-destructive/40 sit on a state; core writes the dark layer after the hover layer, so the button\'s dark fill does not change on hover')
test.todo('gap has-child-layout: shadcn\'s input pads by its siblings (has-[>[data-align=inline-start]]:[&>input]:pl-2, pr-2 at the end, and the button\'s negative margin has-[>button]:mr-[-0.45rem]); the look sets each padding itself, so adding or removing an addon does not move the input\'s padding')
test.todo('gap disabled-attribute: core has no disabled prop on a field or a button here; the disabled setting draws the 50% opacity and the input stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the input and button (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))')
