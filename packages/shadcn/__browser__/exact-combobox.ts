// shadcn.combobox's popup look, closed, against combobox.html of a style. The gate shoots a page string, where no module loads: the control as it is drawn is what the module leaves.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { buildReference, gate } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { fails, figures, line } from './pins.ts'
import { nth, popupSuite, type PopupSuite } from './exact-anchored.ts'

export function comboboxExact(style: StyleName, expected: number[] = [0, 0, 0, 0, 0, 0]) {
  const plugin = makePlugin(style)
  const registry = createRegistry()
  registry.use(plugin)
  const REF = new URL(`../../base/gate/reference/shadcn${style === 'new-york' ? '' : `-${style}`}/`, import.meta.url)
  let reference: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL('combobox.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  })
  const culm = () => {
    const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, align: 'start' } }
    const r = insertBlock(registry, 'shadcn.combobox', 'popup', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  test(`shadcn.combobox ${style}: the closed control matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culm(), selector: 'main button', states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    if (expected.every((n) => !n)) assert.deepEqual(fails(cells), [])
    else figures(cells, expected)
  })
}

// pinned in the popup look alone: core's shape strokes the check mark (and New York's magnifier) a fraction off lucide's round-ended path;
// on a phone the 16 px words of a text node also sit a fraction off an input's placeholder (nova, rhea)
const POPUP = { 'new-york': { light: 31, dark: 29 }, nova: { light: 17, dark: 20 }, rhea: { light: 582, dark: 643 } }
const POPUP_PHONE: Partial<typeof POPUP> = { nova: { light: 362, dark: 365 }, rhea: { light: 927, dark: 987 } }

// the open lists against combobox-open.html: the list's box alone is shot, one block a page, so where the list hangs does not count (no module runs here; `combobox.spec.ts` pins the place)
export function comboboxOpenExact(style: StyleName, opts: Pick<PopupSuite, 'todos'> = {}) {
  for (const [i, look] of ['popup', 'default', 'groups', 'custom-items'].entries())
    popupSuite(style, {
      block: 'shadcn.combobox',
      page: 'combobox-open',
      ref: (h) => h.replace('</head>', `<style>main > div > :not(:nth-child(${i + 1})){display:none!important}</style></head>`),
      // clear of the control, which would show in the shot's padding
      html: (h) => h.replace('</head>', '<style>[popover]{margin-top:40px!important}</style></head>'),
      blocks: [{ look }],
      ...(look === 'popup' ? { gap: ((_name, cell) => ((cell.width === 390 ? POPUP_PHONE[style] : undefined) ?? POPUP[style])[cell.scheme]) as PopupSuite['gap'] } : {}),
      cells: [{ name: `open ${look}`, selector: `main > div > :nth-child(${i + 1})[data-slot$=-content], ${nth(1)} [popover]`, click: [`${nth(1)} [commandfor]`] }],
      ...opts,
    })
}
