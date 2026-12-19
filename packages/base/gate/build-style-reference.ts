// The reference pages of a shadcn style (nova, rhea): static html of class strings, built like the new-york pages.
//
//   SHADCN_SRC=<shadcn checkout> TAILWIND_MERGE_DIR=<dir with node_modules/tailwind-merge> \
//     node --import tsx gate/build-style-reference.ts <nova|rhea> <button|card>...   (writes gate/reference/shadcn-<style>/)
//   ... gate/build-style-reference.ts --diff <button|card>...                         (Base against Radix class strings)
//   node --import tsx gate/build-style-reference.ts --motion                                (offline: motion.json of new-york and of every style, from the committed pages)
//
// Every class string comes from registry/bases/<flavour>/ui/<component>.tsx. Each `cn-*` name is replaced by the `@apply` list of
// registry/styles/style-<style>.css, and the pieces are merged as shadcn's `cn()` merges them (tailwind-merge: a later class of the same group wins).
// The cells are the new-york page's cells (same order), so one spec shape serves every style.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReference } from './build-reference.ts'

const here = dirname(fileURLToPath(import.meta.url))
const REFERENCE = join(here, 'reference')
export const STYLES = ['nova', 'rhea'] as const
export type RefStyle = (typeof STYLES)[number]
/** What a page is built in: the two styles, or New York (the new-york-v4 source: no `cn-*` names, no style css, pages in `reference/shadcn/`). */
export type BuildStyle = RefStyle | 'new-york'
type Flavour = 'base' | 'radix'

/** `cn-*` names that have no rule in a style on purpose: hooks with no classes, and markers the shadcn CLI rewrites. A name with no rule that is not listed here is a typo, and the generator refuses it. */
const HOOKS = new Set([
  'cn-font-heading', 'cn-rtl-flip', 'cn-menu-target', 'cn-card-action',
  // the accordion's root and its trigger icon carry a cn-* name for the CLI and no rule in any style (style-nova.css has .cn-accordion-item, -trigger, -content and -content-inner)
  'cn-accordion', 'cn-accordion-trigger-icon',
  // no rule in nova or rhea (read style-nova.css and style-rhea.css): the native select's wrapper and the Field's three orientations are layout hooks, their classes are in the component
  'cn-native-select-wrapper', 'cn-field-orientation-vertical', 'cn-field-orientation-horizontal', 'cn-field-orientation-responsive',
  // Base UI's drawer content wrapper: style-nova.css and style-rhea.css have .cn-drawer-header-base and .cn-drawer-footer-base but no .cn-drawer-content-base
  'cn-drawer-content-base', 'cn-navigation-menu-item', 'cn-navigation-menu-viewport-wrapper',
])
const PIN = 'c666d3cf934de461faf5ebfb24717cf06ab3bbd5'
/** Class tokens that name a group or container and have no css of their own. */
// Base's navigation-menu.tsx also carries classes Tailwind has no rule for, as shadcn wrote them: `data-[ending-style]:easing-[ease]` (no easing utility), `xs:w-(--popup-width)` (no xs breakpoint) and four `data-...-activation-direction=left:` variants (a value without its brackets). They draw nothing on the site either.
const MARKERS = /^(group|peer|@container)(\/|$)|^(data-\[ending-style\]:easing-\[ease\]|xs:w-\(--popup-width\)|data-(ending|starting)-style:data-activation-direction=(left|right):translate-x-\[-?50%\])$/
/** tw-animate-css classes. The reference theme defines none of them (as New York's pages: SOURCE.md, "draw nothing here, the end state"), so the page shows the end of the animation and the generator does not look for their css. The kit's answer to each is checked by style-motion.spec.ts and measured in the browser. */
const TW_ANIMATE = /^(animate-(in|out)|(fade|zoom)-(in|out)(-\d+)?|slide-(in-from|out-to)-[\w-]+)$/

/** The tailwind-merge the pages were made with (SOURCE.md): another version may merge differently, so the generator refuses it. */
export const TWM_VERSION = '3.7.3'
function twVersion(resolved: string): string {
  const root = resolved.slice(0, resolved.lastIndexOf('node_modules/tailwind-merge') + 'node_modules/tailwind-merge'.length)
  return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
}
async function twMergeOf(): Promise<(s: string) => string> {
  const from = (dir: string) => {
    const req = createRequire(join(dir, 'x.js'))
    const v = twVersion(req.resolve('tailwind-merge'))
    if (v !== TWM_VERSION) throw new Error(`tailwind-merge ${v} is installed (${dir}), the pages are made with ${TWM_VERSION}: use that version, or check the merge order and change TWM_VERSION here and in SOURCE.md`)
    return req('tailwind-merge').twMerge as (s: string) => string
  }
  const dir = process.env.TAILWIND_MERGE_DIR
  if (dir) return from(dir)
  try {
    return from(dirname(fileURLToPath(import.meta.url))) // not a devDependency (nothing is installed here); a kit that has it uses it
  } catch (e) {
    if ((e as { code?: string }).code !== 'MODULE_NOT_FOUND') throw e
    throw new Error('tailwind-merge is not installed here and TAILWIND_MERGE_DIR is not set: point it at a directory whose node_modules holds tailwind-merge ' + TWM_VERSION + ' (the spike used core/packages-private/render-compare)')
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
// Read with the TypeScript compiler API, not with patterns: a part is a JSX element with a `data-slot` (or a `useRender({ state: { slot } })` call), its classes are the strings of its `className`.
// Anything the reader does not understand (a condition inside cn(), a cva it cannot name, a data-slot that is not a string) is a problem of that slot or cva and is kept in `Source.problems`; asking for it throws, naming the file and the slot.
// The TypeScript installed with the kit is 7.x, which has no JavaScript API: the reader takes 5.x from TAILWIND_MERGE_DIR's tree (the same directory that holds tailwind-merge).
let tsCache: any // the compiler API has no types here (see above)
function loadTs(): any {
  if (tsCache) return tsCache
  const tries: (() => any)[] = [() => createRequire(import.meta.url)('typescript')]
  if (process.env.TAILWIND_MERGE_DIR) tries.push(() => createRequire(join(process.env.TAILWIND_MERGE_DIR!, 'x.js'))('typescript'))
  for (const t of tries)
    try {
      const m = t()
      if (typeof m.createSourceFile === 'function' && String(m.version).startsWith('5.')) return (tsCache = m) // 5.x only: another major may parse JSX differently
    } catch {}
  throw new Error('the reader needs the TypeScript 5.x compiler API: the installed typescript has none (7.x) and TAILWIND_MERGE_DIR does not point at a tree that holds typescript 5.x (5.9.3 was used) (the spike used core/packages-private/render-compare)')
}

export type CvaTable = { base: string; variants: Record<string, Record<string, string>> }
export type Slot = {
  /** the class strings of its cn() (or of a plain `className="..."`), in source order */
  classes: string
  attrs: Record<string, string>
  /** the name of the cva whose result the part takes (`cn(itemVariants({ ... }), className)`); its classes depend on the arguments, so `slot()` refuses it */
  via?: string
  /** the part has no className at all (a Root, a Portal, a Trigger): it adds no class */
  bare?: boolean
}
type Got = { classes: string; via?: string; bare?: boolean }
export type Source = {
  file: string
  /** by data-slot: one part, or more where the same slot is on several elements (the Close button and the X of a dialog) */
  slots: Map<string, Slot[]>
  /** by the name of the const that holds it */
  cva: Map<string, CvaTable>
  /** what the reader could not read, as `<file>: slot "x": why`. Using that slot or cva throws. */
  problems: string[]
  /** the slots and cvas of `problems`, with the reason */
  bad: Map<string, string>
}
const where = (file: string) => file.split('/').slice(-3).join('/')

export function readSource(file: string, opts: { strict?: boolean } = {}): Source {
  const ts = loadTs()
  const text = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const out: Source = { file, slots: new Map(), cva: new Map(), problems: [], bad: new Map() }
  /** `key` names what is unusable (`slot:x`, `cva:x`); a problem with none (a count that does not add up) taints nothing but is still listed */
  const problem = (what: string, why: string, key?: string) => {
    out.problems.push(`${where(file)}: ${what}: ${why}`)
    if (key) out.bad.set(key, why)
  }
  const str = (n: any): string | undefined => (n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) ? n.text : undefined)
  const key = (n: any): string | undefined => (n && (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNumericLiteral(n)) ? n.text : undefined)
  const prop = (o: any, name: string) => o.properties.find((p: any) => ts.isPropertyAssignment(p) && key(p.name) === name)?.initializer
  const callee = (c: any): string | undefined => (ts.isIdentifier(c.expression) ? c.expression.text : undefined)

  // cva: `const name = cva("base", { variants: { group: { value: "classes" } } })`
  const named = new Set<any>()
  const readCva = (name: string, call: any) => {
    const [base, config] = call.arguments
    const b = str(base)
    if (b === undefined) return problem(`cva ${name}`, 'the base is not a string literal', `cva:${name}`)
    const table: CvaTable = { base: b, variants: {} }
    if (config && !ts.isObjectLiteralExpression(config)) return problem(`cva ${name}`, 'the config is not an object literal', `cva:${name}`)
    if (config?.properties.some((p: any) => key(p.name) === 'compoundVariants')) return problem(`cva ${name}`, 'has compoundVariants, which the reader does not apply', `cva:${name}`)
    const variants = config && prop(config, 'variants')
    if (variants && !ts.isObjectLiteralExpression(variants)) return problem(`cva ${name}`, 'variants is not an object literal', `cva:${name}`)
    for (const g of variants?.properties ?? []) {
      const group = ts.isPropertyAssignment(g) ? key(g.name) : undefined
      if (group === undefined || !ts.isObjectLiteralExpression(g.initializer)) return problem(`cva ${name}`, 'a variant group is not a plain object', `cva:${name}`)
      table.variants[group] = {}
      for (const v of g.initializer.properties) {
        const value = ts.isPropertyAssignment(v) ? key(v.name) : undefined
        const classes = ts.isPropertyAssignment(v) ? str(v.initializer) : undefined
        if (value === undefined || classes === undefined) return problem(`cva ${name}`, `${group}: a value is not a string literal`, `cva:${name}`)
        table.variants[group][value] = classes
      }
    }
    out.cva.set(name, table)
  }

  // cn(...): strings and `className` only. Another cva's call is a `via`; anything else (a condition, an object, a template) is a problem.
  const readCn = (call: any, slot: string): Got | undefined => {
    const parts: string[] = []
    let via: string | undefined
    for (const a of call.arguments) {
      const s = str(a)
      if (s !== undefined) parts.push(s)
      else if (ts.isIdentifier(a) && a.text === 'className') continue
      else if (ts.isCallExpression(a) && /(Variants|TriggerStyle)$/.test(callee(a) ?? '')) via = callee(a)
      else {
        const cond = ts.isConditionalExpression(a) || (ts.isBinaryExpression(a) && /&&|\|\||\?\?/.test(a.operatorToken.getText(sf)))
        return void problem(`slot "${slot}"`, `cn() holds ${cond ? 'a condition' : `a ${ts.SyntaxKind[a.kind]}`}: ${a.getText(sf).slice(0, 60)}`, `slot:${slot}`)
      }
    }
    return { classes: parts.join(' '), via }
  }
  const classOf = (expr: any, slot: string): Got | undefined => {
    const s = str(expr)
    if (s !== undefined) return { classes: s }
    if (expr && ts.isCallExpression(expr) && callee(expr) === 'cn') return readCn(expr, slot)
    problem(`slot "${slot}"`, `className is ${expr ? ts.SyntaxKind[expr.kind] : 'missing'}, not a string or a cn() call`, `slot:${slot}`)
  }
  const put = (slot: string, got: Got | undefined, attrs: Record<string, string>) => {
    if (!got) return // classOf recorded why
    out.slots.set(slot, [...(out.slots.get(slot) ?? []), { ...got, attrs }])
  }

  let slotAttrs = 0
  const visit = (n: any): void => {
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isCallExpression(n.initializer) && callee(n.initializer) === 'cva') {
      named.add(n.initializer)
      if (ts.isIdentifier(n.name)) readCva(n.name.text, n.initializer)
      else problem('cva', 'is assigned to a pattern, not a name', 'cva:?')
    } else if (ts.isCallExpression(n) && callee(n) === 'cva' && !named.has(n)) problem('cva', `a cva( with no const name: ${n.getText(sf).slice(0, 40)}`, 'cva:?')
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const attrs = n.attributes.properties.filter((p: any) => ts.isJsxAttribute(p))
      const attr = (name: string) => attrs.find((p: any) => p.name.getText(sf) === name)
      const ds = attr('data-slot')
      if (ds) {
        slotAttrs++
        const init = ds.initializer
        const slot = str(init) ?? (init && ts.isJsxExpression(init) ? str(init.expression) : undefined)
        // a part drawn through another element's `render` prop (Base UI): its classes sit on the render prop's element or on its parent, which the reader does not follow
        let drawn = !!attr('render')
        for (let p = n.parent; p && !drawn; p = p.parent) drawn = ts.isJsxAttribute(p) && p.name.getText(sf) === 'render'
        if (slot === undefined) problem('a data-slot', `is not a string literal: ${ds.getText(sf)}`, 'slot:?')
        else if (drawn) problem(`slot "${slot}"`, 'is drawn through a render prop, so its classes are on another element', `slot:${slot}`)
        else {
          const cn = attr('className')
          const got: Got | undefined = cn ? classOf(cn.initializer && ts.isJsxExpression(cn.initializer) ? cn.initializer.expression : cn.initializer, slot) : { classes: '', bare: true }
          const size = attr('data-size')?.initializer
          const attrsOut: Record<string, string> = size && ts.isJsxExpression(size) && size.expression && ts.isIdentifier(size.expression) && size.expression.text === 'size' ? { 'data-size': 'default' } : {}
          put(slot, got, attrsOut)
        }
      }
    }
    // useRender({ props: mergeProps({ className: cn(...) }, props), state: { slot: "x" } }): the part is named by the state
    if (ts.isCallExpression(n) && callee(n) === 'useRender' && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) {
      const state = prop(n.arguments[0], 'state')
      const slot = state && ts.isObjectLiteralExpression(state) ? str(prop(state, 'slot')) : undefined
      const merged = prop(n.arguments[0], 'props')
      const first = merged && ts.isCallExpression(merged) ? merged.arguments[0] : undefined
      if (slot === undefined) problem('useRender', 'has no string state.slot', 'slot:?')
      else if (!first || !ts.isObjectLiteralExpression(first)) problem(`slot "${slot}"`, 'useRender props are not mergeProps({ ... }, props)', `slot:${slot}`)
      else {
        put(slot, classOf(prop(first, 'className'), slot), {})
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  const mentions = (text.match(/\sdata-slot=["{]/g) ?? []).length // an attribute, not the `[data-slot=x]` of a class selector
  if (mentions !== slotAttrs) problem('data-slot', `${mentions} attributes in the text, ${slotAttrs} read`)
  if (opts.strict && out.problems.length) throw new Error(out.problems.join('\n'))
  return out
}

// ---------- expansion ----------
type Tools = { rules: Map<string, string>; merge: (s: string) => string; dropped: Set<string>; radix?: boolean }
/** The style css is written for Base UI (`data-open:`, `data-closed:`); the shadcn CLI turns them into Radix's `data-[state=open]:` and `data-[state=closed]:` when it installs a Radix component (the component's own class strings carry the Base UI names too). */
const radixState = (rules: string) => rules.replace(/(^|\s|:)data-open:/g, '$1data-[state=open]:').replace(/(^|\s|:)data-closed:/g, '$1data-[state=closed]:')
/** Replace each `cn-*` name by its @apply list. A name with no rule is dropped when it is a known hook and refused otherwise. */
export function expand(classes: string, t: Tools): string {
  const out: string[] = []
  for (const tok of classes.split(/\s+/).filter(Boolean)) {
    if (!tok.startsWith('cn-')) out.push(tok)
    else if (t.rules.has(tok)) out.push(t.rules.get(tok)!)
    else if (HOOKS.has(tok)) t.dropped.add(tok)
    else throw new Error(`${tok} has no rule in the style and is not a known hook`)
  }
  return t.merge(t.radix ? radixState(out.join(' ')) : out.join(' '))
}

/** What the cells of a component's page are made of: a class string per cell, merged. */
export type Classes = {
  /** `buttonVariants({ variant, size })` */
  variant(variant: string, size: string, cvaName?: string): string
  /** a cva table by its const name (the only one when the file has one): `picks` is `{ group: value }` */
  cva(cvaName: string | undefined, picks: Record<string, string>): string
  /** the classes of a part; `nth` picks one where several parts share the data-slot and differ */
  slot(slot: string, nth?: number): string
  attrs(slot: string, nth?: number): string
  /** A part that is not a data-slot (a wrapper `<div className="cn-x ...">`): its hand-copied class string with the `cn-*` names replaced and merged, as a slot's would be. */
  expand(classes: string): string
  /** Merge class strings as cn() does: a part built from two components (a FieldLabel is a Label with its own classes) takes the later string's class over the earlier's. */
  merge(...parts: string[]): string
}
export function classesOf(src: Source, t: Tools): Classes {
  const here = where(src.file)
  const cvaOf = (name: string | undefined, picks: string): CvaTable => {
    // a refused cva counts: a nameless lookup beside one good and one refused table must not take the good one, and a file with only a refused table must say why
    const names = [...src.cva.keys(), ...[...src.bad.keys()].filter((k) => k.startsWith('cva:') && k !== 'cva:?').map((k) => k.slice(4))]
    const n = name ?? (names.length === 1 ? names[0] : undefined)
    if (!n) throw new Error(`${here}: ${picks}: the file has ${names.length ? `${names.length} cva tables (${names.join(', ')}): name one` : 'no cva table'}`)
    if (src.bad.has(`cva:${n}`)) throw new Error(`${here}: cva ${n}: ${src.bad.get(`cva:${n}`)}`)
    const c = src.cva.get(n)
    if (!c) throw new Error(`${here}: no cva named ${n} (has: ${names.join(', ') || 'none'})`)
    return c
  }
  const slotOf = (slot: string, nth?: number): Slot => {
    if (src.bad.has(`slot:${slot}`)) throw new Error(`${here}: slot "${slot}": ${src.bad.get(`slot:${slot}`)}`)
    const all = src.slots.get(slot)
    const s = nth === undefined ? all?.[0] : all?.[nth]
    if (all && nth === undefined && all.some((x) => JSON.stringify(x) !== JSON.stringify(all[0]))) throw new Error(`${here}: slot "${slot}" is on ${all.length} parts that differ: pass the index of the one you mean (0 to ${all.length - 1})`)
    if (!s) throw new Error(`${here}: no part with data-slot "${slot}" was read (read: ${[...src.slots.keys()].join(', ') || 'none'}${src.problems.length ? `; problems: ${src.problems.join(' | ')}` : ''})`)
    return s
  }
  return {
    variant(variant, size, cvaName) {
      return this.cva(cvaName, { variant, size })
    },
    cva(cvaName, picks) {
      const c = cvaOf(cvaName, Object.entries(picks).map(([k, v]) => `${k} ${v}`).join(' / '))
      const parts = Object.entries(picks).map(([g, v]) => {
        const got = c.variants[g]?.[v]
        if (got === undefined) throw new Error(`${here}: no cva variant ${g} ${v}`)
        return got
      })
      return expand([c.base, ...parts].join(' '), t)
    },
    slot(slot, nth) {
      const s = slotOf(slot, nth)
      if (s.via) throw new Error(`${here}: slot "${slot}" takes the classes of ${s.via}(...): ask for them with cva()`)
      return expand(s.classes, t)
    },
    attrs(slot, nth) {
      return Object.entries(slotOf(slot, nth).attrs).map(([k, v]) => ` ${k}="${v}"`).join('')
    },
    merge(...parts) {
      return t.merge(parts.join(' '))
    },
    expand(classes) {
      return expand(classes, t)
    },
  }
}

// ---------- the pages (the cells are the new-york page's cells, in its order) ----------
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>'
const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
const SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']

/** `of(name)` reads the class strings of another component of the same flavour (a card's footer holds a button). `style` is what the page is built for: a recipe whose markup differs by style (vaul's drawer against Base UI's) branches on it. */
type Page = (of: (component: string) => Classes, head: string, style: BuildStyle) => string
const buttonOf = (of: (c: string) => Classes, variant: string, size: string, label: string) =>
  `<button data-slot="button" class="${of('button').variant(variant, size)}">${label}</button>`

/** `flavour`: the registry base a style's page reads, where it is not Base (the site shows Nova's drawer on Radix, Rhea's on Base). `newYork`: the page is also built for New York (`reference/shadcn/`, from new-york-v4). */
export const PAGES: Record<string, { note: string; page: Page; flavour?: Partial<Record<BuildStyle, Flavour>>; newYork?: boolean }> = {
  button: {
    note: 'Children 1-6 are the variants at size default, 7-14 the sizes at variant default.',
    page: (of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${[...VARIANTS.map((v) => buttonOf(of, v, 'default', 'Button')), ...SIZES.map((s) => buttonOf(of, 'default', s, s.startsWith('icon') ? STAR : 'Button'))].map((b) => `    ${b}`).join('\n')}
  </div>
</main>
`,
  },
  card: {
    note: "Children 1 and 2 of the column: the card with a title, description, content and footer button; the same with a CardAction (the link button, as in shadcn's login-form block).",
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

PAGES.kbd = {
  note: 'Children of the column: a single key, a wider single key, a KbdGroup of three keys.',
  page: (of, head) => {
    const k = of('kbd')
    const key = (words: string, indent = '    ') => `${indent}<kbd data-slot="kbd" class="${k.slot('kbd')}">${words}</kbd>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${key('K')}
${key('Ctrl')}
    <kbd data-slot="kbd-group" class="${k.slot('kbd-group')}">
${['Ctrl', 'Shift', 'K'].map((w) => key(w, '      ')).join('\n')}
    </kbd>
  </div>
</main>
`
  },
}


// ---------- the text controls: input, textarea, native-select, label, field (the cells are the new-york pages') ----------
const INPUT_CELLS: [string, string][] = [['', ''], [' disabled', ''], [' aria-invalid="true"', ''], [' type="number"', ''], [' placeholder="Email"', ''], [' type="date"', '']]
PAGES.input = {
  note: 'Children 1-6 of the column: 1 rest, 2 disabled, 3 aria-invalid, 4 type=number, 5 placeholder="Email", 6 type=date.',
  page: (of, head) => {
    const i = of('input')
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${INPUT_CELLS.map(([attrs]) => `    <input data-slot="input"${attrs} class="${i.slot('input')}">`).join('\n')}
  </div>
</main>
`
  },
}
PAGES.textarea = {
  note: 'Children 1-4 of the column: 1 rest, 2 disabled, 3 aria-invalid, 4 placeholder="Message".',
  page: (of, head) => {
    const t = of('textarea')
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${['', ' disabled', ' aria-invalid="true"', ' placeholder="Message"'].map((a) => `    <textarea data-slot="textarea"${a} class="${t.slot('textarea')}"></textarea>`).join('\n')}
  </div>
</main>
`
  },
}
PAGES.label = {
  note: 'Children of the column: 1 a label, 2 a disabled input (the `peer`; sr-only, no layout), 3 the label after it, which `peer-disabled:` fades.',
  page: (of, head) => {
    const l = of('label')
    const label = `    <label data-slot="label" class="${l.slot('label')}">Email</label>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${label}
    <input class="peer sr-only" disabled aria-label="Email">
${label}
  </div>
</main>
`
  },
}
const CHEVRON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down'
PAGES['native-select'] = {
  note: `One addition: the wrapper has an inline width of 100% (it is \`w-fit\`, so its width follows the longest option; a Culm field fills its form column, and the select has no text of its own in these compositions).
     Children of the column: 1 rest, 2 data-size=sm, 3 disabled, 4 aria-invalid, 5 rest with the first option reading "Choose one". The first option is blank in 1 to 4, as the first option of a Culm select is its placeholder.`,
  page: (of, head) => {
    const n = of('native-select')
    const cell = (attrs: string, size: string, first: string) => `    <div data-slot="native-select-wrapper" data-size="${size}" class="${n.slot('native-select-wrapper')}" style="width:100%">
      <select data-slot="native-select" data-size="${size}"${attrs} class="${n.slot('native-select')}">
        <option data-slot="native-select-option" value="" class="${n.slot('native-select-option')}">${first}</option>
        <option data-slot="native-select-option" value="one" class="${n.slot('native-select-option')}">Option one</option>
        <option data-slot="native-select-option" value="two" class="${n.slot('native-select-option')}">Option two</option>
      </select>
      ${CHEVRON} ${n.slot('native-select-icon')}" aria-hidden="true" data-slot="native-select-icon"><path d="m6 9 6 6 6-6"></path></svg>
    </div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('', 'default', '&nbsp;')}
${cell('', 'sm', '&nbsp;')}
${cell(' disabled', 'default', '&nbsp;')}
${cell(' aria-invalid="true"', 'default', '&nbsp;')}
${cell('', 'default', 'Choose one')}
  </div>
</main>
`
  },
}
PAGES.field = {
  note: `Field (vertical) and FieldLabel, with the input of input.html. FieldLabel's string is cn(Label's string, its own).
     Children of the column: 1 rest, 2 disabled (Field data-disabled="true", the input disabled), 3 invalid (Field data-invalid="true", the input aria-invalid).`,
  page: (of, head) => {
    const f = of('field')
    const cls = f.cva('fieldVariants', { orientation: 'vertical' })
    // two parts share data-slot="field-label" (FieldLabel, then FieldTitle): FieldLabel is the first. It is a <Label>, so it holds the Label's classes under its own.
    const label = f.merge(of('label').slot('label'), f.slot('field-label', 0))
    const input = of('input').slot('input')
    const cell = (n: number, group: string, attrs: string) => `    <div role="group" data-slot="field" data-orientation="vertical"${group} class="${cls}">
      <label data-slot="field-label" for="f${n}" class="${label}">Name</label>
      <input id="f${n}" data-slot="input" type="text"${attrs} class="${input}">
    </div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell(1, '', '')}
${cell(2, ' data-disabled="true"', ' disabled')}
${cell(3, ' data-invalid="true"', ' aria-invalid="true"')}
  </div>
</main>
`
  },
}


// ---------- the accordion (Base UI: data-open / data-closed, two chevrons swapped by aria-expanded) ----------
const ACC_ITEMS = [
  ['What is included?', 'Everything on the plan, with no extra fees.'],
  ['Can I cancel?', 'Yes, at any time, from your account page.'],
  ['Where do I get help?', 'Write to us and we reply within a day.'],
]
const LUCIDE = 'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
PAGES.accordion = {
  note: `The markup is Base UI's: the open item, trigger and panel carry data-open (the closed panel data-closed and hidden), the trigger aria-expanded, and the two chevrons (down, up) are swapped by group-aria-expanded. The pages are static: nothing plays, which is the end state. The header and the panel's inner div have no data-slot: their classes are copied from accordion.tsx.
     Children of a flex flex-col gap-4 p-6 column: 1 three closed items; 2 the second item open (single mode); 3 the first and third open (multiple mode).`,
  page: (of, head) => {
    const a = of('accordion')
    // the header and the panel's inner div carry no data-slot: copied from accordion.tsx
    const inner = a.expand('cn-accordion-content-inner h-(--accordion-panel-height) data-ending-style:h-0 data-starting-style:h-0 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4')
    const item = (n: number, q: string, answer: string, open: boolean) =>
      `<div data-slot="accordion-item"${open ? ' data-open' : ''} class="${a.slot('accordion-item')}"><h3 class="flex"><button type="button" data-slot="accordion-trigger" aria-expanded="${open}"${open ? ' data-open' : ''} class="${a.slot('accordion-trigger')}">${q}<svg ${LUCIDE} class="lucide lucide-chevron-down ${a.slot('accordion-trigger-icon', 0)}" aria-hidden="true" data-slot="accordion-trigger-icon"><path d="m6 9 6 6 6-6"></path></svg><svg ${LUCIDE} class="lucide lucide-chevron-up ${a.slot('accordion-trigger-icon', 1)}" aria-hidden="true" data-slot="accordion-trigger-icon"><path d="m18 15-6-6-6 6"></path></svg></button></h3><div data-slot="accordion-content" ${open ? 'data-open' : 'data-closed hidden'} class="${a.slot('accordion-content')}"><div class="${inner}">${answer}</div></div></div>`
    const cell = (open: number[]) => `    <div data-slot="accordion" class="${a.slot('accordion')}">${ACC_ITEMS.map(([q, ans], i) => item(i + 1, q, ans, open.includes(i + 1))).join('')}</div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell([])}
${cell([2])}
${cell([1, 3])}
  </div>
</main>
`
  },
}

/** What the Nova and Rhea accordion's `data-open:animate-accordion-down data-closed:animate-accordion-up` need. The pin holds no tailwind.css: the keyframes are the ones `shadcn eject` writes (apps/v4/content/docs/(root)/cli.mdx), the 0.2s ease-out is SOURCE.md's accordion note (tw-animate-css). The pages are static, so nothing plays: this only gives the classes a rule, as the generator requires. */
const ACCORDION_CSS = `
@theme inline {
  --animate-accordion-down: accordion-down 0.2s ease-out;
  --animate-accordion-up: accordion-up 0.2s ease-out;
  @keyframes accordion-down {
    from { height: 0; }
    to { height: var(--radix-accordion-content-height, var(--accordion-panel-height, auto)); }
  }
  @keyframes accordion-up {
    from { height: var(--radix-accordion-content-height, var(--accordion-panel-height, auto)); }
    to { height: 0; }
  }
}
`
/** The theme of a style: the new-york theme (neutral colours, radius default) with the radius scale above `xl` and a note on the font. */
export function themeOf(newYorkTheme: string, style: RefStyle): string {
  const xl = '  --radius-xl: calc(var(--radius) * 1.4);\n'
  if (!newYorkTheme.includes(xl)) throw new Error('theme.css has no --radius-xl line to extend')
  const font = style === 'nova' ? 'Geist' : 'Inter'
  return newYorkTheme.replace(
    xl,
    `${xl}  --radius-2xl: calc(var(--radius) * 1.8);\n  --radius-3xl: calc(var(--radius) * 2.2);\n  --radius-4xl: calc(var(--radius) * 2.6);\n`,
  ).concat(ACCORDION_CSS).replace(
    ' */\n@custom-variant',
    `\n   ${style} adds: --radius-2xl, -3xl, -4xl (SOURCE.md, "Reference pages of nova and rhea": the pin has no globals.css; 18, 22 and 26 px at --radius 0.625rem).
   Font: the preset names ${font}; the gate draws both sides in the system stack below, because a page naming it would draw differently on a machine that has it (core's font list has ${style === 'rhea' ? 'Inter' : 'no Geist'}). */
@custom-variant`,
  )
}

export async function build(style: BuildStyle, component: string, opts: { src: string; flavour?: Flavour }): Promise<{ html: string; missing: string[]; dropped: string[] }> {
  const entry = PAGES[component]
  if (!entry) throw new Error(`no page recipe for ${component}: add one to PAGES`)
  if (style === 'new-york' && !entry.newYork) throw new Error(`${component} has no New York page recipe (its entry has no newYork: true)`)
  const flavour = opts.flavour ?? entry.flavour?.[style] ?? 'base'
  const registry = join(opts.src, 'apps/v4/registry')
  const rules = style === 'new-york' ? new Map<string, string>() : parseStyle(readFileSync(join(registry, `styles/style-${style}.css`), 'utf8'))
  const tools: Tools = { rules, merge: await twMergeOf(), dropped: new Set(), radix: flavour === 'radix' }
  const dir = style === 'new-york' ? 'new-york-v4/ui' : `bases/${flavour}/ui`
  const source = `${dir}/${component.replace(/-open$/, '')}.tsx`
  const head = `<!-- shadcn-ui/ui apps/v4/registry/${source} at ${PIN}: each class string${style === 'new-york' ? ' as cn() merges it (tailwind-merge)' : ` with every cn-* name replaced by its @apply list from registry/styles/style-${style}.css, merged as cn() merges (tailwind-merge)`}.
     ${entry.note}
     Made by gate/build-style-reference.ts; do not edit by hand. -->`
  const html = entry.page((name) => classesOf(readSource(join(registry, `${dir}/${name}.tsx`)), tools), head, style)
  if (/\bcn-[\w-]+/.test(html.replace(/<!--[\s\S]*?-->/, ''))) throw new Error(`${component}: a cn-* name is left in the page`)
  // every class of the page must have a rule in the css Tailwind builds from it
  const newYorkTheme = readFileSync(join(REFERENCE, 'shadcn/theme.css'), 'utf8')
  const theme = style === 'new-york' ? newYorkTheme : themeOf(newYorkTheme, style)
  const built = await buildReference(html, theme)
  const esc = (t: string) => t.replace(/[^a-zA-Z0-9_-]/g, (ch) => '\\' + ch)
  const tokens = new Set([...html.replace(/<!--[\s\S]*?-->/, '').matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter(Boolean)))
  const missing = [...tokens].filter((tok) => !MARKERS.test(tok) && !TW_ANIMATE.test(bare(tok)) && !built.includes(esc(tok)))
  return { html, missing, dropped: [...tools.dropped] }
}


// ---------- the drawer (vaul in New York and Nova, Base UI in Rhea) ----------
/** The docs demo's chart (drawer-demo.tsx at the pin): recharts' BarChart of 13 values in a 352 x 120 box, default margin 5, no axes, barCategoryGap 10%, the value axis 0 to 400. The pin does not hold recharts, so the geometry is worked out by hand: a band is 342/13 wide, a bar 80% of it, centred; a bar is 110 high at 400. */
export const DRAWER_GOALS = [400, 300, 200, 300, 200, 278, 189, 239, 300, 200, 278, 189, 349]
export const drawerBars = (): { x: number; y: number; w: number; h: number }[] => {
  const band = 342 / 13
  const r = (n: number) => Math.round(n * 1e4) / 1e4
  return DRAWER_GOALS.map((v, i) => ({ x: r(5 + i * band + band * 0.1), y: r(115 - (v * 110) / 400), w: r(band * 0.8), h: r((v * 110) / 400) }))
}
const drawerChart = () =>
  `<svg width="352" height="120" viewBox="0 0 352 120" style="width:100%;height:100%">${drawerBars().map((b) => `<path d="M ${b.x},${b.y} h ${b.w} v ${b.h} h -${b.w} Z" style="fill: hsl(var(--foreground)); opacity: 0.9;"></path>`).join('')}</svg>`
const LUCIDE_ICON = (name: string, d: string) => `<svg ${LUCIDE} class="lucide lucide-${name}">${d}</svg>`
const MINUS = LUCIDE_ICON('minus', '<path d="M5 12h14"></path>')
const PLUS = LUCIDE_ICON('plus', '<path d="M5 12h14"></path><path d="M12 5v14"></path>')

const drawerPage = (open: boolean): Page => (of, head, style) => {
  const d = of('drawer')
  const b = of('button')
  const base = style === 'rhea'
  const outline = b.variant('outline', 'default')
  const roundIcon = b.merge(b.variant('outline', 'icon'), 'h-8 w-8 shrink-0 rounded-full')
  const trigger = `<button type="button" aria-haspopup="dialog" aria-expanded="${open}" aria-controls="drawer-content" data-slot="drawer-trigger" ${base ? (open ? 'data-popup-open' : '') : `data-state="${open ? 'open' : 'closed'}"`} class="${outline}">Open Drawer</button>`
  const header = `<div data-slot="drawer-header" class="${d.slot('drawer-header')}"><h2 id="drawer-title" data-slot="drawer-title" class="${d.slot('drawer-title')}">Move Goal</h2><p id="drawer-desc" data-slot="drawer-description" class="${d.slot('drawer-description')}">Set your daily activity goal.</p></div>`
  const body = `<div class="p-4 pb-0"><div class="flex items-center justify-center space-x-2"><button type="button" class="${roundIcon}">${MINUS}<span class="sr-only">Decrease</span></button><div class="flex-1 text-center"><div class="text-7xl font-bold tracking-tighter">350</div><div class="text-[0.70rem] text-muted-foreground uppercase">Calories/day</div></div><button type="button" class="${roundIcon}">${PLUS}<span class="sr-only">Increase</span></button></div><div class="mt-3 h-[120px]">${drawerChart()}</div></div>`
  const footer = `<div data-slot="drawer-footer" class="${d.slot('drawer-footer')}"><button type="button" class="${b.variant('default', 'default')}">Submit</button><button type="button" data-slot="drawer-close" class="${outline}">Cancel</button></div>`
  const inner = `<div class="mx-auto w-full max-w-sm">${header}${body}${footer}</div>`
  let cells = `    ${trigger}`
  if (open && !base) {
    const handle = d.expand(style === 'new-york' ? 'mx-auto mt-4 hidden h-2 w-[100px] shrink-0 rounded-full bg-muted group-data-[vaul-drawer-direction=bottom]/drawer-content:block' : 'cn-drawer-handle mx-auto hidden shrink-0 group-data-[vaul-drawer-direction=bottom]/drawer-content:block')
    cells += `
    <div data-vaul-overlay="" data-vaul-snap-points="false" data-vaul-snap-points-overlay="false" data-state="open" data-slot="drawer-overlay" aria-hidden="true" class="${d.slot('drawer-overlay')}" style="pointer-events: auto;"></div>
    <div data-vaul-drawer-direction="bottom" data-vaul-drawer="" data-vaul-delayed-snap-points="false" data-vaul-snap-points="false" data-vaul-custom-container="false" data-vaul-animate="true" role="dialog" id="drawer-content" aria-labelledby="drawer-title" aria-describedby="drawer-desc" data-state="open" data-slot="drawer-content" class="${d.slot('drawer-content')}" tabindex="-1" style="pointer-events: auto; --snap-point-height: 0px;"><div class="${handle}"></div>${inner}</div>`
  }
  if (open && base) {
    // what Base UI writes on a modal drawer at rest: no swipe, no nested drawer, no snap points (the variables are set on the popup, the css reads them)
    const vars = '--drawer-swipe-progress: 0; --drawer-swipe-movement-x: 0px; --drawer-swipe-movement-y: 0px; --drawer-swipe-strength: 1; --nested-drawers: 0;'
    cells += `
    <div data-slot="drawer-overlay" data-open="" class="${d.slot('drawer-overlay')}" style="${vars}"></div>
    <div data-slot="drawer-viewport" data-modal="true" class="${d.slot('drawer-viewport')}"><div role="dialog" id="drawer-content" aria-labelledby="drawer-title" aria-describedby="drawer-desc" tabindex="-1" data-slot="drawer-popup" data-swipe-axis="y" data-swipe-direction="down" data-open="" class="${d.slot('drawer-popup')}" style="${vars}"><div data-slot="drawer-content" class="${d.slot('drawer-content')}">${inner}</div></div></div>`
  }
  return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${cells}
  </div>
</main>
`
}
PAGES.drawer = {
  note: `The closed drawer: the trigger, an outline Button (the docs demo's). Children of a flex flex-col items-start gap-4 p-6 column: 1 the trigger.`,
  flavour: { nova: 'radix', rhea: 'base' },
  newYork: true,
  page: drawerPage(false),
}
PAGES['drawer-open'] = {
  note: `The open drawer, the docs demo's content (drawer-demo.tsx: Move Goal, a stepper, the chart below, Submit and Cancel). R7 (owner-accepted): static markup with the open attributes; the tw-animate-css classes and vaul's slide come from stylesheets the page does not have, so it shows the end state. The markup is vaul's (New York, Nova) or Base UI's (Rhea) at rest; the two portal parts sit in the column, as fixed boxes, so each is a cell. The chart is recharts' output worked out by hand (DRAWER_GOALS, drawerBars). Children of the column: 1 the trigger, 2 the overlay, 3 the content (Rhea: the viewport that holds the popup).`,
  flavour: { nova: 'radix', rhea: 'base' },
  newYork: true,
  page: drawerPage(true),
}

// ---------- the menubar (Radix in New York and Nova, Base UI in Rhea) ----------
// The docs' "Basic" example (menubar-example.tsx): File (New Tab, New Window, a disabled New Incognito Window, a separator, Print) and Edit (Undo, Redo, a separator, Cut, Copy, Paste).
// A Base menubar is the dropdown menu's parts with the menubar's classes over them (menubar.tsx wraps DropdownMenuItem, -Separator, -Shortcut, -Content), so Rhea's classes are the two merged as cn() merges them.
const menubarPage = (open: boolean): Page => (of, head, style) => {
  const m = of('menubar')
  const base = style === 'rhea'
  const dd = base ? of('dropdown-menu') : undefined
  // a part's classes: Base's are the dropdown menu's with the menubar's over them
  const cls = (slot: string) => (dd ? m.merge(dd.slot(`dropdown-${slot.replace(/^menubar-/, 'menu-')}`), m.slot(slot)) : m.slot(slot))
  const item = (words: string, shortcut?: string, disabled = false) =>
    `<div role="menuitem" tabindex="-1" data-slot="menubar-item" data-variant="default"${disabled ? ' data-disabled="" aria-disabled="true"' : ''}${base ? ' data-highlighted=""'.replace(' data-highlighted=""', '') : ''} class="${cls('menubar-item')}">${words}${shortcut ? `<span data-slot="menubar-shortcut" class="${cls('menubar-shortcut')}">${shortcut}</span>` : ''}</div>`
  const sep = `<div role="separator" aria-orientation="horizontal" data-slot="menubar-separator" class="${cls('menubar-separator')}"></div>`
  const group = (...items: string[]) => `<div role="group" data-slot="menubar-group">${items.join('')}</div>`
  const trigger = (words: string, isOpen: boolean) =>
    `<button type="button" role="menuitem" aria-haspopup="menu" aria-expanded="${isOpen}" ${base ? (isOpen ? 'data-popup-open="" ' : '') : `data-state="${isOpen ? 'open' : 'closed'}" `}data-slot="menubar-trigger" class="${m.slot('menubar-trigger')}">${words}</button>`
  const root = `    <div role="menubar" data-slot="menubar" class="${m.slot('menubar')}">${trigger('File', open)}${trigger('Edit', false)}</div>`
  if (!open) return `${head}\n<main>\n  <div class="flex flex-col items-start gap-4 p-6">\n${root}\n  </div>\n</main>\n`
  // the content, where Radix and Base UI put it: a fixed wrapper at the trigger's left less the alignOffset (-4) and its bottom plus the sideOffset (8). The root is at 24 px; the first trigger starts after its border and padding.
  // the popper wrapper sits `sideOffset` 8 under the trigger's box and `alignOffset` -4 from its left: new-york's trigger is 28 px (py-1) in a 26 px bar, so its box is 28 to 56 (bottom 56 + 8 = 64) and left 29 (- 4 = 25); nova's and rhea's is 24 px in 24 (bottom 52 + 8 = 60), left 28 (- 4 = 24)
  const at = style === 'new-york' ? [25, 64] : [24, 60]
  const content = `    <div ${base ? 'role="presentation" class="isolate z-50 outline-none"' : 'data-radix-popper-content-wrapper=""'} style="position: fixed; left: 0px; top: 0px; transform: translate(${at[0]}px, ${at[1]}px); min-width: max-content; z-index: 50;">
      <div role="menu" aria-orientation="vertical" data-slot="menubar-content" data-side="bottom" data-align="start" ${base ? 'data-open=""' : 'data-state="open"'} tabindex="-1" class="${cls('menubar-content')}">
        ${group(item('New Tab', '⌘T'), item('New Window', '⌘N'), item('New Incognito Window', undefined, true))}${sep}${group(item('Print...', '⌘P'))}
      </div>
    </div>`
  return `${head}\n<main>\n  <div class="flex flex-col items-start gap-4 p-6">\n${root}\n${content}\n  </div>\n</main>\n`
}
PAGES.menubar = {
  note: 'The closed menubar: the root with its File and Edit triggers (the docs "Basic" example). Children of a flex flex-col items-start gap-4 p-6 column: 1 the menubar.',
  flavour: { nova: 'radix', rhea: 'base' },
  newYork: true,
  page: menubarPage(false),
}
PAGES['menubar-open'] = {
  note: 'The menubar with File open: children 1 the menubar (File expanded), 2 the content in the wrapper Radix or Base UI portals it into (fixed, translated to the trigger less 4 px across and 8 px below its bottom). R7: static markup with the open attributes; the animation classes draw nothing here.',
  flavour: { nova: 'radix', rhea: 'base' },
  newYork: true,
  page: menubarPage(true),
}

// ---------- the navigation menu (Radix viewport in New York and Nova, Base UI's positioner and popup in Rhea) ----------
// The docs' "With Viewport" example (navigation-menu-example.tsx) cut to its first two items: Getting started (a w-96 list of three links, open on the open page) and Documentation (a link in the trigger's style). The Components item is left out: its panel is a longer list of the same link.
const NAV_LINKS: [string, string, string][] = [
  ['Introduction', '/docs', 'Re-usable components built with Tailwind CSS.'],
  ['Installation', '/docs/installation', 'How to install dependencies and structure your app.'],
  ['Typography', '/docs/primitives/typography', 'Styles for headings, paragraphs, lists...etc'],
]
// Radix sizes the viewport to the open content (its offsetWidth and offsetHeight, set as the two variables): new-york's content is p-2 pr-2.5 around a w-96 list of three links (8 + 384 + 10 by 8 + 159.75 + 8), nova's p-1 (4 + 384 + 4 by 4 + 162 + 4). The static page has no script, so the sizes are written as measured from the content on the page.
const VIEWPORT = { 'new-york': [402, 175.75], nova: [392, 170] } as const
const navPage = (open: boolean): Page => (of, head, style) => {
  const n = of('navigation-menu')
  const base = style === 'rhea'
  const ny = style === 'new-york'
  const triggerStyle = n.cva('navigationMenuTriggerStyle', {})
  const trigger = (words: string, isOpen: boolean) =>
    `<button id="trigger-${words.length}" data-state="${isOpen ? 'open' : 'closed'}" aria-expanded="${isOpen}" aria-controls="content-${words.length}" data-slot="navigation-menu-trigger" class="${n.merge(triggerStyle, 'group')}" data-radix-collection-item="">${words}${' '}<svg ${LUCIDE} class="${ny ? n.expand('relative top-[1px] ml-1 size-3 transition duration-300 group-data-[state=open]:rotate-180') : n.expand('cn-navigation-menu-trigger-icon lucide lucide-chevron-down')}" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button>`
  const link = (words: string, href: string) => `<a data-slot="navigation-menu-link" href="${href}" class="${n.merge(n.slot('navigation-menu-link'), triggerStyle)}" data-radix-collection-item="">${words}</a>`
  const listItem = ([title, href, text]: [string, string, string]) =>
    `<li><a data-slot="navigation-menu-link" href="${href}" class="${n.slot('navigation-menu-link')}">${ny ? `<div class="text-sm leading-none font-medium">${title}</div><p class="line-clamp-2 text-sm leading-snug text-muted-foreground">${text}</p>` : `<div class="flex flex-col gap-1 text-sm"><div class="leading-none font-medium">${title}</div><div class="line-clamp-2 text-muted-foreground">${text}</div></div>`}</a></li>`
  const items = `<li data-slot="navigation-menu-item" class="${n.slot('navigation-menu-item')}">${trigger('Getting started', open)}</li><li data-slot="navigation-menu-item" class="${n.slot('navigation-menu-item')}">${link('Documentation', '/docs')}</li>`
  const list = `<ul data-orientation="horizontal" data-slot="navigation-menu-list" dir="ltr" class="${n.slot('navigation-menu-list')}">${items}</ul>`
  const content = `<div data-slot="navigation-menu-content" data-state="open" data-orientation="horizontal" class="${n.slot('navigation-menu-content')}"><ul class="w-96">${NAV_LINKS.map(listItem).join('')}</ul></div>`
  let root: string
  if (!base) {
    const wrapper = ny ? 'absolute top-full left-0 isolate z-50 flex justify-center' : n.expand('cn-navigation-menu-viewport-wrapper absolute top-full left-0 isolate z-50 flex justify-center')
    const viewport = open ? `<div class="${wrapper}"><div data-orientation="horizontal" data-slot="navigation-menu-viewport" data-state="open" class="${n.slot('navigation-menu-viewport')}" style="--radix-navigation-menu-viewport-width: ${VIEWPORT[style as 'new-york' | 'nova'][0]}px; --radix-navigation-menu-viewport-height: ${VIEWPORT[style as 'new-york' | 'nova'][1]}px">${content}</div></div>` : ''
    root = `    <nav aria-label="Main" data-orientation="horizontal" dir="ltr" data-slot="navigation-menu" data-viewport="true" class="${n.slot('navigation-menu')}"><div style="position: relative;">${list}</div>${viewport}</nav>`
  } else {
    // Base UI portals the positioner and popup out of the root when open; the root draws the list only
    const popup = open
      ? `\n    <div role="presentation" class="${n.expand('cn-navigation-menu-positioner isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-[0.35s] data-instant:transition-none')}" style="position: fixed; left: 24px; top: 68px;"><div data-slot="navigation-menu-popup" data-open="" data-side="bottom" data-align="start" class="${n.expand('cn-navigation-menu-popup data-[ending-style]:easing-[ease] xs:w-(--popup-width) relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) transition-[opacity,transform,width,height,scale,translate] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)]')}"><div class="relative size-full overflow-hidden">${content}</div></div></div>`
      : ''
    root = `    <nav aria-label="Main" data-slot="navigation-menu" class="${n.slot('navigation-menu')}">${list}</nav>${popup}`
  }
  return `${head}\n<main>\n  <div class="flex flex-col items-start gap-4 p-6">\n${root}\n  </div>\n</main>\n`
}
PAGES['navigation-menu'] = {
  note: 'The closed navigation menu: the root, the Getting started trigger and the Documentation link (the docs "With Viewport" example). Children of a flex flex-col items-start gap-4 p-6 column: 1 the navigation menu.',
  flavour: { nova: 'radix', rhea: 'base' },
  newYork: true,
  page: navPage(false),
}
PAGES['navigation-menu-open'] = {
  note: "The navigation menu with Getting started open: children 1 the navigation menu (its viewport, in Radix, is inside the root under the list; Base UI's positioner is a fixed sibling cell). R7: static markup with the open attributes; the animation classes draw nothing here.",
  flavour: { nova: 'radix', rhea: 'base' },
  newYork: true,
  page: navPage(true),
}

// ---------- motion: what moves on a reference page ----------
// The static pixel gate cannot see a transition or an animation. Per reference cell (a child of the page's column, in the order of the page's cells) the generator writes the motion classes of that cell
// to `motion.json` beside the pages, so a spec can ask whether the kit answers each of them (`packages/shadcn/__tests__/style-motion.spec.ts`).
const MOTION = /^(transition|duration-|ease-|delay-|animate-|fade-(in|out)|zoom-(in|out)|slide-(in|out))/
/** The class without its variants: `data-[state=open]:animate-in` is `animate-in` (a colon inside brackets belongs to the variant). */
const bare = (tok: string) => {
  let depth = 0, cut = -1
  for (const [i, ch] of [...tok].entries()) {
    if (ch === '[') depth++
    else if (ch === ']') depth--
    else if (ch === ':' && depth === 0) cut = i
  }
  return tok.slice(cut + 1)
}
/** The motion classes of each cell of a page: the cells are the elements at the page column's own indent (4 spaces), as every page recipe writes them. */
export function motionOf(html: string): string[][] {
  const cells: string[] = []
  for (const line of html.replace(/<!--[\s\S]*?-->/, '').split('\n')) {
    if (/^ {4}<(?!\/)/.test(line)) cells.push(line)
    else if (cells.length) cells[cells.length - 1] += '\n' + line
  }
  return cells.map((c) => [...new Set([...c.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).filter((t) => MOTION.test(bare(t)))))].sort())
}
/** `motion.json` of a directory of reference pages: for each component of PAGES that has a page there, its cells' motion classes. */
export function writeMotion(dir: string): void {
  const out: Record<string, string[][]> = {}
  for (const c of Object.keys(PAGES).sort()) {
    const file = join(dir, `${c}.html`)
    if (existsSync(file)) out[c] = motionOf(readFileSync(file, 'utf8'))
  }
  // one line per cell
  writeFileSync(join(dir, 'motion.json'), `{\n${Object.entries(out).map(([c, cells]) => ` ${JSON.stringify(c)}: [\n${cells.map((x) => `  ${JSON.stringify(x)}`).join(',\n')}\n ]`).join(',\n')}\n}\n`)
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
  if (args[0] === '--motion') {
    // offline: from the committed pages of new-york and of every style
    for (const d of ['shadcn', ...STYLES.map((x) => `shadcn-${x}`)]) writeMotion(join(REFERENCE, d))
    return
  }
  const src = process.env.SHADCN_SRC
  if (!src) throw new Error('SHADCN_SRC is not set: the path of a shadcn-ui/ui checkout at the kit pin')
  if (args[0] === '--diff') {
    for (const c of args.slice(1))
      for (const style of STYLES) console.log(`${style} ${c}: ${(await diffFlavours(style, c, src)).length / 2} cells differ between Base and Radix`)
    return
  }
  const [style, ...components] = args as [BuildStyle, ...string[]]
  if (!['new-york', ...STYLES].includes(style) || !components.length) throw new Error(`usage: build-style-reference.ts <new-york|${STYLES.join('|')}> <component>...`)
  const dir = join(REFERENCE, style === 'new-york' ? 'shadcn' : `shadcn-${style}`)
  mkdirSync(dir, { recursive: true })
  if (style !== 'new-york') writeFileSync(join(dir, 'theme.css'), themeOf(readFileSync(join(REFERENCE, 'shadcn/theme.css'), 'utf8'), style))
  for (const c of components) {
    const { html, missing, dropped } = await build(style, c, { src })
    if (missing.length) throw new Error(`${style} ${c}: classes with no css rule: ${missing.join(' ')}`)
    writeFileSync(join(dir, `${c}.html`), html)
    console.log(`${style} ${c}: written (hooks dropped: ${dropped.join(', ') || 'none'})`)
  }
  writeMotion(dir)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
