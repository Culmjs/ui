// shadcn.date-picker as data: every look in a form, what its button says without script, and a setting inside a placed block.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { pickerText } from '../src/islands/lib/dates.ts'
import { datePickerKit } from '../src/blocks/date-picker.ts'

const c = { calendar: 'gregory', locale: 'en-US', weekStart: 0 }
const ENDS = 'st,nd,rd,' + 'th,'.repeat(17) + 'st,nd,rd,' + 'th,'.repeat(7) + 'st'

test('the words of a chosen day: long, short, numeric, and a range', () => {
  assert.equal(pickerText('2026-01-01', c, '', ENDS), 'January 1st, 2026')
  assert.equal(pickerText('2026-01-12', c, undefined, ENDS), 'January 12th, 2026')
  assert.equal(pickerText('2026-01-20/2026-02-09', c, 'short', ''), 'Jan 20, 2026 - Feb 09, 2026')
  assert.equal(pickerText('2026-12-15', c, 'numeric', ''), '12/15/2026')
  assert.equal(pickerText('', c, '', ENDS), '')
  assert.equal(pickerText('2026-12-15', { ...c, locale: 'ar' }, '', ''), 'ديسمبر 15, 2026')
})

for (const style of STYLES) {
  test(`${style}: every look stands in a section's box, and in a form posts its date; a setting keeps the button on its panel`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    for (const look of datePickerKit(style).looks) {
      const inserted = insertBlock(registry, 'shadcn.date-picker', look.id, 'dp')
      assert.ok(inserted.ok)
      let root: Node = inserted.root
      for (const [key, value] of [['posts', 'yes'], ['name', 'startDate'], ['selected', '2026-01-12']] as const) {
        const next = applySetting(registry, root, key, value)
        assert.ok(next.ok, `${look.id} ${key}`)
        root = next.root
      }
      const site = emptySite('Ada', makePlugin(style).looks![0])
      const form: Node = { id: 'fm', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f' }, children: [root] }
      const section = (child: Node): Node => ({ id: 'sec', kind: 'column', name: 'Section', slot: {}, children: [child] })
      const boxed = (child: Node): Node => ({ id: 'bx', kind: 'box', name: 'Box', slot: {}, children: [child] })
      site.pages[0].root.children = [section(boxed(inserted.root))]
      const plain = compilePage(site, 'home', { registry })
      assert.ok(plain.ok, plain.ok ? '' : `${look.id} ${JSON.stringify(plain.problems)}`)
      // two months in a form in a box pass core's 12 levels (gap date-picker-range-form)
      site.pages[0].root.children = [section(look.id === 'range' ? form : boxed(form))]
      const page = compilePage(site, 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : `${look.id} ${JSON.stringify(page.problems)}`)
      assert.match(page.html, /name="startDate"[^>]*value="2026-01-12"|value="2026-01-12"[^>]*name="startDate"/, look.id)
      const target = /popovertarget="([^"]+)"/.exec(page.html)?.[1]
      assert.ok(target && page.html.includes(`id="${target}"`), `${look.id}: the button opens nothing (${target})`)
    }
  })
}

test('before a day is chosen the demo stays grey under the pointer; only the demo and rtl of Nova and Rhea are filled while open', () => {
  for (const style of STYLES) {
    const looks = datePickerKit(style).looks
    const trigger = (id: string) => {
      const find = (n: Node): Node | undefined => (n.id === 'pick' ? n : n.children?.map(find).find(Boolean))
      return find(looks.find((l) => l.id === id)!.tree)!.style as Record<string, { bg?: { style: string }; color?: { style: string } }>
    }
    for (const id of ['default', 'basic', 'dob', 'rtl']) {
      const s = trigger(id)
      const grey = id === 'default' || id === 'rtl'
      assert.equal(s.base!.color?.style === 'shadcn-muted-foreground', grey, `${style} ${id}`)
      assert.equal(s.hover!.color?.style === 'shadcn-muted-foreground', grey && !(style === 'new-york' && id === 'default'), `${style} ${id} hover`)
      assert.equal(!!s.expanded, grey && style !== 'new-york', `${style} ${id} open`)
    }
  }
})
