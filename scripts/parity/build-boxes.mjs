// What shadcn's docs give each preview's box: the previewClassName, align and type of its <ComponentPreview> tag, by example name (scripts/parity-boxes.mts reads them).
// A name on several pages takes its component page's tag: Base first (ruling 4), then radix, aria, then the other docs pages.
// Run: SHADCN_SRC=... SHADCN_APP=... node --import tsx scripts/parity/build-boxes.mjs
import fs from 'node:fs'
import path from 'node:path'
import { KIT_ROOT, frontmatter, gitFiles, gitList, previewsOf } from './lib.mjs'

const rank = (f) => { const m = /content\/docs\/(components|ai-elements)\/(base|radix|aria)\//.exec(f); return m ? ['base', 'radix', 'aria'].indexOf(m[2]) : 3 }
const files = gitList('apps/v4/content/docs').filter((f) => f.endsWith('.mdx')).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1))
const text = gitFiles(files)
const seen = new Set()
const boxes = {}
for (const f of files) {
  for (const p of previewsOf(frontmatter(text.get(f)).body)) {
    if (!p.name || seen.has(p.name)) continue
    seen.add(p.name)
    const { previewClassName, align, type } = p.attrs
    if (previewClassName || align || type) boxes[p.name] = { previewClassName, align, type }
  }
}
const sorted = Object.fromEntries(Object.entries(boxes).sort(([a], [b]) => (a < b ? -1 : 1)))
fs.writeFileSync(path.join(KIT_ROOT, 'scripts/parity/preview-boxes.json'), JSON.stringify(sorted, null, 1) + '\n')
console.log(`${Object.keys(sorted).length} previews with a box of their own, of ${seen.size}`)
