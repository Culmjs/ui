import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { gate, type Cell, type State } from '@culmjs/ui-base'
import { fails, nth, noOutline, refPage, type Pin } from './exact-style.ts'
import { PLACEHOLDER, withPhoto } from './photo.ts'

// The exact specs of the blocks of lane s1 in Nova and Rhea (alert, aspect-ratio, avatar, avatar-group, badge, breadcrumb): the kit's page in the style against the style's reference page (STYLES.md, step 8).
// One shape serves them all: the cells of the New York page in order, each one block inserted in a look with settings applied, in the same column (padding 24, gap 16).
export type S1Cell = {
  name: string
  look: string
  set?: [string, string | boolean][]
  /** the element a cell measures on both pages; default: the nth child of the column */
  selector?: string
  /** default: rest */
  states?: State[]
  /** remove the browser's focus outline from both pages (gap outline-none): the ring, the border and the fill are what is compared */
  noOutline?: boolean
  /** the column position of the cell; default: its place in the list */
  at?: number
  /** more measurements inside this cell's block (its links, its parts): the selector is a whole one, `states` as for a cell */
  also?: { name: string; selector: string; states: State[]; noOutline?: boolean }[]
}

export function s1Suite(
  style: StyleName,
  o: {
    block: string
    page: string
    cells: S1Cell[]
    /** the page's column: default padding 24, gap 16 */
    column?: Record<string, unknown>
    /** the node as the page draws it (a wrapper of the aspect-ratio) */
    wrap?: (n: Node, i: number) => Node
    /** the compiled page as the gate shoots it (the photo in place of its placeholder address) */
    post?: (html: string) => string
    /** the measured selector of a cell given the column position, when it is not the cell itself */
    selector?: (n: number) => string
    /** the pinned count of a gap cell */
    gap?: (cell: S1Cell, c: Cell) => Pin
    todos?: string[]
  },
) {
  for (const t of o.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let reference: string
  before(async () => {
    reference = await refPage(style, o.page)
  })
  const post = o.post ?? ((h: string) => h)
  /** The cells of the page in one column, in the page's order. */
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: o.column ?? { padding: 24, gap: 16 } } as never
    root.children = o.cells.map((c, i) => {
      const r = insertBlock(registry, o.block, c.look, `c${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let n: Node = r.root
      for (const [k, v] of c.set ?? []) {
        const s = applySetting(registry, n, k, v)
        assert.ok(s.ok, `${c.name}: ${k}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
        n = s.root
      }
      return o.wrap ? o.wrap(n, i) : n
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return post(compiled.html)
  }
  let page: string
  before(() => {
    page = culmPage()
  })
  for (const [i, c] of o.cells.entries()) {
    const measures = [{ name: c.name, selector: c.selector ?? (o.selector ?? nth)(c.at ?? i + 1), states: c.states ?? ['rest'], noOutline: c.noOutline }, ...(c.also ?? [])]
    for (const m of measures)
      test(`${style} ${o.block} ${m.name} matches shadcn in every cell`, { timeout: 240_000 }, async (t) => {
        const [ref, culm] = m.noOutline ? [noOutline(reference), noOutline(page)] : [reference, page]
        const cells = await gate({ reference: ref, culm, selector: m.selector, states: m.states })
        assert.equal(cells.length, 6 * m.states.length) // 3 widths x 2 schemes x states
        t.diagnostic(cells.map((x) => `${x.width} ${x.scheme} ${x.state}: ${x.over}`).join(', '))
        assert.deepEqual(fails(cells, (x) => o.gap?.({ ...c, name: m.name }, x), `${style} ${o.block} ${m.name}`), [])
      })
  }
  return { culmPage, registry, look, reference: () => reference }
}

// ---------- aspect-ratio: aspect-ratio.html, children 1 and 2 are ratio 16/9 and 1/1, each in a 320 px wrapper ----------
export function aspectRatioSuite(style: StyleName, opts: { gap?: (cell: S1Cell, c: Cell) => Pin; todos?: string[] } = {}) {
  return s1Suite(style, {
    block: 'shadcn.aspect-ratio',
    page: 'aspect-ratio',
    cells: [
      { name: '16/9', look: '16-9', set: [['src', PLACEHOLDER]] },
      { name: '1/1', look: '1-1', set: [['src', PLACEHOLDER]] },
    ],
    wrap: (n, i) => ({ id: `w${i + 1}`, kind: 'column', name: 'Wrapper', slot: {}, style: { base: { width: { n: 320, unit: 'px' } } }, children: [n] }) as Node,
    selector: (n) => `${nth(n)} > :first-child`,
    post: withPhoto,
    ...opts,
  })
}

// ---------- breadcrumb: breadcrumb.html, 1 Home / Components / the page; 2 Home / ellipsis / Components / the page; 3 the first with long labels ----------
export function breadcrumbSuite(style: StyleName, opts: { gap?: (cell: S1Cell, c: Cell) => Pin; todos?: string[] } = {}) {
  const LONG: [string, string][] = [['label2', 'A section with a rather long name'], ['page', 'A page whose name is long enough to wrap onto a second line']]
  // the links to hover and focus: the nth item of the list holds each link (shadcn: ol > li > a; here ul > li > a); focus-visible shows nothing of its own, so with the outline removed on both pages it is the link as it was
  const links = (c: number, ...items: number[]) => items.map((li) => ({ name: `link in item ${li} on hover and focus-visible`, selector: `${nth(c)} li:nth-child(${li}) a`, states: ['hover', 'focus-visible'] as State[], noOutline: true }))
  return s1Suite(style, {
    block: 'shadcn.breadcrumb',
    page: 'breadcrumb',
    column: { padding: 24, gap: 16 },
    cells: [
      { name: 'default trail', look: 'default', also: links(1, 1, 3) },
      { name: 'trail with an ellipsis', look: 'ellipsis', also: links(2, 5) },
      { name: 'trail with long labels', look: 'default', set: LONG, also: links(3, 3) },
    ],
    ...opts,
  })
}

// ---------- avatar: avatar.html, 1-3 image, 4-6 fallback, 7-9 fallback with a badge, 10-12 image with a badge (each default, sm, lg) ----------
const SIZES = ['default', 'sm', 'lg'] as const
export function avatarSuite(style: StyleName, opts: { gap?: (cell: S1Cell, c: Cell) => Pin; todos?: string[] } = {}) {
  const cells: S1Cell[] = [
    ...SIZES.map((size) => ({ name: `image, ${size}`, look: 'image', set: [['size', size], ['src', PLACEHOLDER]] as [string, string][] })),
    ...SIZES.map((size) => ({ name: `fallback initials, ${size}`, look: 'fallback', set: [['size', size]] as [string, string][] })),
    ...SIZES.map((size) => ({ name: `fallback with a badge, ${size}`, look: 'fallback', set: [['size', size], ['badge', 'show']] as [string, string][] })),
    ...SIZES.map((size) => ({ name: `image with a badge, ${size}`, look: 'image', set: [['size', size], ['badge', 'show'], ['src', PLACEHOLDER]] as [string, string][] })),
  ]
  return s1Suite(style, { block: 'shadcn.avatar', page: 'avatar', cells, column: { padding: 24, gap: 16, align: 'start' }, post: withPhoto, ...opts })
}

// ---------- avatar-group: avatar-group.html, 1-3 the group at size default, lg, sm ----------
export function avatarGroupSuite(style: StyleName, opts: { gap?: (cell: S1Cell, c: Cell) => Pin; todos?: string[] } = {}) {
  const cells: S1Cell[] = (['default', 'lg', 'sm'] as const).map((size) => ({ name: `group of three and a count, ${size}`, look: 'default', set: [['size', size]] as [string, string][] }))
  return s1Suite(style, { block: 'shadcn.avatar-group', page: 'avatar-group', cells, column: { padding: 24, gap: 16, align: 'start' }, ...opts })
}

// ---------- alert: alert.html, 1 and 2 have no icon, 3 and 4 an icon; 1 and 3 are the default variant, 2 and 4 destructive ----------
export function alertSuite(style: StyleName, opts: { gap?: (cell: S1Cell, c: Cell) => Pin; todos?: string[] } = {}) {
  const cells: S1Cell[] = [
    { name: 'default without icon', look: 'default', set: [['variant', 'default']] },
    { name: 'destructive without icon', look: 'default', set: [['variant', 'destructive']] },
    { name: 'default with icon', look: 'with-icon', set: [['variant', 'default']] },
    { name: 'destructive with icon', look: 'with-icon', set: [['variant', 'destructive']] },
    // AlertAction (Base's alert-example.tsx): Nova and Rhea only, the New York alert has none
    { name: 'default with icon and action', look: 'with-icon', set: [['variant', 'default'], ['showAction', 'show']] },
  ]
  return s1Suite(style, { block: 'shadcn.alert', page: 'alert', cells, ...opts })
}

// ---------- badge: badge.html (badge-icon.html with the icon), children 1-6 the six variants as a <span>, 7-12 the same as an <a href> ----------
const BADGE_VARIANTS = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const
export function badgeSuite(style: StyleName, opts: { icon?: boolean; todos?: string[] } = {}) {
  const { icon, todos: more = [], ...rest } = opts
  // the <a> itself: in the reference it is the child, in Culm it sits in the block's wrapper
  const anchor = (n: number) => `main > div > a:nth-child(${n}), main > div > :nth-child(${n}) > a`
  const withIcon = (set: [string, string][]): [string, string][] => (icon ? [...set, ['icon', 'check']] : set)
  const cells: S1Cell[] = [
    ...BADGE_VARIANTS.map((v) => ({ name: `${v} as a span`, look: 'default', set: withIcon([['variant', v]]) })),
    ...BADGE_VARIANTS.map((v, i) => ({
      name: `${v} as a link at rest and on hover`,
      look: 'link',
      set: withIcon([['variant', v]]),
      selector: anchor(BADGE_VARIANTS.length + i + 1),
      states: ['rest', 'hover'] as State[],
      // focus-visible with the browser's outline removed on both pages (gap badge-focus-outline): the ring, the border and the fill are what is compared
      also: [{ name: `${v} as a link on focus-visible (outline removed)`, selector: anchor(BADGE_VARIANTS.length + i + 1), states: ['focus-visible'] as State[], noOutline: true }],
    })),
  ]
  // The <a> look takes its icon from the button, which has no way to pull 2 px off the left padding (`has-data-[icon=inline-start]:pl-1.5`): with an icon it is 2 px wider than shadcn's, so every pixel of its clip is off. Pinned at the measured count (the span look is exact: its icon node has a -2 px margin).
  const wide = (c: S1Cell) => (icon && /as a link/.test(c.name) ? 2656 : undefined)
  const todos = icon ? [...more, "gap has-[>svg]: shadcn's badge pulls 2 px off the left padding when it holds a start icon (has-data-[icon=inline-start]:pl-1.5, nova and rhea), a button's padding that does not follow its icon; the <a> look draws its icon through the button, which takes no padding of its own, so it is 2 px wider (2656 px over, every cell). The span look is exact (the icon node has a -2 px margin)"] : more
  return s1Suite(style, { block: 'shadcn.badge', page: icon ? 'badge-icon' : 'badge', cells, column: { padding: 24, gap: 16, align: 'start' }, gap: (cell) => wide(cell), todos, ...rest })
}
