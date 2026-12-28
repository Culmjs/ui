// The src-check of gate/pages-sidebar.ts: every class its pages carry is written in the pinned shadcn source of that page's base.
// Token by token, not string by string (cn() merges strings): a class passes if the page's own block, the base's ui parts or the style's css writes it. It catches a New York class on a Base page and a misspelt one; it does not catch a class the source writes for another part.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SIDEBAR_PAGES } from '../gate/pages-sidebar.ts'

const src = process.env.SHADCN_SRC
const REF = new URL('../gate/reference/', import.meta.url)
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))
/** Every word of every string in a .tsx file, or of a .css file. */
const words = (file: string) => {
  const text = readFileSync(file, 'utf8')
  const strings = file.endsWith('.css') ? [text.replaceAll(';', ' ')] : [...text.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3])
  return strings.flatMap((s) => s.split(/\s+/))
}

for (const style of ['new-york', 'nova', 'rhea']) {
  test(`${style}: every class of the sidebar reference pages is in the pinned source`, { skip: src ? false : 'SHADCN_SRC is not set' }, () => {
    const reg = join(src!, 'apps/v4/registry')
    const base = style === 'new-york' ? join(reg, 'new-york-v4') : join(reg, 'bases/base')
    const shared = [...files(join(base, 'ui')), ...(style === 'new-york' ? [] : [join(reg, `styles/style-${style}.css`)])].flatMap(words)
    const unlisted: Record<string, string[]> = {}
    for (const name of Object.keys(SIDEBAR_PAGES)) {
      const block = name.match(/^sidebar-\d\d/)?.[0]
      // `sidebar` and its variants are the component's demo, which only New York writes: Base's demo pages take its classes
      const own = block ? files(join(base, 'blocks', block)) : [join(reg, 'new-york-v4/internal/sidebar-demo.tsx')]
      const known = new Set([...shared, ...own.flatMap(words)])
      const html = readFileSync(new URL(`${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/${name}.html`, REF), 'utf8')
      for (const [, cls] of html.matchAll(/\sclass="([^"]*)"/g))
        for (const t of cls.replaceAll('&amp;', '&').replaceAll('&gt;', '>').split(/\s+/)) if (t && !known.has(t)) (unlisted[t] ??= []).includes(name) || unlisted[t].push(name)
    }
    assert.deepEqual(unlisted, {})
  })
}
