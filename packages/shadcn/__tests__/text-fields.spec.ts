import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { c } from '../src/palette.ts'
import type { StyleName } from '../src/styles/index.ts'

// The text of every field the kit draws is shadcn's: `text-base md:text-sm` (the base layer is 14 px, the md layer 16), `placeholder:text-muted-foreground`, and a label of 14 px, weight 500 (text-parity.ts reads the same on the rendered pages). The weight and the line of the control are the label's (gap field-control-weight).
const STYLES: StyleName[] = ['new-york', 'nova', 'rhea']
const walk = (n: Node, f: (n: Node) => void) => {
  f(n)
  for (const k of n.children ?? []) walk(k, f)
}
const insert = (style: StyleName, block: string, look: string, set: Record<string, string | boolean> = {}) => {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const r = insertBlock(registry, block, look, 'x1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(set)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return { registry, root }
}
const fields = (root: Node, only?: (n: Node) => boolean) => {
  const out: Node[] = []
  walk(root, (n) => {
    if (n.kind === 'field' && !['checkbox', 'radio', 'switch', 'range', 'select'].includes(String(n.props?.input)) && (!only || only(n))) out.push(n)
  })
  return out
}

const TEXT_BLOCKS: [block: string, look: string, set?: Record<string, string | boolean>][] = [
  ['shadcn.input', 'default'],
  ['shadcn.textarea', 'default'],
  ['shadcn.field', 'text'],
  ['shadcn.field', 'message'],
  ['shadcn.dialog', 'default', { fields: 'show' }],
  ['shadcn.sheet', 'right', { fields: 'show' }],
  ['shadcn.form', 'signup'],
  ['shadcn.form', 'contact'],
]
for (const style of STYLES)
  for (const [block, look, set] of TEXT_BLOCKS)
    test(`${style} ${block} ${look}: its text fields are 14 px (16 in the md layer) with the muted placeholder, and carry the label's type`, () => {
      const { root } = insert(style, block, look, set)
      const fs = fields(root)
      assert.ok(fs.length >= 1, 'the block draws a text field')
      for (const f of fs) {
        assert.deepEqual(f.style!.base!.input, { size: 14 }, f.id)
        assert.deepEqual(f.style!.base!.placeholder, c('muted-foreground'), f.id)
        assert.deepEqual(f.style!.md?.input, { size: 16 }, f.id)
      }
    })

for (const style of STYLES)
  test(`${style} shadcn.input, textarea and native-select: the label is 14 px, weight 500, leading-snug (19.25 px); a select is text-sm at every width and has no ::placeholder`, () => {
    for (const [block, look] of [['shadcn.input', 'default'], ['shadcn.textarea', 'default'], ['shadcn.native-select', 'default']] as const) {
      const { root } = insert(style, block, look)
      const b = root.style!.base!
      assert.deepEqual([b.size, b.weight, b.lineHeight], [14, 500, 1.375], block)
    }
    const s = insert(style, 'shadcn.native-select', 'default').root.style!
    assert.equal(s.md, undefined)
    assert.equal(s.base!.placeholder, undefined)
    assert.deepEqual(s.base!.input, { size: 14 })
  })

for (const style of STYLES)
  test(`${style} shadcn.input: a date has no placeholder colour (core refuses it), any other type has`, () => {
    const { registry, root } = insert(style, 'shadcn.input', 'default')
    const date = applySetting(registry, root, 'type', 'date')
    assert.ok(date.ok, date.ok ? '' : JSON.stringify(date.problems))
    assert.equal(date.root.style!.base!.placeholder, undefined)
    const back = applySetting(registry, date.root, 'type', 'email')
    assert.ok(back.ok)
    assert.deepEqual(back.root.style!.base!.placeholder, c('muted-foreground'))
  })

for (const style of STYLES)
  test(`${style} the dialog's and the sheet's demo fields hold "Pedro Duarte" and "@peduarte"`, () => {
    for (const block of ['shadcn.dialog', 'shadcn.sheet'] as const) {
      const { root } = insert(style, block, block === 'shadcn.sheet' ? 'right' : 'default', { fields: 'show' })
      assert.deepEqual(fields(root).map((f) => f.props?.value), ['Pedro Duarte', '@peduarte'], block)
    }
  })

for (const style of STYLES)
  test(`${style} shadcn.sheet: a sheet taller than the window scrolls, and a top or bottom one stops at the window's height`, () => {
    for (const side of ['right', 'left', 'top', 'bottom'] as const) {
      const { root } = insert(style, 'shadcn.sheet', side)
      let panel: Node | undefined
      walk(root, (n) => { if (n.props?.layer === 'dialog') panel = n })
      assert.equal(panel!.style!.base!.overflow, 'scroll-y', side)
      assert.deepEqual(panel!.style!.base!.maxHeight, side === 'top' || side === 'bottom' ? { n: 100, unit: 'vh' } : 'none', side)
    }
  })

test('the gap between a tick control and its words: checkbox 12 / 8 / 12 px, switch 8 / 8 / 12 px, radio group 12 / 8 / 12 px (new-york, nova, rhea)', () => {
  const want: Record<string, Record<StyleName, number>> = {
    'shadcn.checkbox': { 'new-york': 12, nova: 8, rhea: 12 },
    'shadcn.switch': { 'new-york': 8, nova: 8, rhea: 12 },
    'shadcn.radio-group': { 'new-york': 12, nova: 8, rhea: 12 },
  }
  for (const style of STYLES) for (const [block, gaps] of Object.entries(want)) assert.equal(insert(style, block, 'default').root.style!.base!.gap, gaps[style], `${style} ${block}`)
})
