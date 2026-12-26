import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'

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

// field-orientations.html: 1 Field vertical, 2 Field horizontal, 3 Field responsive in a FieldGroup, 4 the same in a group of 400 px. The responsive look carries its own FieldGroup (the queryWidth block its atWidth layers follow).
const narrow = (): Node => {
  const g = layout('responsive')
  g.style = { base: { ...g.style!.base, maxWidth: { n: 400, unit: 'px' } } } as Node['style']
  return g
}
const ORIENTATIONS: [string, () => Node][] = [
  ['Field vertical', () => layout('vertical')],
  ['Field horizontal', () => layout('horizontal')],
  ['Field responsive in a FieldGroup', () => layout('responsive')],
  ['Field responsive in a FieldGroup 400 px wide', narrow],
]
let orientationsPage: string
before(() => {
  orientationsPage = culmPage(ORIENTATIONS.map(([, make]) => make()), 32)
})

ORIENTATIONS.forEach(([name], i) =>
  test(`${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: orientations, culm: orientationsPage, selector: `main > div > :nth-child(${i + 1})`, states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  }),
)

// A clip below the gate's 900 px viewport shoots blank (two blank clips read 0): the gate itself now throws on one (packages/base `gate.spec.ts`), so a page that grows past the fold fails here.

test('the responsive Field is a row at 1280 and 834 and a column at 390 on both pages; and at 520 px, where the group (472 px) is over 448, a row on both', { timeout: 180_000 }, async () => {
  // the responsive Field's flex direction, read from the browser
  const direction = async (html: string, w: number) => {
    const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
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
  assert.equal(await direction(orientationsPage, 520), 'row')
})
