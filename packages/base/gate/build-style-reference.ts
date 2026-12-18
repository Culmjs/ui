// The reference pages of a shadcn style (nova, rhea): static html of class strings, built like the new-york pages.
//
//   SHADCN_SRC=<shadcn checkout> TAILWIND_MERGE_DIR=<dir with node_modules/tailwind-merge> \
//     node --import tsx gate/build-style-reference.ts <nova|rhea> <button|card>...   (writes gate/reference/shadcn-<style>/)
//   ... gate/build-style-reference.ts --diff <button|card>...                         (Base against Radix class strings)
//
// Every class string comes from registry/bases/<flavour>/ui/<component>.tsx. Each `cn-*` name is replaced by the `@apply` list of
// registry/styles/style-<style>.css, and the pieces are merged as shadcn's `cn()` merges them (tailwind-merge: a later class of the same group wins).
// The cells are the new-york page's cells (same order), so one spec shape serves every style.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReference } from './build-reference.ts'

const here = dirname(fileURLToPath(import.meta.url))
const REFERENCE = join(here, 'reference')
export const STYLES = ['nova', 'rhea'] as const
export type RefStyle = (typeof STYLES)[number]
type Flavour = 'base' | 'radix'

/** `cn-*` names that have no rule in a style on purpose: hooks with no classes, and markers the shadcn CLI rewrites. A name with no rule that is not listed here is a typo, and the generator refuses it. */
const HOOKS = new Set(['cn-font-heading', 'cn-rtl-flip', 'cn-menu-target', 'cn-card-action'])
const PIN = 'c666d3cf934de461faf5ebfb24717cf06ab3bbd5'
/** Class tokens that name a group or container and have no css of their own. */
const MARKERS = /^(group|peer|@container)(\/|$)/

async function twMergeOf(): Promise<(s: string) => string> {
  try {
    const name = 'tailwind-merge' // not a devDependency (nothing is installed here): a variable keeps the type checker from asking for it
    return (await import(name)).twMerge
  } catch {
    const dir = process.env.TAILWIND_MERGE_DIR
    if (!dir) throw new Error('tailwind-merge is not installed here and TAILWIND_MERGE_DIR is not set: point it at a directory whose node_modules holds tailwind-merge 3.x (the spike used core/packages-private/render-compare)')
    return createRequire(join(dir, 'x.js'))('tailwind-merge').twMerge
  }
}

// ---------- the style css: `.style-<name> { .cn-x { @apply a b c; } ... }`, nothing else ----------
export function parseStyle(css: string): Map<string, string> {
  const rules = new Map<string, string>()
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const names = m[1].split(',').map((s) => s.trim())
    const body = m[2].split(';').map((s) => s.trim()).filter(Boolean)
    if (names.some((n) => !/^\.cn-[\w-]+$/.test(n))) continue // a compound selector: none is used by button or card
    for (const s of body) if (!s.startsWith('@apply ')) throw new Error(`style css: ${m[1].trim()} holds "${s}", not a plain @apply`)
    for (const n of names) rules.set(n.slice(1), [...(rules.get(n.slice(1)) ? [rules.get(n.slice(1))!] : []), ...body.map((s) => s.slice(7).trim())].join(' '))
  }
  return rules
}

// ---------- the component source: class strings ----------
// shadcn's ui files are regular: no TypeScript parser is needed (the TypeScript installed here has no compiler API), only string literals and brace matching.
const quoted = (s: string) => [...s.matchAll(/"([^"]*)"/g)].map((m) => m[1])
/** The text between the `{` at `open` and its closing `}`. */
function block(s: string, open: number): string {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') depth++
    else if (s[i] === '}' && --depth === 0) return s.slice(open + 1, i)
  }
  throw new Error('unbalanced braces')
}

type Source = {
  /** cva: base string and `variants[group][value]` */
  cva?: { base: string; variants: Record<string, Record<string, string>> }
  /** a part by its data-slot: the class strings of its cn() */
  slots: Map<string, { classes: string; attrs: Record<string, string> }>
}
export function readSource(file: string): Source {
  const text = readFileSync(file, 'utf8')
  const out: Source = { slots: new Map() }
  const cva = text.indexOf('cva(')
  if (cva >= 0) {
    const base = quoted(text.slice(cva, text.indexOf('\n', text.indexOf('"', cva) + 1)))[0]
    const vs = text.indexOf('variants: {', cva)
    const variants: Record<string, Record<string, string>> = {}
    const body = block(text, vs + 'variants: '.length)
    for (const g of body.matchAll(/([\w-]+):\s*\{/g)) {
      const open = body.indexOf('{', g.index!)
      variants[g[1]] = Object.fromEntries([...block(body, open).matchAll(/["']?([\w-]+)["']?:\s*"([^"]*)"/g)].map((m) => [m[1], m[2]]))
    }
    out.cva = { base, variants }
  }
  // data-slot="x" ... className={cn(<strings>, className)}: the first className after a data-slot is that element's
  for (const m of text.matchAll(/data-slot="([\w-]+)"([\s\S]*?)className=\{cn\(([\s\S]*?)\)\}/g)) {
    if (m[3].includes('buttonVariants')) continue // a part that takes another component's classes
    out.slots.set(m[1], { classes: quoted(m[3]).join(' '), attrs: /data-size=\{size\}/.test(m[2]) ? { 'data-size': 'default' } : {} })
  }
  return out
}

// ---------- expansion ----------
type Tools = { rules: Map<string, string>; merge: (s: string) => string; dropped: Set<string> }
/** Replace each `cn-*` name by its @apply list. A name with no rule is dropped when it is a known hook and refused otherwise. */
export function expand(classes: string, t: Tools): string {
  const out: string[] = []
  for (const tok of classes.split(/\s+/).filter(Boolean)) {
    if (!tok.startsWith('cn-')) out.push(tok)
    else if (t.rules.has(tok)) out.push(t.rules.get(tok)!)
    else if (HOOKS.has(tok)) t.dropped.add(tok)
    else throw new Error(`${tok} has no rule in the style and is not a known hook`)
  }
  return t.merge(out.join(' '))
}

/** What the cells of a component's page are made of: a class string per cell, merged. */
export type Classes = {
  /** `buttonVariants({ variant, size })` */
  variant(variant: string, size: string): string
  slot(slot: string): string
  attrs(slot: string): string
}
export function classesOf(src: Source, t: Tools): Classes {
  return {
    variant(variant, size) {
      const c = src.cva
      if (!c?.variants.variant?.[variant] || !c.variants.size?.[size]) throw new Error(`no cva variant ${variant} / size ${size}`)
      return expand([c.base, c.variants.variant[variant], c.variants.size[size]].join(' '), t)
    },
    slot(slot) {
      const s = src.slots.get(slot)
      if (!s) throw new Error(`no part with data-slot ${slot}`)
      return expand(s.classes, t)
    },
    attrs(slot) {
      const s = src.slots.get(slot)
      return Object.entries(s?.attrs ?? {}).map(([k, v]) => ` ${k}="${v}"`).join('')
    },
  }
}

// ---------- the pages (the cells are the new-york page's cells, in its order) ----------
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>'
const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
const SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']

/** `of(name)` reads the class strings of another component of the same flavour (a card's footer holds a button). */
type Page = (of: (component: string) => Classes, head: string) => string
const buttonOf = (of: (c: string) => Classes, variant: string, size: string, label: string) =>
  `<button data-slot="button" class="${of('button').variant(variant, size)}">${label}</button>`

export const PAGES: Record<string, { page: Page }> = {
  button: {
    page: (of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${[...VARIANTS.map((v) => buttonOf(of, v, 'default', 'Button')), ...SIZES.map((s) => buttonOf(of, 'default', s, s.startsWith('icon') ? STAR : 'Button'))].map((b) => `    ${b}`).join('\n')}
  </div>
</main>
`,
  },
  card: {
    page: (of, head) => {
      const c = of('card')
      const part = (slot: string, inner: string) => `<div data-slot="${slot}"${c.attrs(slot)} class="${c.slot(slot)}">${inner}</div>`
      const footer = part('card-footer', buttonOf(of, 'default', 'default', 'Continue'))
      const card = (action: boolean) => `    ${part(
        'card',
        `
      ${part('card-header', `
        ${part('card-title', 'Card title')}
        ${part('card-description', 'Card description')}${action ? `\n        ${part('card-action', buttonOf(of, 'link', 'default', 'Sign up'))}` : ''}
      `)}
      ${part('card-content', '<p>Card content</p>')}
      ${footer}
    `,
      )}`
      return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${card(false)}
${card(true)}
  </div>
</main>
`
    },
  },
}

/** The theme of a style: the new-york theme (neutral colours, radius default) with the radius scale above `xl` and a note on the font. */
export function themeOf(newYorkTheme: string, style: RefStyle): string {
  const xl = '  --radius-xl: calc(var(--radius) * 1.4);\n'
  if (!newYorkTheme.includes(xl)) throw new Error('theme.css has no --radius-xl line to extend')
  const font = style === 'nova' ? 'Geist' : 'Inter'
  return newYorkTheme.replace(
    xl,
    `${xl}  --radius-2xl: calc(var(--radius) * 1.8);\n  --radius-3xl: calc(var(--radius) * 2.2);\n  --radius-4xl: calc(var(--radius) * 2.6);\n`,
  ).replace(
    ' */\n@custom-variant',
    `\n   ${style} adds: --radius-2xl, -3xl, -4xl (SOURCE.md, "Reference pages of nova and rhea": the pin has no globals.css; 18, 22 and 26 px at --radius 0.625rem).
   Font: the preset names ${font}; the gate draws both sides in the system stack below, because a page naming it would draw differently on a machine that has it (core's font list has ${style === 'rhea' ? 'Inter' : 'no Geist'}). */
@custom-variant`,
  )
}

export async function build(style: RefStyle, component: string, opts: { src: string; flavour?: Flavour }): Promise<{ html: string; missing: string[]; dropped: string[] }> {
  const flavour = opts.flavour ?? 'base'
  const registry = join(opts.src, 'apps/v4/registry')
  const entry = PAGES[component]
  if (!entry) throw new Error(`no page recipe for ${component}: add one to PAGES`)
  const rules = parseStyle(readFileSync(join(registry, `styles/style-${style}.css`), 'utf8'))
  const tools: Tools = { rules, merge: await twMergeOf(), dropped: new Set() }
  const source = `bases/${flavour}/ui/${component}.tsx`
  const head = `<!-- shadcn-ui/ui apps/v4/registry/${source} at ${PIN}: each class string with every cn-* name replaced by its @apply list from registry/styles/style-${style}.css, merged as cn() merges (tailwind-merge).
     ${component === 'button' ? 'Children 1-6 are the variants at size default, 7-14 the sizes at variant default.' : 'Children 1 and 2 of the column: the card with a title, description, content and footer button; the same with a CardAction (the link button, as in shadcn\'s login-form block).'}
     Made by gate/build-style-reference.ts; do not edit by hand. -->`
  const html = entry.page((name) => classesOf(readSource(join(registry, `bases/${flavour}/ui/${name}.tsx`)), tools), head)
  if (/\bcn-[\w-]+/.test(html.replace(/<!--[\s\S]*?-->/, ''))) throw new Error(`${component}: a cn-* name is left in the page`)
  // every class of the page must have a rule in the css Tailwind builds from it
  const theme = themeOf(readFileSync(join(REFERENCE, 'shadcn/theme.css'), 'utf8'), style)
  const built = await buildReference(html, theme)
  const esc = (t: string) => t.replace(/[^a-zA-Z0-9_-]/g, (ch) => '\\' + ch)
  const tokens = new Set([...html.replace(/<!--[\s\S]*?-->/, '').matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean)))
  const missing = [...tokens].filter((tok) => !MARKERS.test(tok) && !built.includes(esc(tok)))
  return { html, missing, dropped: [...tools.dropped] }
}


/** Base against Radix: the merged class strings of every cell, and where they differ. */
export async function diffFlavours(style: RefStyle, component: string, src: string): Promise<string[]> {
  const a = (await build(style, component, { src, flavour: 'base' })).html
  const b = (await build(style, component, { src, flavour: 'radix' })).html
  const rows = (h: string) => h.replace(/<!--[\s\S]*?-->/, '').split('\n')
  const [x, y] = [rows(a), rows(b)]
  return x.flatMap((line, i) => (line === y[i] ? [] : [`base:  ${line.trim()}`, `radix: ${(y[i] ?? '').trim()}`]))
}

async function main() {
  const args = process.argv.slice(2)
  const src = process.env.SHADCN_SRC
  if (!src) throw new Error('SHADCN_SRC is not set: the path of a shadcn-ui/ui checkout at the kit pin')
  if (args[0] === '--diff') {
    for (const c of args.slice(1))
      for (const style of STYLES) console.log(`${style} ${c}: ${(await diffFlavours(style, c, src)).length / 2} cells differ between Base and Radix`)
    return
  }
  const [style, ...components] = args as [RefStyle, ...string[]]
  if (!STYLES.includes(style) || !components.length) throw new Error(`usage: build-style-reference.ts <${STYLES.join('|')}> <component>...`)
  const dir = join(REFERENCE, `shadcn-${style}`)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'theme.css'), themeOf(readFileSync(join(REFERENCE, 'shadcn/theme.css'), 'utf8'), style))
  for (const c of components) {
    const { html, missing, dropped } = await build(style, c, { src })
    if (missing.length) throw new Error(`${style} ${c}: classes with no css rule: ${missing.join(' ')}`)
    writeFileSync(join(dir, `${c}.html`), html)
    console.log(`${style} ${c}: written (hooks dropped: ${dropped.join(', ') || 'none'})`)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
