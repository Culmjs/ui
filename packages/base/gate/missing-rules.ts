// Lists, for every reference page, each class its Tailwind css has no rule for (the CLI drops some, e.g. `[[data-slot=x]~&]:-ml-1`).
//   node --import tsx gate/missing-rules.ts      (prints one line per page: the classes, and the utilities css that would supply them)
// A class with no rule is a marker (group/peer/cn-/dark: read by another rule or by script), a class with no effect (lucide, a captured site's own), or a rule that is missing:
// the last is fixed by a utilities file beside theme.css (shadcn/*-utilities.css), and the test in __tests__/reference-rules.spec.ts keeps the judged ones (NO_EFFECT) from growing.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReference } from './build-reference.ts'

/** REFERENCE_DIR points the script at another checkout's reference folder (read only). */
export const REFERENCE = process.env.REFERENCE_DIR ?? join(dirname(fileURLToPath(import.meta.url)), 'reference')

/** What a class needs no rule for: a marker another rule or a script reads. */
export const MARKER = /^(group|peer|@container)(\/[\w-]+)?$|^cn-[\w-]+$|^dark$/

/** Every class a stylesheet has a rule for: the classes in the preludes of its rules (at any depth, nested css included), unescaped; declarations are never read. */
export function classesOfCss(css: string): Set<string> {
  const out = new Set<string>()
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
  let start = 0
  for (let i = 0, quote = ''; i < text.length; i++) {
    const c = text[i]
    if (c === '\\') { i++; continue }
    if (quote) { if (c === quote) quote = ''; continue }
    if (c === '"' || c === "'") { quote = c; continue }
    if (c === '{' || c === '}' || c === ';') {
      const prelude = text.slice(start, i).trim()
      if (c === '{' && prelude && !prelude.startsWith('@')) for (const m of prelude.matchAll(/\.((?:\\[0-9a-fA-F]{1,6} ?|\\.|[\w\u0080-\uffff-])+)/g)) out.add(unescape(m[1]))
      start = i + 1
    }
  }
  return out
}
const unescape = (s: string) => s.replace(/\\([0-9a-fA-F]{1,6}) ?|\\(.)/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch))

/** The classes of a page's markup (comments out). A captured page writes `[&>svg]:x` as `[&amp;&gt;svg]:x`: the browser, and Tailwind's scanner, read it as `[&>svg]:x`. */
export const classesOfPage = (html: string): Set<string> =>
  new Set([...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/\bclass="([^"]*)"/g)].flatMap((m) => m[1].replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').split(/\s+/).filter(Boolean)))

const pagesOf = (dir: string) => readdirSync(join(REFERENCE, dir)).filter((f) => f.endsWith('.html')).sort()
const utilitiesOf = () => readdirSync(join(REFERENCE, 'shadcn')).filter((f) => f.endsWith('-utilities.css')).sort()

// A class that has no rule and needs none, judged once with its reason (the test fails for any other, and for an entry no class matches any more).
export const JUDGED: [RegExp, string][] = [
  [/^lucide(-[\w-]+)?$/, "lucide's own class names on a captured icon; shadcn's css has no rule for them either"],
  [/(^|:)(animate-(in|out|accordion-(up|down))|(fade|zoom)-(in|out)(-\d+)?|slide-(in-from|out-to)-[\w-]+)$/, "tw-animate-css's classes; the pin has no tw-animate-css and a static page plays nothing (the motion is checked in the kit's specs, gate/build-style-reference.ts TW_ANIMATE)"],
  [/^(data-\[ending-style\]:easing-\[ease\]|xs:w-\(--popup-width\)|data-(ending|starting)-style:data-activation-direction=(left|right):translate-x-\[-?50%\])$/, 'Base UI navigation menu classes Tailwind cannot parse; gate/build-style-reference.ts MARKERS, the same on the live site'],
  [/^origin-top-center$/, 'not a Tailwind class (shadcn writes it in navigation-menu.tsx); no rule on the live site either'],
  [/^(recharts-[\w-]+|xAxis|yAxis|angleAxis|radiusAxis|undefined)$/, "recharts' own class names on a captured chart (the charts lane's pages; the lane that merges them uses this entry)"],
  [/^(cell|toaster)$/, "the sonner reference page's own hooks (gate/build-style-reference.ts), read by sonner's css"],
  [/^preview$/, "the docs site's own name for its preview box, on a whole captured preview (shadcn-rhea/ai-demo-*.html); no rule of its own"],
]

export type Finding = { dir: string; page: string; cls: string; supplied?: string }

/** Every folder of pages with its own theme.css (the three styles, and `charts`). */
export const dirsOf = (): string[] => readdirSync(REFERENCE).filter((d) => d !== 'vendor' && existsSync(join(REFERENCE, d, 'theme.css')))

/** One Tailwind run per page, as a spec builds it (buildReference over the page's own markup and its folder's theme.css): a class one page spells another way must not be covered by a sibling page. A page with a class lacking a rule is built again with every utilities file, which tells the file that supplies it. */
export async function findMissing(dirs: readonly string[] = dirsOf()): Promise<Finding[]> {
  const utilities = utilitiesOf().map((u) => [u, readFileSync(join(REFERENCE, 'shadcn', u), 'utf8')] as const)
  const jobs: (() => Promise<Finding[]>)[] = []
  for (const dir of dirs) {
    const theme = readFileSync(join(REFERENCE, dir, 'theme.css'), 'utf8')
    for (const page of pagesOf(dir)) jobs.push(async () => {
      const html = readFileSync(join(REFERENCE, dir, page), 'utf8')
      const need = [...classesOfPage(html)].filter((c) => !MARKER.test(c))
      const bare = classesOfCss(await buildReference(html, theme))
      const lacking = need.filter((c) => !bare.has(c))
      if (!lacking.length) return []
      const supplier = new Map<string, string>()
      for (const [u, css] of utilities) {
        const withU = classesOfCss(await buildReference(html, theme + '\n' + css))
        for (const c of lacking) if (withU.has(c) && !supplier.has(c)) supplier.set(c, u)
      }
      return lacking.sort().map((cls) => ({ dir, page, cls, supplied: supplier.get(cls) }))
    })
  }
  const out: Finding[][] = []
  let next = 0
  await Promise.all(Array.from({ length: 4 }, async () => { for (let i = next++; i < jobs.length; i = next++) out[i] = await jobs[i]() }))
  return out.flat()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = process.argv.includes('--all') // with the judged ones
  const found = (await findMissing()).filter((f) => all || !JUDGED.some(([re]) => re.test(f.cls)))
  const byClass = new Map<string, Finding[]>()
  for (const f of found) byClass.set(f.cls, [...(byClass.get(f.cls) ?? []), f])
  for (const [cls, fs] of byClass) console.log(`${cls}${fs[0].supplied ? `   [supplied by ${fs[0].supplied}]` : ''}\n    ${fs.map((f) => `${f.dir}/${f.page}`).join(' ')}`)
  console.log(`\n${byClass.size} classes, ${found.length} page uses`)
}
