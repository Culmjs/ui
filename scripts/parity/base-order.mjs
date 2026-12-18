// The order of the ComponentPreview examples on each Base page of shadcn's docs, as names only: packages/shadcn/parity/base-order.json.
// The map's example order is checked against this file (packages/shadcn/__tests__/parity.spec.ts), and this file against the mdx files when SHADCN_DOCS is set.
// It reads the mdx on its own (not through lib.mjs), so a mistake in the map's order code cannot make the check agree with it.
// Run: SHADCN_DOCS=<apps/v4/content/docs> node scripts/parity/base-order.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/** Preview names in the order of the page, fenced code blanked out; a name that comes twice is listed once (its first place). */
export const previewNames = (mdx) => {
  const clean = mdx.replace(/```[\s\S]*?```/g, '')
  return [...new Set([...clean.matchAll(/<ComponentPreview\b[^>]*?\bname="([^"]+)"/g)].map((m) => m[1]))]
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
const DOCS = process.env.SHADCN_DOCS
if (!DOCS) { console.error('set SHADCN_DOCS to apps/v4/content/docs of the checkout'); process.exit(1) }
const OUT = join(import.meta.dirname, '../../packages/shadcn/parity/base-order.json')

const out = { _source: 'ComponentPreview names of each Base page (content/docs/<section>/base/<page>.mdx) at c666d3cf934de461faf5ebfb24717cf06ab3bbd5, in page order, repeats once' }
for (const section of ['components', 'ai-elements']) {
  out[section] = {}
  const pages = JSON.parse(readFileSync(join(DOCS, section, 'base/meta.json'), 'utf8')).pages
  for (const slug of pages) {
    const file = join(DOCS, section, 'base', `${slug}.mdx`)
    if (existsSync(file)) out[section][slug] = previewNames(readFileSync(file, 'utf8'))
  }
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')
console.log(`${OUT}: ${Object.keys(out.components).length} component pages, ${Object.keys(out['ai-elements']).length} AI element pages`)
}
