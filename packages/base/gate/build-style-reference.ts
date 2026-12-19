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
type Flavour = 'base' | 'radix'

/** `cn-*` names that have no rule in a style on purpose: hooks with no classes, and markers the shadcn CLI rewrites. A name with no rule that is not listed here is a typo, and the generator refuses it. */
const HOOKS = new Set([
  'cn-font-heading', 'cn-rtl-flip', 'cn-menu-target', 'cn-card-action',
  // the accordion's root and its trigger icon carry a cn-* name for the CLI and no rule in any style (style-nova.css has .cn-accordion-item, -trigger, -content and -content-inner)
  'cn-accordion', 'cn-accordion-trigger-icon',
  // no rule in nova or rhea (read style-nova.css and style-rhea.css): the native select's wrapper and the Field's three orientations are layout hooks, their classes are in the component
  'cn-native-select-wrapper', 'cn-field-orientation-vertical', 'cn-field-orientation-horizontal', 'cn-field-orientation-responsive',
  // no rule in nova or rhea (read the two css files): the breadcrumb's nav carries the hook alone, as in new-york (no class)
  'cn-breadcrumb',
  // no rule in nova or rhea: the avatar group's own classes are in the component (flex -space-x-2 ...); style-nova.css and style-rhea.css have .cn-avatar-group-count only
  'cn-avatar-group',
])
const PIN = 'c666d3cf934de461faf5ebfb24717cf06ab3bbd5'
/** Class tokens that name a group or container and have no css of their own. */
const MARKERS = /^(group|peer|@container)(\/|$)/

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
      else if (ts.isCallExpression(a) && callee(a)?.endsWith('Variants')) via = callee(a)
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

/** `of(name)` reads the class strings of another component of the same flavour (a card's footer holds a button). */
type Page = (of: (component: string) => Classes, head: string) => string
const buttonOf = (of: (c: string) => Classes, variant: string, size: string, label: string) =>
  `<button data-slot="button" class="${of('button').variant(variant, size)}">${label}</button>`

export const PAGES: Record<string, { note: string; page: Page }> = {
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


// ---------- s1: aspect-ratio, badge, breadcrumb, alert, avatar (the cells are the new-york pages') ----------
/** The 400 x 200 photo the new-york pages draw (a data URI, shared by aspect-ratio.html and avatar.html): read from the new-york page, so there is one copy. */
const photoOf = (): string => readFileSync(join(REFERENCE, 'shadcn/aspect-ratio.html'), 'utf8').match(/src="(data:image\/svg\+xml;base64,[^"]+)"/)![1]
PAGES['aspect-ratio'] = {
  note: `Base's AspectRatio is one div (\`relative aspect-(--ratio)\`, the ratio in a --ratio variable), not Radix's wrapper and absolute root; the demo's classes are copied from apps/v4/registry/bases/base/examples/aspect-ratio-example.tsx (rounded-lg bg-muted on the box; h-full w-full rounded-lg object-cover grayscale dark:brightness-20 on the image: the picture is grey in light too, where new-york's is dark:grayscale). \`style-luma:\` classes are another style's and are left out. (\`--diff\`: Radix's AspectRatio has no class at all, it is a wrapper of padding-bottom with the root absolute inside, so the two flavours differ in both cells by design.) The photo is the new-york page's (a 400 x 200 SVG as a data URI; next/image with fill is position absolute, inset 0).
     Each is in a 320 px wrapper (w-80), as in the new-york page. Children of the column, in order: 1 ratio 16/9, 2 ratio 1/1.`,
  page: (of, head) => {
    const a = of('aspect-ratio')
    const box = a.merge(a.slot('aspect-ratio'), 'rounded-lg bg-muted')
    const img = 'h-full w-full rounded-lg object-cover grayscale dark:brightness-20'
    const cell = (ratio: number) => `    <div class="w-80"><div data-slot="aspect-ratio" style="--ratio:${ratio}" class="${box}"><img alt="Photo" src="${photoOf()}" class="${img}" style="position:absolute;height:100%;width:100%;inset:0;color:transparent"></div></div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell(16 / 9)}
${cell(1)}
  </div>
</main>
`
  },
}

PAGES.breadcrumb = {
  note: `The cells are the new-york page's: the markup is the same (the aria and role attributes are copied from breadcrumb.tsx: the reader keeps only data-size; the separator is the svg Culm draws for chevron-right, 1em, which \`[&>svg]:size-3.5\` makes 14 px; the ellipsis is lucide's ellipsis at size-4 inside an item). Only the classes are the style's: bases/base/ui/breadcrumb.tsx with .cn-breadcrumb-* (the list drops new-york's break-words for wrap-break-word; nova has no \`sm:gap-2.5\`; the ellipsis is size-5).
     Children of a flex flex-col gap-4 p-6 column: 1 Home / Components / the page; 2 Home / ellipsis / Components / the page; 3 the first with long labels, which wrap on a phone.`,
  page: (of, head) => {
    const b = of('breadcrumb')
    const item = b.slot('breadcrumb-item')
    const sep = `<li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" class="${b.slot('breadcrumb-separator')}"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg></li>`
    const link = (words: string) => `<li data-slot="breadcrumb-item" class="${item}"><a data-slot="breadcrumb-link" class="${b.slot('breadcrumb-link')}" href="#">${words}</a></li>`
    const current = (words: string) => `<li data-slot="breadcrumb-item" class="${item}"><span data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" class="${b.slot('breadcrumb-page')}">${words}</span></li>`
    const dots = `<li data-slot="breadcrumb-item" class="${item}"><span aria-hidden="true" data-slot="breadcrumb-ellipsis" role="presentation" class="${b.slot('breadcrumb-ellipsis')}"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4"><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg><span class="sr-only">More</span></span></li>`
    const trail = (...parts: string[]) => `    <nav aria-label="breadcrumb" data-slot="breadcrumb"><ol data-slot="breadcrumb-list" class="${b.slot('breadcrumb-list')}">${parts.join('')}</ol></nav>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${trail(link('Home'), sep, link('Components'), sep, current('Breadcrumb'))}
${trail(link('Home'), sep, dots, sep, link('Components'), sep, current('Breadcrumb'))}
${trail(link('Home'), sep, link('A section with a rather long name'), sep, current('A page whose name is long enough to wrap onto a second line'))}
  </div>
</main>
`
  },
}

const AVATAR_SIZES = ['default', 'sm', 'lg'] as const
PAGES.avatar = {
  note: `Base UI's Avatar is one span (\`relative flex shrink-0 select-none\`, no overflow-hidden, \`after:\` draws a 1 px ring in the border colour, mix-blend darken, lighten in dark) holding the image or the fallback, each \`rounded-full\`, and the AvatarBadge as its child: the badge is not clipped. So the page is shadcn's own markup, and the new-york page's departure (an unclipped wrapper round the clipped circle, SOURCE.md "avatar badge") is not needed here: it draws the same pixels. data-size is on the root (the reader keeps it); AvatarImage has object-cover (new-york's stretches the photo). The photo is the new-york page's.
     Children of the column, in order: 1-3 image default, sm, lg; 4-6 fallback "CN" default, sm, lg; 7-9 fallback with a badge default, sm, lg; 10-12 image with a badge default, sm, lg. (new-york's avatar.html has the three groups as children 13-15: here they are the page avatar-group.html.)`,
  page: (of, head) => {
    const a = of('avatar')
    const photo = photoOf()
    const image = `<img data-slot="avatar-image" class="${a.slot('avatar-image')}" alt="Photo" src="${photo}">`
    const fallback = `<span data-slot="avatar-fallback" class="${a.slot('avatar-fallback')}">CN</span>`
    const badge = `<span data-slot="avatar-badge" class="${a.slot('avatar-badge')}"></span>`
    const cell = (size: string, inner: string, withBadge: boolean) => `    <span data-slot="avatar" data-size="${size}" class="${a.slot('avatar')}">${inner}${withBadge ? badge : ''}</span>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${AVATAR_SIZES.map((s) => cell(s, image, false)).join('\n')}
${AVATAR_SIZES.map((s) => cell(s, fallback, false)).join('\n')}
${AVATAR_SIZES.map((s) => cell(s, fallback, true)).join('\n')}
${AVATAR_SIZES.map((s) => cell(s, image, true)).join('\n')}
  </div>
</main>
`
  },
}
PAGES['avatar-group'] = {
  note: `An AvatarGroup of three fallback avatars and an AvatarGroupCount "+3" (shadcn's markup: each avatar is Base UI's span with its fallback inside). Children of the column, in order: 1-3 the group at size default, lg, sm (the sizes of the avatars; the count follows through \`group-has-data-[size=...]/avatar-group\`).`,
  page: (of, head) => {
    const a = of('avatar')
    const member = (size: string, words: string) => `<span data-slot="avatar" data-size="${size}" class="${a.slot('avatar')}"><span data-slot="avatar-fallback" class="${a.slot('avatar-fallback')}">${words}</span></span>`
    const cell = (size: string) => `    <div data-slot="avatar-group" class="${a.slot('avatar-group')}">${['CN', 'LR', 'ER'].map((w) => member(size, w)).join('')}<div data-slot="avatar-group-count" class="${a.slot('avatar-group-count')}">+3</div></div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${(['default', 'lg', 'sm'] as const).map(cell).join('\n')}
  </div>
</main>
`
  },
}

PAGES.alert = {
  note: `The markup is the new-york page's (the icon is the svg Culm draws for \`alert-circle\`, lucide's circle-alert, with no size of its own: the style's \`*:[svg:not([class*='size-'])]:size-4\` makes it 16 px). Children of the column, in order: default without icon, destructive without icon, default with icon, destructive with icon. AlertAction (an absolute button at the top right) is not in these cells: the new-york alert has none, and the kit alert has no action slot yet (gap alert-action).`,
  page: (of, head) => {
    const a = of('alert')
    const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>'
    const cell = (variant: string, icon: boolean) => `    <div data-slot="alert" role="alert" class="${a.cva('alertVariants', { variant })}">
      ${icon ? ICON : ''}
      <div data-slot="alert-title" class="${a.slot('alert-title')}">Heads up!</div>
      <div data-slot="alert-description" class="${a.slot('alert-description')}">You can add components and dependencies to your app using the cli.</div>
    </div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('default', false)}
${cell('destructive', false)}
${cell('default', true)}
${cell('destructive', true)}
  </div>
</main>
`
  },
}

const BADGE_VARIANTS = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link']
const badgeCells = (of: (c: string) => Classes, svg: string) => {
  const b = of('badge')
  const cell = (tag: 'span' | 'a', variant: string) => `    <${tag}${tag === 'a' ? ' href="#"' : ''} data-slot="badge" data-variant="${variant}" class="${b.cva('badgeVariants', { variant })}">${svg}Badge</${tag}>`
  return [...BADGE_VARIANTS.map((v) => cell('span', v)), ...BADGE_VARIANTS.map((v) => cell('a', v))].join('\n')
}
PAGES.badge = {
  note: `The cells are the new-york page's: children 1-6 are the six variants as a <span> (the hover of ghost and link is not \`[a]:\` in this style, so those two hover too), children 7-12 are the same six as an <a href> (asChild with a link), which hovers. The classes are badgeVariants(variant) with every cn-* name replaced and merged (outline drops border-transparent, destructive keeps focus-visible:ring-destructive/20).`,
  page: (of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${badgeCells(of, '')}
  </div>
</main>
`,
}
PAGES['badge-icon'] = {
  note: `badge.html with shadcn's icon-left form \`<Badge><BadgeCheckIcon data-icon="inline-start" /> Verified</Badge>\` (the svg child, which \`[&>svg]:size-3!\` draws at 12 px before the label, and \`has-data-[icon=inline-start]:pl-1.5\` pulls 2 px of the left padding in). The icon is lucide's check (core's \`check\` is the same path), standing in for BadgeCheck, which core has no glyph for.
     Children 1-6 are the six variants as a <span>, 7-12 the same six as an <a href>.`,
  page: (of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${badgeCells(of, '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check" data-icon="inline-start"><path d="M20 6 9 17l-5-5"></path></svg>')}
  </div>
</main>
`,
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

export async function build(style: RefStyle, component: string, opts: { src: string; flavour?: Flavour }): Promise<{ html: string; missing: string[]; dropped: string[] }> {
  const flavour = opts.flavour ?? 'base'
  const registry = join(opts.src, 'apps/v4/registry')
  const entry = PAGES[component]
  if (!entry) throw new Error(`no page recipe for ${component}: add one to PAGES`)
  const rules = parseStyle(readFileSync(join(registry, `styles/style-${style}.css`), 'utf8'))
  const tools: Tools = { rules, merge: await twMergeOf(), dropped: new Set() }
  const source = `bases/${flavour}/ui/${component}.tsx`
  const head = `<!-- shadcn-ui/ui apps/v4/registry/${source} at ${PIN}: each class string with every cn-* name replaced by its @apply list from registry/styles/style-${style}.css, merged as cn() merges (tailwind-merge).
     ${entry.note}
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
  writeMotion(dir)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
