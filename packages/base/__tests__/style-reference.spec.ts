import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build, themeOf } from '../gate/build-style-reference.ts'

const REF = new URL('../gate/reference/', import.meta.url)
const read = (f: string) => readFileSync(new URL(f, REF), 'utf8')
const src = process.env.SHADCN_SRC && process.env.TAILWIND_MERGE_DIR ? process.env.SHADCN_SRC : undefined // the generator needs both: the checkout and the tailwind-merge tree

for (const style of ['nova', 'rhea'] as const) {
  test(`${style}: theme.css is the new-york theme plus the radius scale`, () => {
    assert.equal(read(`shadcn-${style}/theme.css`), themeOf(read('shadcn/theme.css'), style))
  })
  for (const component of ['button', 'card']) {
    test(`${style} ${component}: the committed page is what the generator writes from the pinned source`, { skip: src ? false : 'SHADCN_SRC or TAILWIND_MERGE_DIR is not set' }, async () => {
      const { html, missing } = await build(style, component, { src: src! })
      assert.deepEqual(missing, [])
      assert.equal(read(`shadcn-${style}/${component}.html`), html)
    })
    test(`${style} ${component}: no cn-* name is left in the committed page`, () => {
      assert.doesNotMatch(read(`shadcn-${style}/${component}.html`).replace(/<!--[\s\S]*?-->/, ''), /\bcn-[\w-]+/)
    })
  }
}
