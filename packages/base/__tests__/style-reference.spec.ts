import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build, motionCellsOf, motionOf, PAGES, themeOf } from '../gate/build-style-reference.ts'

const REF = new URL('../gate/reference/', import.meta.url)
const read = (f: string) => readFileSync(new URL(f, REF), 'utf8')
const src = process.env.SHADCN_SRC && process.env.TAILWIND_MERGE_DIR ? process.env.SHADCN_SRC : undefined // the generator needs both: the checkout and the tailwind-merge tree

for (const style of ['nova', 'rhea'] as const) {
  test(`${style}: theme.css is the new-york theme plus the radius scale`, () => {
    assert.equal(read(`shadcn-${style}/theme.css`), themeOf(read('shadcn/theme.css'), style))
  })
  // every component of PAGES: a recipe added there is covered, and its page must exist in both styles
  for (const component of Object.keys(PAGES)) {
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

// The drawer, menubar, navigation menu and sheet have a New York page the generator writes too (from new-york-v4/ui, with vaul where the site draws it so): shadcn/<component>.html
for (const component of ['drawer', 'drawer-open', 'menubar', 'menubar-open', 'navigation-menu', 'navigation-menu-open', 'sheet', 'sheet-open', 'sheet-left-open', 'sheet-top-open', 'sheet-bottom-open', 'sheet-form-open', 'sheet-no-x-open']) {
  test(`new-york ${component}: the committed page is what the generator writes from the pinned source`, { skip: src ? false : 'SHADCN_SRC or TAILWIND_MERGE_DIR is not set' }, async () => {
    const { html, missing } = await build('new-york', component, { src: src! })
    assert.deepEqual(missing, [])
    assert.equal(read(`shadcn/${component}.html`), html)
  })
  test(`new-york ${component}: no cn-* name is left in the committed page`, () => {
    assert.doesNotMatch(read(`shadcn/${component}.html`).replace(/<!--[\s\S]*?-->/, ''), /\bcn-[\w-]+/)
  })
}

// motion.json beside each directory of pages lists, per cell, its motion classes (`style-motion.spec.ts` in the kit reads it). It is written from the pages, and stays what they say.
for (const dir of ['shadcn', 'shadcn-nova', 'shadcn-rhea']) {
  test(`${dir}/motion.json is what the committed pages say (node --import tsx gate/build-style-reference.ts --motion writes it)`, () => {
    const json = JSON.parse(read(`${dir}/motion.json`)) as Record<string, string[][]>
    const here = fileURLToPath(new URL(`${dir}/`, REF))
    assert.deepEqual(Object.keys(json), Object.keys(PAGES).sort().filter((c) => motionCellsOf(here, c)), 'one entry per component of PAGES that has a page here')
    for (const [component, cells] of Object.entries(json)) assert.deepEqual(cells, motionCellsOf(here, component), `${dir} ${component}`)
  })
}

test('motionOf: one list per cell, variants stripped, and only the classes that move', () => {
  const page = `<!-- c -->
<main>
  <div class="flex">
    <button class="transition-all hover:bg-x">a</button>
    <div class="p-2 data-[state=open]:animate-in fade-in-0 [&_svg]:transition-none">
      <p class="duration-200 ease-out mt-1">b</p>
    </div>
    <i class="p-1">c</i>
  </div>
</main>`
  assert.deepEqual(motionOf(page), [['transition-all'], ['[&_svg]:transition-none', 'data-[state=open]:animate-in', 'duration-200', 'ease-out', 'fade-in-0'], []])
})

// The site applies `.cn-field-title` (`leading-snug text-sm`) as css, where leading-snug wins; a cn() merge would drop it. The generator keeps it (siteOrder), and only for a leading-* written before a text size.
for (const style of ['nova', 'rhea'])
  test(`${style}: the field title keeps leading-snug, and a label's leading-none after text-sm is untouched`, () => {
    assert.match(read(`shadcn-${style}/field-text.html`), /data-slot="field-label" class="[^"]*\btext-sm\b[^"]*\bleading-snug\b/)
    assert.match(read(`shadcn-${style}/label.html`), /class="gap-2 text-sm leading-none font-medium/)
  })
