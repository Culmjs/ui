import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage, type Cell } from '@culmjs/ui-base'
import { desc, fails, line, pinned } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const refOf = (name: string) => buildReference(readFileSync(new URL(`${name}.html`, REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
let parts: string
let orientations: string
before(async () => {
  ;[parts, orientations] = await Promise.all([refOf('field-parts'), refOf('field-orientations')])
})

const ins = (block: string, lk: string): Node => {
  const r = insertBlock(registry, block, lk, 'root')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const layout = (lk: string) => ins('shadcn.field-layout', lk)
const text = (lk: string, words?: string) => {
  const n = ins('shadcn.field-text', lk)
  return words ? { ...n, props: { ...n.props, runs: [{ text: words }] } } : n
}
const sep = (lk: string) => ins('shadcn.field-separator', lk)
const group = (...kids: Node[]): Node => ({ ...layout('group'), children: kids })
// the fieldset of field-parts.html child 2: the label variant (text-sm, a 20 px line) with no description
const labelSet = (): Node => {
  const n = layout('set')
  return { ...n, children: [{ ...n.children![0], style: { base: { ...n.children![0].style!.base, size: 14, lineHeight: 20 / 14 } } }, n.children![2]] }
}

// Every node of the page has its own id (core wants them unique); a page of one look is a column with padding 24 and gap 24 (field-parts.html's gap-6) or 32 (field-orientations.html's gap-8).
function culmPage(children: Node[], gap: number): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap } }
  let n = 0
  const uniq = (x: Node): Node => ({ ...x, id: `n${n++}`, children: x.children?.map(uniq) })
  root.children = children.map(uniq)
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// field-parts.html: 1 a FieldSet with a legend and description, 2 a FieldSet with the label legend, 3 a FieldGroup of three titles, 4 a FieldContent, 5 a group with a separator, 6 with content, 7 a FieldError, 8 a FieldError list
const PARTS: [string, () => Node][] = [
  ['FieldSet, legend variant, with a description and a group', () => layout('set')],
  ['FieldSet, label variant', labelSet],
  ['FieldGroup of three titles (gap-7)', () => group(text('title', 'First'), text('title', 'Second'), text('title', 'Third'))],
  ['FieldContent: a title and a description (gap-1.5)', () => layout('content')],
  ['FieldSeparator', () => group(text('title', 'First'), sep('line'), text('title', 'Second'))],
  ['FieldSeparator with content', () => group(text('title', 'First'), sep('with-content'), text('title', 'Second'))],
  ['FieldError', () => text('error')],
  ['FieldError with an errors list', () => layout('errors')],
]
let partsPage: string
before(() => {
  partsPage = culmPage(PARTS.map(([, make]) => make()), 24)
})

PARTS.forEach(([name, ], i) =>
  test(`${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: parts, culm: partsPage, selector: `main > div > :nth-child(${i + 1})`, states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  }),
)

// field-orientations.html: 1 Field vertical, 2 Field horizontal, 3 Field responsive in a FieldGroup, 4 the same in a group of 400 px
const narrow = (): Node => {
  const g = group(layout('responsive'))
  g.style = { base: { ...g.style!.base, maxWidth: { n: 400, unit: 'px' } } } as Node['style']
  return g
}
const ORIENTATIONS: [string, () => Node][] = [
  ['Field vertical', () => layout('vertical')],
  ['Field horizontal', () => layout('horizontal')],
  ['Field responsive in a FieldGroup', () => group(layout('responsive'))],
  ['Field responsive in a FieldGroup 400 px wide', narrow],
]
let orientationsPage: string
before(() => {
  orientationsPage = culmPage(ORIENTATIONS.map(([, make]) => make()), 32)
})

ORIENTATIONS.slice(0, 3).forEach(([name], i) =>
  test(`${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: orientations, culm: orientationsPage, selector: `main > div > :nth-child(${i + 1})`, states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  }),
)

// shadcn's responsive Field turns on its FieldGroup's width (`@md/field-group`, 448 px), core's only conditional layer is the viewport (`phone`, 600 px): a group under 448 px wide on a wide page is a column in shadcn and a row here.
test('Field responsive in a FieldGroup 400 px wide is a column in shadcn at every width and a row here above a phone (gap container-query)', { timeout: 180_000 }, async (t) => {
  const cells = await gate({ reference: orientations, culm: orientationsPage, selector: 'main > div > :nth-child(4)', states: ['rest'] })
  assert.equal(cells.length, 6)
  t.diagnostic(line(cells))
  pinned(cells, (c: Cell) => c.width !== 390)
  assert.ok(cells.filter((c) => c.width === 390).every((c) => c.over <= 10), cells.filter((c) => c.width === 390).map(desc).join())
})

// The gate shoots a 900 px viewport and a clip below it reads as blank: a light cell then reads 0 whatever is drawn (seen while splitting the pages: the responsive child at 390 light read 0 on a page of twelve children and 10,252 once it fit). So every gated element, with the gate's 6 px of padding, must end inside 900 px on both pages at every width.
const FOLD = 900
test('every gated element ends inside the gate\'s 900 px viewport, with its 6 px of padding, at 1280, 834 and 390 px', { timeout: 60_000 }, async () => {
  for (const [name, html] of [['field-parts.html', parts], ['Culm field parts', partsPage], ['field-orientations.html', orientations], ['Culm field orientations', orientationsPage]] as const)
    for (const w of [1280, 834, 390] as const) {
      const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, FOLD)
      try {
        const bottoms = await page.eval<number[]>(`[...document.querySelectorAll('main > div > *')].map((e) => e.getBoundingClientRect().bottom)`)
        assert.ok(bottoms.length >= 4, `${name} ${w}: ${bottoms.length} children`)
        assert.ok(Math.max(...bottoms) + 6 <= FOLD, `${name} at ${w} px ends at ${Math.max(...bottoms) + 6}`)
      } finally {
        await page.close()
      }
    }
})

test('the responsive Field is a row at 1280 and 834 and a column at 390 on both pages; at 520 px shadcn\'s group (472 px, over 448) is a row and the Culm phone layer a column', { timeout: 60_000 }, async () => {
  // the responsive Field's flex direction, read from the browser
  const direction = async (html: string, w: number) => {
    const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, FOLD)
    try {
      return await page.eval<string>(`getComputedStyle(document.querySelector('main > div > :nth-child(3)').firstElementChild).flexDirection`)
    } finally {
      await page.close()
    }
  }
  for (const [w, want] of [[1280, 'row'], [834, 'row'], [390, 'column']] as const) {
    assert.equal(await direction(orientations, w), want, `shadcn ${w}`)
    assert.equal(await direction(orientationsPage, w), want, `Culm ${w}`)
  }
  assert.equal(await direction(orientations, 520), 'row')
  assert.equal(await direction(orientationsPage, 520), 'column')
})

test.todo('gap container-query: shadcn\'s responsive Field turns from a column to a row when its FieldGroup is 448 px wide (an @container query); core has no container query, only the viewport (`phone`, 600 px), so the Field is a row from 601 px and a column below, which matches at a full-width group at 1280, 834 and 390 px but not in a group narrower than 448 px on a wide page, nor between 496 and 600 px of viewport (see SOURCE.md)')
