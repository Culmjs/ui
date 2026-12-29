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
import { N5_HOOKS, N5_PAGES } from './pages-n5.ts'
import { SIDEBAR_PAGES } from './pages-sidebar.ts'
import { SCREEN_PAGES } from './pages-screens.ts'
import { calendarPage } from './pages-calendar.ts'
import { datePickerPage } from './pages-date-picker.ts'
import { CHAT_PAGES } from './chat-pages.ts'
import { select, selectLists, selectOpen } from './pages-select.ts'
import { scrollArea, scrollAreaRtl } from './pages-scroll.ts'
import { SMALL_HOOKS, SMALL_PAGES } from './pages-small.ts'

const here = dirname(fileURLToPath(import.meta.url))
const REFERENCE = join(here, 'reference')
export const STYLES = ['nova', 'rhea'] as const
export type RefStyle = (typeof STYLES)[number]
/** A page can also be made for New York, from `registry/new-york-v4/ui/<component>.tsx` with no style css (a component shadcn's new-york-v4 has, such as the carousel and sonner): it goes beside the hand-written New York pages in `reference/shadcn/`. */
export type PageStyle = RefStyle | 'new-york'
/** Kept for the pages that name it. */
export type BuildStyle = PageStyle
type Flavour = 'base' | 'radix'

/** `cn-*` names that have no rule in a style on purpose: hooks with no classes, and markers the shadcn CLI rewrites. A name with no rule that is not listed here is a typo, and the generator refuses it. */
const HOOKS = new Set([
  'cn-font-heading', 'cn-rtl-flip', 'cn-menu-target', 'cn-card-action',
  // the accordion's root and its trigger icon carry a cn-* name for the CLI and no rule in any style (style-nova.css has .cn-accordion-item, -trigger, -content and -content-inner)
  'cn-accordion', 'cn-accordion-trigger-icon',
  // no rule in nova or rhea (read style-nova.css and style-rhea.css): the native select's wrapper and the Field's three orientations are layout hooks, their classes are in the component
  'cn-pagination', 'cn-pagination-link', 'cn-pagination-previous-text', 'cn-pagination-next-text',
  'cn-native-select-wrapper', 'cn-field-orientation-vertical', 'cn-field-orientation-horizontal', 'cn-field-orientation-responsive',
  // Base UI's drawer content wrapper: style-nova.css and style-rhea.css have .cn-drawer-header-base and .cn-drawer-footer-base but no .cn-drawer-content-base
  'cn-drawer-content-base', 'cn-navigation-menu-item', 'cn-navigation-menu-viewport-wrapper',
  // rhea's alert dialog footer has no rule (nova's is a band); the cancel and action hooks have none in any style
  'cn-alert-dialog-footer', 'cn-alert-dialog-cancel', 'cn-alert-dialog-action',
  // tabs: the list's two variants name a hook for the CLI; the classes (bg-muted, gap-1 bg-transparent) are in tabs.tsx itself
  'cn-tabs-list-variant-default', 'cn-tabs-list-variant-line',
  // the attachment's icon media and its action (a Button with its own classes) have no rule in nova or rhea
  'cn-attachment-media-variant-icon', 'cn-attachment-action',
  // no rule in nova or rhea (read the two css files): the breadcrumb's nav carries the hook alone, as in new-york (no class)
  'cn-breadcrumb',
  // no rule in nova or rhea: the avatar group's own classes are in the component (flex -space-x-2 ...); style-nova.css and style-rhea.css have .cn-avatar-group-count only
  'cn-avatar-group',
  // the Progress root: style-nova.css and style-rhea.css have .cn-progress, -track, -indicator, -label and -value, and no .cn-progress-root (the root's classes are `flex flex-wrap gap-3` in the component)
  'cn-progress-root',
  // the Marker's default variant: style-nova.css and style-rhea.css have .cn-marker, -variant-separator, -variant-border, -icon and -content, and no .cn-marker-variant-default
  'cn-marker-variant-default',
])
/** Markers the shadcn CLI removes for the default `menuColor` ("default", registry/config.ts: the default of every preset): `cn-menu-translucent` (and its aria twin) is the opt-in translucent menu, with `animate-none!`; the default menu is opaque and animated. Every component that carries it (dropdown-menu, select, combobox, context-menu, menubar) is read as the default. */
const REMOVED = new Set(['cn-menu-translucent', 'cn-menu-translucent-aria'])
for (const h of N5_HOOKS) HOOKS.add(h) // trace, code-block, questionnaire: gate/pages-n5.ts says why
for (const h of SMALL_HOOKS) HOOKS.add(h) // gate/pages-small.ts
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
/** A ternary of two strings inside `cn()`: `orientation === "horizontal" ? "pl-4" : "pt-4"`, or `test && "classes"` (the other way adds nothing). `test` is the condition's source text. */
export type Cond = { test: string; yes: string; no: string }
export type Slot = {
  /** the class strings of its cn() (or of a plain `className="..."`), in source order; a ternary's strings are not in it */
  classes: string
  /** the arguments of its cn() in order, where one of them is a ternary of two strings: asking for the slot then needs `when` (`slot(name, nth, { [test]: true })`) */
  conds?: (string | Cond)[]
  attrs: Record<string, string>
  /** the name of the cva whose result the part takes (`cn(itemVariants({ ... }), className)`); its classes depend on the arguments, so `slot()` refuses it */
  via?: string
  /** the part has no className at all (a Root, a Portal, a Trigger): it adds no class */
  bare?: boolean
}
type Got = { classes: string; via?: string; bare?: boolean; conds?: (string | Cond)[] }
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
        // an array of string literals is cva's own form for a long value (new-york-v4 field.tsx): its strings joined by a space
        const arr = ts.isPropertyAssignment(v) && ts.isArrayLiteralExpression(v.initializer) && v.initializer.elements.every((e: any) => str(e) !== undefined) ? v.initializer.elements.map((e: any) => str(e)).join(' ') : undefined
        const classes = ts.isPropertyAssignment(v) ? (str(v.initializer) ?? arr) : undefined
        if (value === undefined || classes === undefined) return problem(`cva ${name}`, `${group}: a value is not a string literal`, `cva:${name}`)
        table.variants[group][value] = classes
      }
    }
    out.cva.set(name, table)
  }

  // cn(...): strings and `className` only. Another cva's call is a `via`; anything else (a condition, an object, a template) is a problem.
  const readCn = (call: any, slot: string): Got | undefined => {
    const parts: (string | Cond)[] = []
    let via: string | undefined
    for (const a of call.arguments) {
      const s = str(a)
      if (s !== undefined) parts.push(s)
      else if (ts.isIdentifier(a) && a.text === 'className') continue
      else if (ts.isCallExpression(a) && /(Variants|TriggerStyle)$/.test(callee(a) ?? '')) via = callee(a)
      else if (ts.isCallExpression(a) && callee(a)?.endsWith('Variants')) via = callee(a)
      else if (ts.isConditionalExpression(a) && str(a.whenTrue) !== undefined && str(a.whenFalse) !== undefined) parts.push({ test: a.condition.getText(sf), yes: str(a.whenTrue)!, no: str(a.whenFalse)! })
      // `side === "right" && "classes"` (new-york-v4 sheet.tsx): a condition with one string and nothing for the other way
      else if (ts.isBinaryExpression(a) && a.operatorToken.getText(sf) === '&&' && str(a.right) !== undefined) parts.push({ test: a.left.getText(sf), yes: str(a.right)!, no: '' })
      else {
        const cond = ts.isConditionalExpression(a) || (ts.isBinaryExpression(a) && /&&|\|\||\?\?/.test(a.operatorToken.getText(sf)))
        return void problem(`slot "${slot}"`, `cn() holds ${cond ? 'a condition' : `a ${ts.SyntaxKind[a.kind]}`}: ${a.getText(sf).slice(0, 60)}`, `slot:${slot}`)
      }
    }
    const strings = parts.filter((p): p is string => typeof p === 'string')
    return { classes: strings.join(' '), via, ...(strings.length === parts.length ? {} : { conds: parts }) }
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
        // `render={render}` hands the part's own className to the element a default parameter names (Base UI merges it onto that element): the classes are read as any part's, and the recipe adds the rendered element's own (`of('button').variant(...)`)
        const renderAttr = attr('render')
        const passed = renderAttr?.initializer && ts.isJsxExpression(renderAttr.initializer) && renderAttr.initializer.expression && ts.isIdentifier(renderAttr.initializer.expression) && renderAttr.initializer.expression.text === 'render'
        let drawn = !!renderAttr && !passed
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
/** Where cn() and the site's css differ: the site applies a style rule as css, where `leading-snug text-sm` keeps the 1.375 line (text-sm's own line height defers to --tw-leading), but tailwind-merge lets the later `text-sm` drop `leading-snug`. A bare `leading-*` written before a bare text size in one rule is moved last, so the merge keeps it (today only `.cn-field-title`, nova and rhea). The site wins: the reference is what shadcn's site draws. */
const SIZE = /^text-(xs|sm|base|lg|xl|\d+xl)$/
function siteOrder(rule: string): string {
  const toks = rule.split(/\s+/).filter(Boolean)
  const lead = toks.findIndex((x) => /^leading-/.test(x))
  if (lead < 0 || !toks.some((x, i) => i > lead && SIZE.test(x))) return rule // only a leading-* written before a text size conflicts
  return [...toks.filter((x) => !/^leading-/.test(x)), ...toks.filter((x) => /^leading-/.test(x))].join(' ')
}
/** The style css is written for Base UI (`data-open:`, `data-closed:`); the shadcn CLI turns them into Radix's `data-[state=open]:` and `data-[state=closed]:` when it installs a Radix component (the component's own class strings carry Radix's already). */
const radixState = (rules: string) => rules.replace(/(^|\s|:)data-open:/g, '$1data-[state=open]:').replace(/(^|\s|:)data-closed:/g, '$1data-[state=closed]:')
/** Replace each `cn-*` name by its @apply list. A name with no rule is dropped when it is a known hook and refused otherwise. */
export function expand(classes: string, t: Tools): string {
  const out: string[] = []
  for (const tok of classes.split(/\s+/).filter(Boolean)) {
    if (!tok.startsWith('cn-')) out.push(tok)
    else if (REMOVED.has(tok)) continue
    else if (t.rules.has(tok)) out.push(siteOrder(t.rules.get(tok)!))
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
  /** the classes of a part; `nth` picks one where several parts share the data-slot and differ; `when` says which way each ternary of its cn() goes (`{ 'orientation === "horizontal"': true }`) */
  slot(slot: string, nth?: number, when?: Record<string, boolean>): string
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
    slot(slot, nth, when) {
      const s = slotOf(slot, nth)
      if (s.via) throw new Error(`${here}: slot "${slot}" takes the classes of ${s.via}(...): ask for them with cva()`)
      if (!s.conds) return expand(s.classes, t)
      const picked = s.conds.map((p) => {
        if (typeof p === 'string') return p
        const way = when?.[p.test]
        if (way === undefined) throw new Error(`${here}: slot "${slot}": cn() holds a condition (${p.test}): say which way it goes with slot("${slot}", ${nth ?? 'undefined'}, { ${JSON.stringify(p.test)}: true })`)
        return way ? p.yes : p.no
      })
      for (const k of Object.keys(when ?? {})) if (!s.conds.some((p) => typeof p !== 'string' && p.test === k)) throw new Error(`${here}: slot "${slot}" has no condition ${JSON.stringify(k)} (has: ${s.conds.filter((p) => typeof p !== 'string').map((p) => (p as Cond).test).join(', ')})`)
      return expand(picked.join(' '), t)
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
export type Page = (of: (component: string) => Classes, head: string, style: PageStyle, nyOf: (component: string) => Classes) => string
const buttonOf = (of: (c: string) => Classes, variant: string, size: string, label: string) =>
  `<button data-slot="button" class="${of('button').variant(variant, size)}">${label}</button>`

/** `source`: the component whose source the page reads, when the kit block is a part of it or the page's name is not its own (field-text and field-separator are parts of field; attachment-sizes is attachment.tsx). `from`: the first line of the head comment, for a page that is not read from a Base source (typography: the examples' classes, verbatim, in every style). `css`: a file of `reference/shadcn/` added to the theme the page's css is built from. `nyRules`: New York only, the `cn-*` rules of a component new-york-v4 has no file for (the toast): what the page draws for them, with no source behind it. */
export type PageEntry = { note: string; page: Page; flavour?: Partial<Record<PageStyle, Flavour>>; source?: string; from?: string; css?: string; nyRules?: Record<string, string> }
export const PAGES: Record<string, PageEntry> = {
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

Object.assign(PAGES, N5_PAGES) // trace, code-block, questionnaire: gate/pages-n5.ts
Object.assign(PAGES, SIDEBAR_PAGES) // sidebar and sidebar-01, -03, -07: gate/pages-sidebar.ts
Object.assign(PAGES, SCREEN_PAGES) // login-01 to signup-05: gate/pages-screens.ts
Object.assign(PAGES, SMALL_PAGES) // context-menu, resizable, input-otp: gate/pages-small.ts
PAGES.calendar = calendarPage // gate/pages-calendar.ts
PAGES['date-picker'] = datePickerPage // gate/pages-date-picker.ts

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



// ---------- empty, item, collapsible, pagination, button-group (the cells are the new-york pages', in their order) ----------
const ICON = (d: string, cls = '', extra = '') => `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''}${extra}>${d}</svg>`
const MAIL = '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"></path><rect x="2" y="4" width="20" height="16" rx="2"></rect>'
PAGES.empty = {
  note: 'Children of the column, in order: 1 default media with the action; 2 icon media with the action; 3 icon media without the action. The icon is the svg Culm draws for `mail` (1em), `size-6` in the default media.',
  page: (of, head) => {
    const e = of('empty')
    const cell = (variant: 'default' | 'icon', action: boolean) =>
      `    <div data-slot="empty" class="${e.slot('empty')}"><div data-slot="empty-header" class="${e.slot('empty-header')}"><div data-slot="empty-icon" data-variant="${variant}" class="${e.cva('emptyMediaVariants', { variant })}">${ICON(MAIL, variant === 'default' ? 'size-6' : '')}</div><div data-slot="empty-title" class="${e.slot('empty-title')}">No messages</div><div data-slot="empty-description" class="${e.slot('empty-description')}">You have no new messages. Check back later, or send one to get the conversation started.</div></div>${action ? `<div data-slot="empty-content" class="${e.slot('empty-content')}">${buttonOf(of, 'default', 'default', 'Send message')}</div>` : ''}</div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('default', true)}
${cell('icon', true)}
${cell('icon', false)}
  </div>
</main>
`
  },
}

const PHOTO = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iMjAwIiB2aWV3Qm94PSIwIDAgNDAwIDIwMCI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNlMTFkNDgiLz48cmVjdCB4PSIxMDAiIHdpZHRoPSIxMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjMTZhMzRhIi8+PHJlY3QgeD0iMjAwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzI1NjNlYiIvPjxyZWN0IHg9IjMwMCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNlYWIzMDgiLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMDAiIHI9IjYwIiBmaWxsPSIjZmZmZmZmIi8+PC9zdmc+'
const LONG_TITLE = 'A very long project update title that goes on and on until it has to wrap onto a second line'
PAGES.item = {
  note: `The icon is the svg Culm draws for \`mail\` (1em): \`size-5\` in the default media (that variant sets no size), the style's own size in the icon media. The picture is aspect-ratio.html's 400 x 200 SVG data URI. The action is button.html's default variant as a <button>.
     Children of a flex flex-col gap-4 p-6 column, in order: 1 default variant; 2 outline; 3 muted (all at size default with the icon media); 4 outline at size sm; 5 outline with the default media; 6 outline with the image media; 7 the link form (an <a>, outline, no action);
     8 outline at size sm with the image media; 9 outline with a long title (a 92-character one: ItemTitle is \`flex\`, so the clamp of the style's css never applies and the title wraps); 10 outline at size xs with the icon media; 11 outline at size xs with the image media.`,
  page: (of, head) => {
    const i = of('item')
    const media = (variant: string, inner: string) => `<div data-slot="item-media" data-variant="${variant}" class="${i.cva('itemMediaVariants', { variant })}">${inner}</div>`
    const body = (title = 'Project update') => `<div data-slot="item-content" class="${i.slot('item-content')}"><div data-slot="item-title" class="${i.slot('item-title')}">${title}</div><p data-slot="item-description" class="${i.slot('item-description')}">A short note about the project, long enough to take a second line on a narrow screen.</p></div>`
    const cell = (variant: string, size: string, m: string, o: { action?: boolean; tag?: 'div' | 'a'; title?: string } = {}) => {
      const tag = o.tag ?? 'div'
      return `    <${tag}${tag === 'a' ? ' href="#"' : ''} data-slot="item" data-variant="${variant}" data-size="${size}" class="${i.cva('itemVariants', { variant, size })}">${m}${body(o.title)}${o.action === false ? '' : `<div data-slot="item-actions" class="${i.slot('item-actions')}">${buttonOf(of, 'default', 'default', 'Open')}</div>`}</${tag}>`
    }
    const icon = media('icon', ICON(MAIL))
    const image = media('image', `<img alt="Photo" src="${PHOTO}">`)
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('default', 'default', icon)}
${cell('outline', 'default', icon)}
${cell('muted', 'default', icon)}
${cell('outline', 'sm', icon)}
${cell('outline', 'default', media('default', ICON(MAIL, 'size-5')))}
${cell('outline', 'default', image)}
${cell('outline', 'default', icon, { action: false, tag: 'a' })}
${cell('outline', 'sm', image)}
${cell('outline', 'default', icon, { title: LONG_TITLE })}
${cell('outline', 'xs', icon)}
${cell('outline', 'xs', image)}
  </div>
</main>
`
  },
}

PAGES['item-group'] = {
  note: `ItemGroup is \`cn-item-group group/item-group flex w-full flex-col\` (gap-4, gap-2.5 when an item is size sm) and ItemSeparator the Separator with \`cn-item-separator\` (my-2), both from the style's css; the items are item.html's default variant, size default, icon media, with an action.
     Children of a flex flex-col gap-4 p-6 column: 1 a group of three items; 2 the same with a separator between each two; 3 a group of three items at size sm with the outline variant; 4 a group of three whose first title is long; 5 three outline items at size xs (the group's gap is 8 then).`,
  page: (of, head) => {
    const i = of('item')
    const icon = `<div data-slot="item-media" data-variant="icon" class="${i.cva('itemMediaVariants', { variant: 'icon' })}">${ICON(MAIL)}</div>`
    const body = `<div data-slot="item-content" class="${i.slot('item-content')}"><div data-slot="item-title" class="${i.slot('item-title')}">Project update</div><p data-slot="item-description" class="${i.slot('item-description')}">A short note about the project, long enough to take a second line on a narrow screen.</p></div><div data-slot="item-actions" class="${i.slot('item-actions')}">${buttonOf(of, 'default', 'default', 'Open')}</div>`
    const item = (variant: string, size: string, long = false) => `<div data-slot="item" data-variant="${variant}" data-size="${size}" class="${i.cva('itemVariants', { variant, size })}">${icon}${long ? body.replace('>Project update<', `>${LONG_TITLE}<`) : body}</div>`
    const sep = `<div data-slot="item-separator" role="none" data-orientation="horizontal" data-horizontal class="${i.merge(of('separator').slot('separator'), i.expand('cn-item-separator'))}"></div>`
    const group = (items: string[]) => `    <div role="list" data-slot="item-group" class="${i.expand('cn-item-group group/item-group flex w-full flex-col')}">${items.join('')}</div>`
    const three = (variant: string, size: string) => [item(variant, size), item(variant, size), item(variant, size)]
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${group(three('default', 'default'))}
${group([item('default', 'default'), sep, item('default', 'default'), sep, item('default', 'default')])}
${group(three('outline', 'sm'))}
${group([item('default', 'default', true), item('default', 'default'), item('default', 'default')])}
${group(three('outline', 'xs'))}
  </div>
</main>
`
  },
}

PAGES.collapsible = {
  note: `Collapsible, its trigger and its content are Base UI's with a data-slot and no class string, so the classes are the usage's: the docs demo (collapsible-demo.tsx), as collapsible.html draws it, with the style's button for the trigger (a ghost icon Button with className size-8).
     Children of a flex flex-col gap-4 p-6 column: 1 closed; 2 open.`,
  page: (of, head) => {
    const b = of('button')
    const ITEM = 'rounded-md border px-4 py-2 font-mono text-sm'
    const trigger = (id: string, open: boolean) => `<button type="button" aria-controls="${id}" aria-expanded="${open}" data-state="${open ? 'open' : 'closed'}" data-slot="collapsible-trigger" class="${b.merge(b.variant('ghost', 'icon'), 'size-8')}">${ICON('<path d="m7 15 5 5 5-5"></path><path d="m7 9 5-5 5 5"></path>', 'size-4')}<span class="sr-only">Toggle</span></button>`
    const cell = (id: string, open: boolean) =>
      `    <div data-state="${open ? 'open' : 'closed'}" data-slot="collapsible" class="flex w-full max-w-[350px] flex-col gap-2"><div class="flex items-center justify-between gap-4 px-4"><h4 class="text-sm font-semibold">@peduarte starred 3 repositories</h4>${trigger(id, open)}</div><div class="${ITEM}">@radix-ui/primitives</div><div data-state="${open ? 'open' : 'closed'}" id="${id}" data-slot="collapsible-content" class="flex flex-col gap-2"${open ? `><div class="${ITEM}">@radix-ui/colors</div><div class="${ITEM}">@stitches/react</div>` : ' hidden>'}</div></div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('ca', false)}
${cell('cb', true)}
  </div>
</main>
`
  },
}

PAGES.pagination = {
  note: `PaginationLink is a Button drawn through a render prop (an <a>), so its classes are the button's (variant ghost, or outline when active; size icon, or default for Previous and Next) merged with its className (cn-pagination-link, cn-pagination-previous / -next), as cn() merges them; the reader does not follow a render prop, so they are composed here.
     The chevrons and the dots are the svgs Culm draws (1em). Children of a flex flex-col gap-4 p-6 column: 1 Previous, 1, 2 (active), 3, ellipsis, Next; 2 the numbers 1, 2 (active), 3 only.`,
  page: (of, head) => {
    const p = of('pagination')
    const b = of('button')
    const link = (active: boolean, size: string, extra: string, inner: string, attrs = '') =>
      `<li data-slot="pagination-item"><a${attrs}${active ? ' aria-current="page"' : ''} data-slot="pagination-link" data-active="${active}" class="${p.merge(b.variant(active ? 'outline' : 'ghost', size), p.expand(`cn-pagination-link ${extra}`))}" href="#">${inner}</a></li>`
    const num = (n: number, active: boolean) => link(active, 'icon', '', String(n))
    const SM = (word: string, side: 'previous' | 'next') => `<span class="${p.expand(`cn-pagination-${side}-text hidden sm:block`)}">${word}</span>`
    const prev = link(false, 'default', 'cn-pagination-previous', `${ICON('<path d="m15 18-6-6 6-6"></path>', '', ' data-icon="inline-start"')}${SM('Previous', 'previous')}`, ' aria-label="Go to previous page"')
    const next = link(false, 'default', 'cn-pagination-next', `${SM('Next', 'next')}${ICON('<path d="m9 18 6-6-6-6"></path>', '', ' data-icon="inline-end"')}`, ' aria-label="Go to next page"')
    const dots = `<li data-slot="pagination-item"><span aria-hidden="true" data-slot="pagination-ellipsis" class="${p.slot('pagination-ellipsis')}">${ICON('<circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle>')}<span class="sr-only">More pages</span></span></li>`
    const nav = (items: string[]) => `    <nav role="navigation" aria-label="pagination" data-slot="pagination" class="${p.expand('cn-pagination mx-auto flex w-full justify-center')}"><ul data-slot="pagination-content" class="${p.slot('pagination-content')}">${items.join('')}</ul></nav>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${nav([prev, num(1, false), num(2, true), num(3, false), dots, next])}
${nav([num(1, false), num(2, true), num(3, false)])}
  </div>
</main>
`
  },
}

PAGES['button-group'] = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: 1 horizontal, three outline buttons; 2 vertical, the same; 3 horizontal, two secondary buttons with a separator; 4 vertical, the same; 5 horizontal, a ButtonGroupText then an outline button; 6 vertical, the same; 7 horizontal, three default buttons.
     ButtonGroupSeparator is the Separator's string merged with its own (a Separator drawn through the component, so the two strings are merged here as cn() merges them); the Base UI separator carries data-orientation and data-horizontal / data-vertical.`,
  page: (of, head) => {
    const g = of('button-group')
    const b = of('button')
    const btn = (variant: string, label: string) => `<button data-slot="button" class="${b.variant(variant, 'default')}">${label}</button>`
    const sep = (o: 'horizontal' | 'vertical') => `<div data-slot="button-group-separator" data-orientation="${o}" data-${o} role="none" class="${g.merge(of('separator').slot('separator'), g.slot('button-group-separator'))}"></div>`
    const text = `<div data-slot="button-group-text" class="${g.slot('button-group-text')}">Page</div>`
    const group = (o: 'horizontal' | 'vertical', kids: string[]) => `    <div role="group" data-slot="button-group" data-orientation="${o}" class="${g.cva('buttonGroupVariants', { orientation: o })}">${kids.join('')}</div>`
    const three = (v: string) => ['Archive', 'Report', 'Snooze'].map((l) => btn(v, l))
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${group('horizontal', three('outline'))}
${group('vertical', three('outline'))}
${group('horizontal', [btn('secondary', 'Copy'), sep('vertical'), btn('secondary', 'Paste')])}
${group('vertical', [btn('secondary', 'Copy'), sep('horizontal'), btn('secondary', 'Paste')])}
${group('horizontal', [text, btn('outline', 'Next')])}
${group('vertical', [text, btn('outline', 'Next')])}
${group('horizontal', three('default'))}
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


// ---------- the table, and the text parts of a Field (field-text, field-separator): the cells are the new-york pages' (table.html, field-parts.html) ----------
const INVOICES: [string, string, string, string][] = [['INV001', 'Paid', 'Credit Card', '$250.00'], ['INV002', 'Pending', 'PayPal', '$150.00'], ['INV003', 'Unpaid', 'Bank Transfer', '$350.00']]
PAGES.table = {
  note: `table-demo.tsx with its first three invoices (the demo's \`w-[100px]\` on the first head, \`text-right\` on the last head and cell of a row, \`font-medium\` on the first cell).
     Children of the column, in order: 1 header and three rows; 2 the same with a caption and a footer (Total, colSpan 3, and $750.00); 3 the first with its second row data-state="selected". The hover cell of the gate is the second row of child 1.`,
  page: (of, head) => {
    const t = of('table')
    const part = (tag: string, slot: string, inner: string, extra = '', merged?: string) => `<${tag} data-slot="${slot}"${extra} class="${merged ?? t.slot(slot)}">${inner}</${tag}>`
    const row = (inner: string, selected = false) => part('tr', 'table-row', inner, selected ? ' data-state="selected"' : '')
    const th = (words: string, extra = '') => part('th', 'table-head', words, '', extra ? t.merge(t.slot('table-head'), extra) : undefined)
    const td = (words: string, extra = '', attrs = '') => part('td', 'table-cell', words, attrs, extra ? t.merge(t.slot('table-cell'), extra) : undefined)
    const header = part('thead', 'table-header', row(`${th('Invoice', 'w-[100px]')}${th('Status')}${th('Method')}${th('Amount', 'text-right')}`))
    const body = (selected: boolean) =>
      part('tbody', 'table-body', INVOICES.map(([a, b, m, n], i) => row(`${td(a, 'font-medium')}${td(b)}${td(m)}${td(n, 'text-right')}`, selected && i === 1)).join(''))
    const footer = part('tfoot', 'table-footer', row(`${td('Total', '', ' colspan="3"')}${td('$750.00', 'text-right')}`))
    const caption = part('caption', 'table-caption', 'A list of your recent invoices.')
    const table = (inner: string) => part('div', 'table-container', `<table data-slot="table" class="${t.slot('table')}">${inner}</table>`)
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
    ${table(header + body(false))}
    ${table(caption + header + body(false) + footer)}
    ${table(header + body(true))}
  </div>
</main>
`
  },
}


// data-table-demo.tsx with its first five payments, at rest: the toolbar, the table and the footer. The row menus and the Columns menu are closed, so only their triggers are drawn.
const PAYMENTS = [['Success', 'ken99@example.com', '$316.00'], ['Success', 'abe45@example.com', '$242.00'], ['Processing', 'monserrat44@example.com', '$837.00'], ['Success', 'silas22@example.com', '$874.00'], ['Failed', 'carmella@example.com', '$721.00']]
PAGES['data-table'] = {
  source: 'table',
  note: `data-table-demo.tsx at rest, its menus closed. New York's row trigger is \`h-8 w-8 p-0\`; nova's and rhea's demo draws the icon-xs button. Child 1 of the column: the whole demo (toolbar, table of five rows, footer).`,
  page: (of, head, style) => {
    const t = of('table')
    const b = of('button')
    const k = of('checkbox')
    const icon = (body: string, name: string, extra = '') => `<svg ${LUCIDE} class="lucide lucide-${name}"${extra}>${body}</svg>`
    const button = (variant: string, size: string, inner: string, extra = '', attrs = '') => `<button data-slot="button"${attrs} class="${extra ? b.merge(b.variant(variant, size), extra) : b.variant(variant, size)}">${inner}</button>`
    const part = (tag: string, slot: string, inner: string, extra = '', attrs = '') => `<${tag} data-slot="${slot}"${attrs} class="${extra ? t.merge(t.slot(slot), extra) : t.slot(slot)}">${inner}</${tag}>`
    const tick = (label: string) => `<button type="button" role="checkbox" data-slot="checkbox"${tickAttrs(false)} data-state="unchecked" aria-label="${label}" class="${k.slot('checkbox')}"></button>`
    const row = (inner: string) => part('tr', 'table-row', inner)
    const th = (inner: string) => part('th', 'table-head', inner)
    const td = (inner: string, extra = '') => part('td', 'table-cell', inner, extra)
    const sort = button('ghost', 'default', `Email${icon('<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>', 'arrow-up-down', ' data-icon="inline-end"')}`)
    const more = icon('<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>', 'ellipsis')
    const trigger = style === 'new-york' ? button('ghost', 'default', more, 'h-8 w-8 p-0') : button('ghost', 'icon-xs', more)
    const header = part('thead', 'table-header', row(`${th(tick('Select all'))}${th('Status')}${th(sort)}${th('<div class="text-right">Amount</div>')}${th('')}`))
    const body = part('tbody', 'table-body', PAYMENTS.map(([status, email, amount]) => row(`${td(tick('Select row'))}${td(`<div class="capitalize">${status}</div>`)}${td(`<div class="lowercase">${email}</div>`)}${td(`<div class="text-right font-medium">${amount}</div>`)}${td(trigger)}`)).join(''))
    const table = part('div', 'table-container', `<table data-slot="table" class="${t.slot('table')}">${header + body}</table>`)
    const input = `<input data-slot="input" type="search" placeholder="Filter emails..." class="${of('input').merge(of('input').slot('input'), 'max-w-sm')}">`
    const columns = button('outline', 'default', `Columns ${icon('<path d="m6 9 6 6 6-6"/>', 'chevron-down', ' data-icon="inline-end"')}`, 'ml-auto')
    const pager = (words: string) => button('outline', 'sm', words, '', ' disabled')
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
    <div class="w-full"><div class="flex items-center py-4">${input}${columns}</div><div class="overflow-hidden rounded-md border">${table}</div><div class="flex items-center justify-end space-x-2 py-4"><div class="flex-1 text-sm text-muted-foreground">0 of 5 row(s) selected.</div><div class="space-x-2">${pager('Previous')}${pager('Next')}</div></div></div>
  </div>
</main>
`
  },
}

// The group chat preview of shadcn's message-scroller docs at rest (its markup read from the live page 2026-12-28): a card with a header, a transcript and a footer, and the line under it.
PAGES['message-scroller'] = {
  note: `The docs' group-chat preview at rest, three messages. The bubble's [button,a]: classes match nothing on a div and are left out. Child 1 of the column: the card (384 x 560) and the line under it. The primitive's spacer and hidden jump button are not drawn.`,
  page: (of, head, style) => {
    const card = of('card')
    const b = of('button')
    const m = of('message')
    const bubble = of('bubble')
    const part = (c: Classes, slot: string, inner: string, extra = '', attrs = '') => `<div data-slot="${slot}"${attrs}${c.attrs(slot)} class="${extra ? c.merge(c.slot(slot), extra) : c.slot(slot)}">${inner}</div>`
    const say = (align: 'start' | 'end', variant: string, words: string, name = '') =>
      '<div class="min-w-0 shrink-0">' + part(m, 'message', part(m, 'message-content', `${name ? part(m, 'message-header', name) : ''}<div data-slot="bubble" data-variant="${variant}" data-align="start" class="${bubble.cva('bubbleVariants', { variant })}">${part(bubble, 'bubble-content', words).replace(/ \[button(,a)?\]:[^ "]+/g, '')}</div>`), '', ` data-align="${align}"`) + '</div>'
    const reload = `<button type="button" data-slot="button" disabled aria-label="Reset conversation" class="${b.merge(b.variant('outline', 'icon-sm'), 'size-8')}"><svg ${LUCIDE} class="lucide lucide-rotate-cw"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg></button>`
    const header = part(card, 'card-header', `${part(card, 'card-title', 'Group Chat')}${part(card, 'card-description', 'A group chat with several participants and an assistant. The Marker is marked as a turn.')}${part(card, 'card-action', reload)}`, 'gap-1 border-b')
    const messages = say('end', 'muted', '@mary, the astrophage line keeps matching Venus energy output. Can you check my math?') + say('start', 'ghost', 'Yes. Confirmed. The curve points to a microorganism harvesting stellar energy and breeding near carbon dioxide. If @rocky agrees, this is the clue we need.', 'Mary (Agent)') + say('end', 'muted', 'ping @rocky')
    // the primitive's own parts have no style rules (their cn-* names are hooks): the class strings of bases/base/ui/message-scroller.tsx
    const scroller = `<div class="relative flex size-full min-h-0 flex-col overflow-hidden"><div class="size-full min-h-0 min-w-0 overflow-y-auto"><div class="flex h-max min-h-full flex-col gap-8 ${style === 'new-york' ? 'p-6' : style === 'nova' ? 'p-4' : 'p-5'}">${messages}</div></div></div>`
    const footer = part(card, 'card-footer', `<button type="button" data-slot="button" class="${b.merge(b.variant('secondary', 'default'), 'w-full')}">Add Rocky</button><p class="text-xs text-muted-foreground">This will create a marker and make it the anchor</p>`, 'flex-col gap-2 border-t')
    const body = part(card, 'card', `${header}${part(card, 'card-content', scroller, 'min-h-0 flex-1 p-0')}${footer}`, 'mx-auto h-140 w-full max-w-sm gap-0', ' data-size="default"')
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <div class="flex w-96 max-w-full flex-col gap-4">${body}<p class="px-0.5 text-center text-xs text-balance text-muted-foreground">When a user joins, a marker is created. scrollAnchor on the marker marks it as the next turn</p></div>
  </div>
</main>
`
  },
}

const SEP = (of: (c: string) => Classes, f: Classes, content: boolean) => {
  // FieldSeparator: the Separator inside it takes `absolute inset-0 top-1/2` over its own classes (separator.tsx, Base UI: data-horizontal)
  const line = `<div data-slot="separator" role="none" data-orientation="horizontal" data-horizontal class="${f.merge(of('separator').slot('separator'), 'absolute inset-0 top-1/2')}"></div>`
  const label = content ? `<span class="${f.slot('field-separator-content')}" data-slot="field-separator-content">Or continue with</span>` : ''
  return `<div data-slot="field-separator" data-content="${content}" class="${f.slot('field-separator')}">${line}${label}</div>`
}
PAGES['field-text'] = {
  source: 'field',
  note: `The text parts of field.tsx, each in a flex-col wrapper with what the part's margin reads from its siblings (the legend's mb, the description's -mt-1.5 after a legend and -mt-1 as the second to last child).
     Children of the column: 1 a legend (variant legend) and a title; 2 a legend (variant label) and a title; 3 a title; 4 a description; 5 a legend and a description; 6 a description and a title; 7 a FieldError. Two parts share data-slot="field-label": FieldLabel, then FieldTitle (the second).`,
  page: (of, head) => {
    const f = of('field')
    const legend = (variant: string) => `<legend data-slot="field-legend" data-variant="${variant}" class="${f.slot('field-legend')}">Address</legend>`
    const title = (words: string) => `<div data-slot="field-label" class="${f.slot('field-label', 1)}">${words}</div>`
    const description = `<p data-slot="field-description" class="${f.slot('field-description')}">Choose how we reach you.</p>`
    const wrap = (...parts: string[]) => `    <div class="flex flex-col">${parts.join('')}</div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${wrap(legend('legend'), title('Street'))}
${wrap(legend('label'), title('Street'))}
${wrap(title('Notifications'))}
${wrap(description)}
${wrap(legend('legend'), description)}
${wrap(description, title('Notifications'))}
    <div role="alert" data-slot="field-error" class="${f.slot('field-error')}">Name is required.</div>
  </div>
</main>
`
  },
}
PAGES['field-separator'] = {
  source: 'field',
  note: `FieldSeparator of field.tsx (with its Separator) between two titles in a FieldGroup, whose gap is the style's (the separator pulls 8 px off each neighbour's gap).
     Children of the column: 1 a group with a plain separator; 2 a group with a separator holding "Or continue with". Two parts share data-slot="field-label": FieldLabel, then FieldTitle (the second).`,
  page: (of, head) => {
    const f = of('field')
    const title = (words: string) => `<div data-slot="field-label" class="${f.slot('field-label', 1)}">${words}</div>`
    const group = (content: boolean) => `    <div data-slot="field-group" class="${f.slot('field-group')}">${title('First')}${SEP(of, f, content)}${title('Second')}</div>`
    return `${head}
<main>
  <div class="flex flex-col gap-6 p-6">
${group(false)}
${group(true)}
  </div>
</main>
`
  },
}


// ---------- typography: the examples' classes, verbatim in every style ----------
// apps/v4/registry/new-york-v4/examples/typography-*.tsx is the only place shadcn's typography lives (the docs of the Base, Radix and Aria flavours preview the same examples under base-nova, radix-nova, aria-nova, and `__index__.tsx` lists them under new-york-v4 only):
// no `cn-*` name, no style rule rewrites them, so a style's page is New York's page. The cells are New York's four pages.
const TYPOGRAPHY_NOTE = 'The same cells as the new-york page of this name (the examples have no cn-* name: no style rewrites their classes).'
for (const name of ['typography', 'typography-body', 'typography-text', 'typography-run'])
  PAGES[name] = {
    from: `shadcn-ui/ui apps/v4/registry/new-york-v4/examples/typography-*.tsx at ${PIN}: the class strings of the examples, verbatim, copied from gate/reference/shadcn/${name}.html (the one place they live).`,
    note: TYPOGRAPHY_NOTE,
    page: (_of, head) => `${head}\n${readFileSync(join(REFERENCE, 'shadcn', `${name}.html`), 'utf8').replace(/^<!--[\s\S]*?-->\n/, '')}`,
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

// ---------- the input group (the cells are the new-york pages': input-group.html and input-group-blocks.html) ----------
const SEARCH = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
/** The parts of an input group, read from input-group.tsx and the Input, Textarea and Button it draws. */
const groupParts = (of: (c: string) => Classes) => {
  const g = of('input-group')
  const addons = g.cva('inputGroupAddonVariants', { align: 'inline-start' }) // read once: the cva refuses a name it does not hold
  void addons
  return {
    group: (attrs = '') => `<div data-slot="input-group" role="group"${attrs} class="${g.slot('input-group')}">`,
    addon: (align: string, inner: string) => `<div role="group" data-slot="input-group-addon" data-align="${align}" class="${g.cva('inputGroupAddonVariants', { align })}">${inner}</div>`,
    text: (words: string) => `<span class="${g.expand('cn-input-group-text flex items-center [&_svg]:pointer-events-none')}">${words}</span>`,
    input: (attrs = '') => `<input data-slot="input-group-control" type="text"${attrs} class="${g.merge(of('input').slot('input'), g.expand('cn-input-group-input flex-1'))}">`,
    textarea: (attrs = '') => `<textarea data-slot="input-group-control"${attrs} class="${g.merge(of('textarea').slot('textarea'), g.expand('cn-input-group-textarea flex-1 resize-none'))}"></textarea>`,
    // InputGroupButton passes variant ghost and size xs to the group's own cva and leaves Button's size at its default: the button's default-size classes sit under the group's
    button: (words: string) => `<button type="button" data-slot="button" data-size="xs" class="${g.merge(of('button').variant('ghost', 'default'), g.cva('inputGroupButtonVariants', { size: 'xs' }))}">${words}</button>`,
  }
}
PAGES['input-group'] = {
  note: `Children of the column: 1 an addon at the start ("https://") and an input, 2 an input and a button in an addon at the end, 3 the first with a disabled input (the group's data-disabled), 4 the first with aria-invalid on the input. The inputs hold no text and no placeholder.
     InputGroupInput is Input with the group's classes merged over input.html's; InputGroupButton is Button (ghost, default size) with the group's cva (size xs) merged over it, as in the source.`,
  page: (of, head) => {
    const p = groupParts(of)
    const cell = (groupAttrs: string, inputAttrs: string, align: 'inline-start' | 'inline-end') =>
      `    ${p.group(groupAttrs)}
      ${p.input(inputAttrs)}
      ${p.addon(align, align === 'inline-start' ? p.text('https://') : p.button('Search'))}
    </div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('', '', 'inline-start')}
${cell('', '', 'inline-end')}
${cell(' data-disabled="true"', ' disabled', 'inline-start')}
${cell('', ' aria-invalid="true"', 'inline-start')}
  </div>
</main>
`
  },
}
PAGES['input-group-blocks'] = {
  note: `The compositions input-group.html does not hold; the input comes first in the DOM and \`order-first\` or \`order-last\` puts the addon before or after it, as in the source.
     Children of the column: 1 a block-start addon ("Full name") over an input, 2 an input over a block-end addon ("120 characters left"), 3 a group holding a textarea, 4 an inline-start addon holding a lucide search icon (16 px), and an input. The inputs have the placeholders the Culm looks carry.`,
  page: (of, head) => {
    const p = groupParts(of)
    const g = of('input-group')
    const icon = `${SEARCH} class="${g.expand('cn-input-group-text')} size-4"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
    ${p.group()}
      ${p.input(' placeholder="John Doe"')}
      ${p.addon('block-start', p.text('Full name'))}
    </div>
    ${p.group()}
      ${p.input(' placeholder="Enter your message"')}
      ${p.addon('block-end', p.text('120 characters left'))}
    </div>
    ${p.group()}
      ${p.textarea(' placeholder="Message"')}
    </div>
    ${p.group()}
      ${p.input(' placeholder="Search..."')}
      ${p.addon('inline-start', icon)}
    </div>
  </div>
</main>
`
  },
}

// ---------- the dialog and the alert dialog (the cells are the new-york pages': dialog.html, dialog-open.html, ...) ----------
// An open dialog is static markup (R7): the trigger in the column, then the overlay and the content after the page, as Base UI renders them in a portal, with data-open. The overlay and the content sit at the cells' indent, so the motion sheet reads their animate-in classes.
// Base UI's close X is the ghost icon-sm Button with `cn-dialog-close` merged over it; the footer's Close (showCloseButton) is the outline Button.
const X = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>'
const BELL = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>'
const trigger = (of: (c: string) => Classes, slot: string, label: string) =>
  `    <button type="button" aria-haspopup="dialog" aria-expanded="true" aria-controls="content" data-open data-slot="${slot}" class="${of('button').variant('outline', 'default')}">${label}</button>`
const dialogPage = (opts: { form?: boolean; x?: boolean; footerClose?: boolean }): Page => (of, head) => {
  const d = of('dialog')
  const f = of('field')
  const field = (id: string, label: string) =>
    `<div role="group" data-slot="field" data-orientation="vertical" class="${f.cva('fieldVariants', { orientation: 'vertical' })}"><label data-slot="label" for="${id}" class="${f.merge(of('label').slot('label'), f.slot('field-label', 0))}">${label}</label><input data-slot="input" id="${id}" name="${id}" value="${label === 'Name' ? 'Pedro Duarte' : '@peduarte'}" class="${of('input').slot('input')}"></div>`
  const body = opts.form ? `<div data-slot="field-group" class="${f.slot('field-group')}">${field('name-1', 'Name')}${field('username-1', 'Username')}</div>` : ''
  const close = `<button type="button" data-slot="dialog-close" class="${d.merge(of('button').variant('ghost', 'icon-sm'), d.expand('cn-dialog-close'))}">${X}<span class="sr-only">Close</span></button>`
  const footer = `<div data-slot="dialog-footer" class="${d.slot('dialog-footer')}"><button type="button" data-slot="dialog-close" class="${of('button').variant('outline', 'default')}">Cancel</button><button type="button" data-slot="dialog-save" class="${of('button').variant('default', 'default')}">Save changes</button>${opts.footerClose ? `<button type="button" data-slot="button" class="${of('button').variant('outline', 'default')}">Close</button>` : ''}</div>`
  return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${trigger(of, 'dialog-trigger', 'Open Dialog')}
  </div>
</main>
    <div data-open data-slot="dialog-overlay" class="${d.slot('dialog-overlay')}" style="pointer-events: auto;" aria-hidden="true"></div>
    <div role="dialog" id="content" aria-describedby="desc" aria-labelledby="title" data-open data-slot="dialog-content" class="${d.slot('dialog-content')}" tabindex="-1" style="pointer-events: auto;"><div data-slot="dialog-header" class="${d.slot('dialog-header')}"><h2 id="title" data-slot="dialog-title" class="${d.slot('dialog-title')}">Edit profile</h2><p id="desc" data-slot="dialog-description" class="${d.slot('dialog-description')}">Make changes to your profile here. Click save when you're done.</p></div>${body}${footer}${opts.x === false ? '' : close}</div>
`
}
PAGES.dialog = {
  note: `DialogTrigger (the outline button, Open Dialog) alone: the closed dialog. Children of the column: 1 the trigger. The open pages are dialog-open.html (the content with its header, footer of Cancel and Save changes, and the close X), dialog-form-open.html (a FieldGroup of Name and Username between the header and the footer), dialog-no-x-open.html (showCloseButton false), dialog-footer-close-open.html (DialogFooter's showCloseButton: a third, outline button). Open: the trigger under the overlay, the overlay, the content.`,
  page: (of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${trigger(of, 'dialog-trigger', 'Open Dialog').replace(' aria-expanded="true"', ' aria-expanded="false"').replace(' data-open', '')}
  </div>
</main>
`,
}
for (const [name, opts, what] of [
  ['dialog-open', {}, 'the open dialog'],
  ['dialog-form-open', { form: true }, 'the open dialog with a FieldGroup of two Fields (FieldLabel and Input) between the header and the footer'],
  ['dialog-no-x-open', { x: false }, 'the open dialog without the close X (showCloseButton false)'],
  ['dialog-footer-close-open', { footerClose: true }, "the open dialog with DialogFooter's showCloseButton (a third, outline button after Save changes)"],
] as const)
  PAGES[name] = { note: `${what}: the trigger under the overlay, then the overlay, then the content (R7: static markup with data-open, the end state of the animation). Overlay and content are cells of this page for the motion sheet.`, page: dialogPage(opts) }

const alertPage = (opts: { size?: 'sm'; media?: boolean }): Page => (of, head) => {
  const a = of('alert-dialog')
  const media = opts.media ? `<div data-slot="alert-dialog-media" class="${a.slot('alert-dialog-media')}">${BELL}</div>` : ''
  return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${trigger(of, 'alert-dialog-trigger', 'Show Dialog')}
  </div>
</main>
    <div data-open data-slot="alert-dialog-overlay" class="${a.slot('alert-dialog-overlay')}" style="pointer-events: auto;" aria-hidden="true"></div>
    <div role="alertdialog" id="content" aria-describedby="desc" aria-labelledby="title" data-open data-slot="alert-dialog-content" data-size="${opts.size ?? 'default'}" class="${a.slot('alert-dialog-content')}" tabindex="-1" style="pointer-events: auto;"><div data-slot="alert-dialog-header" class="${a.slot('alert-dialog-header')}">${media}<h2 id="title" data-slot="alert-dialog-title" class="${a.slot('alert-dialog-title')}">Are you absolutely sure?</h2><p id="desc" data-slot="alert-dialog-description" class="${a.slot('alert-dialog-description')}">This action cannot be undone. This will permanently delete your account and remove your data from our servers.</p></div><div data-slot="alert-dialog-footer" class="${a.slot('alert-dialog-footer')}"><button type="button" data-slot="alert-dialog-cancel" class="${of('button').variant('outline', 'default')}">Cancel</button><button type="button" data-slot="alert-dialog-action" class="${of('button').variant('default', 'default')}">Continue</button></div></div>
`
}
PAGES['alert-dialog'] = {
  note: `AlertDialogTrigger (the outline button, Show Dialog) alone: the closed dialog. The open pages are alert-dialog-open.html (size default), alert-dialog-media-open.html (an AlertDialogMedia with the bell), alert-dialog-sm-open.html (size sm) and alert-dialog-sm-media-open.html. AlertDialogCancel and AlertDialogAction are Button (button.html's outline and default strings; the cn-alert-dialog-cancel and -action hooks have no rule in any style). Open: the trigger under the overlay, the overlay, the content.`,
  page: (of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${trigger(of, 'alert-dialog-trigger', 'Show Dialog').replace(' aria-expanded="true"', ' aria-expanded="false"').replace(' data-open', '')}
  </div>
</main>
`,
}
for (const [name, opts, what] of [
  ['alert-dialog-open', {}, 'the open alert dialog, size default'],
  ['alert-dialog-media-open', { media: true }, 'the open alert dialog with an AlertDialogMedia (the bell)'],
  ['alert-dialog-sm-open', { size: 'sm' }, 'the open alert dialog, size sm'],
  ['alert-dialog-sm-media-open', { size: 'sm', media: true }, 'the open alert dialog, size sm, with an AlertDialogMedia'],
] as const)
  PAGES[name] = { note: `${what}: the trigger under the overlay, then the overlay, then the content (R7: static markup with data-open). Overlay and content are cells of this page for the motion sheet.`, page: alertPage(opts) }

// ---------- the form: shadcn's form.tsx is react-hook-form's context with no class of its own, so the page is what a failed field of a form shows ----------
PAGES.form = {
  note: `An invalid Field (data-invalid="true", the input aria-invalid) with its FieldLabel, the input of input.html and a FieldError, the strings of field.html and field-layout.html. This is what a form field shows when it fails: the Field's own gap sits between the label, the control and the error.
     Children of the column: 1 the invalid Field with its error.`,
  page: (of, head) => {
    const f = of('field')
    const label = f.merge(of('label').slot('label'), f.slot('field-label', 0))
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
    <div role="group" data-slot="field" data-orientation="vertical" data-invalid="true" class="${f.cva('fieldVariants', { orientation: 'vertical' })}">
      <label data-slot="field-label" for="f1" class="${label}">Email</label>
      <input id="f1" data-slot="input" type="email" aria-invalid="true" class="${of('input').slot('input')}">
      <div role="alert" data-slot="field-error" class="${f.slot('field-error')}">Please enter a valid email address.</div>
    </div>
  </div>
</main>
`
  },
}

// ---------- the Field's containers (the cells are the new-york pages' field-parts.html and field-orientations.html) ----------
/** The parts of field.tsx the layout pages draw. FieldLabel and FieldTitle share data-slot="field-label": FieldTitle is the second. */
const fieldParts = (of: (c: string) => Classes) => {
  const f = of('field')
  const title = (words: string) => `<div data-slot="field-label" class="${f.slot('field-label', 1)}">${words}</div>`
  const description = (words: string) => `<p data-slot="field-description" class="${f.slot('field-description')}">${words}</p>`
  const group = (inner: string, attrs = '') => `<div data-slot="field-group"${attrs} class="${f.slot('field-group')}">${inner}</div>`
  const button = buttonOf(of, 'default', 'default', 'Save')
  return { f, title, description, group, button }
}
PAGES['field-layout'] = {
  note: `FieldSet, FieldLegend, FieldGroup, FieldContent, FieldTitle, FieldDescription, FieldSeparator (with its Separator) and FieldError, class strings as cn() leaves them (no className is passed; the Separator's string is separator.html's plus FieldSeparator's \`absolute inset-0 top-1/2\`).
     Children of the column (gap-6 so the page fits the 900 px the gate shoots in): 1 a FieldSet (legend variant, description, a group of two titles); 2 a FieldSet (label variant, no description); 3 a FieldGroup of three titles; 4 a FieldContent (title, description); 5 a group with a FieldSeparator between two titles; 6 the same with content ("Or continue with"); 7 a FieldError; 8 a FieldError with two messages (the \`errors\` list).`,
  page: (of, head) => {
    const { f, title, description, group } = fieldParts(of)
    const set = (variant: string, inner: string) =>
      `    <fieldset data-slot="field-set" class="${f.slot('field-set')}"><legend data-slot="field-legend" data-variant="${variant}" class="${f.slot('field-legend')}">Address</legend>${inner}</fieldset>`
    const sep = (content: string) =>
      `<div data-slot="field-separator" data-content="${!!content}" class="${f.slot('field-separator')}"><div data-slot="separator" role="none" data-orientation="horizontal" data-horizontal class="${f.merge(of('separator').slot('separator'), 'absolute inset-0 top-1/2')}"></div>${content ? `<span class="${f.slot('field-separator-content')}" data-slot="field-separator-content">${content}</span>` : ''}</div>`
    const error = (inner: string) => `    <div role="alert" data-slot="field-error" class="${f.slot('field-error')}">${inner}</div>`
    return `${head}
<main>
  <div class="flex flex-col gap-6 p-6">
${set('legend', `${description('Where we send it.')}${group(title('Street') + title('City'))}`)}
${set('label', group(title('Street') + title('City')))}
    ${group(title('First') + title('Second') + title('Third'))}
    <div data-slot="field-content" class="${f.slot('field-content')}">${title('Notifications')}${description('Choose how we reach you.')}</div>
    ${group(title('First') + sep('') + title('Second'))}
    ${group(title('First') + sep('Or continue with') + title('Second'))}
${error('Name is required.')}
${error('<ul class="ml-4 flex list-disc flex-col gap-1"><li>Name is required.</li><li>Name is too short.</li></ul>')}
  </div>
</main>
`
  },
}
PAGES['field-layout-orientations'] = {
  note: `Field with its three orientations (the cva output for each) and FieldContent, FieldTitle, FieldDescription inside, in FieldGroups, class strings as cn() leaves them. The button is button.html's default variant at its default size.
     Children of the column: 1 a Field vertical; 2 a Field horizontal (a FieldContent and the button); 3 a Field responsive in a FieldGroup (the group is the @container, 1232 px wide at 1280); 4 the same in a group capped at 400 px, under the 448 px of @md.`,
  page: (of, head) => {
    const { f, title, description, group, button } = fieldParts(of)
    const content = `<div data-slot="field-content" class="${f.slot('field-content')}">${title('Notifications')}${description('Choose how we reach you.')}</div>`
    const field = (orientation: string, inner: string) => `<div role="group" data-slot="field" data-orientation="${orientation}" class="${f.cva('fieldVariants', { orientation })}">${inner}</div>`
    return `${head}
<main>
  <div class="flex flex-col gap-8 p-6">
    ${field('vertical', title('Notifications') + description('Choose how we reach you.'))}
    ${field('horizontal', content + button)}
    ${group(field('responsive', content + button))}
    ${group(field('responsive', content + button), ' style="max-width:400px"')}
  </div>
</main>
`
  },
}
// ---------- the toggle (the cells are the new-york page's: gate/reference/shadcn/toggle.html) ----------
const lucide = (inner: string) => `<svg ${LUCIDE} class="lucide" aria-hidden="true">${inner}</svg>`
const TOGGLE_ICONS: Record<string, string> = {
  italic: lucide('<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>'),
  bold: lucide('<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>'),
  underline: lucide('<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>'),
  // the docs' toggle example fills its bookmark when pressed; its class reads data-state, which Base UI's toggle does not set, so the page uses the aria-pressed form, which it does
  'bookmark-fill': `<svg ${LUCIDE} class="lucide group-aria-pressed/toggle:fill-accent-foreground" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
}
/** The eleven cells of toggle.html: [variant, size, pressed, icon, text, disabled, aria-label]. */
export const TOGGLE_CELLS: [string, string, boolean, string, string, boolean, string][] = [
  ['default', 'default', false, 'italic', 'Italic', false, ''],
  ['default', 'default', true, 'italic', 'Italic', false, ''],
  ['outline', 'default', false, 'bold', 'Bold', false, ''],
  ['outline', 'default', true, 'bold', 'Bold', false, ''],
  ['outline', 'sm', false, '', 'Small', false, ''],
  ['outline', 'default', false, '', 'Default', false, ''],
  ['outline', 'lg', false, '', 'Large', false, ''],
  ['outline', 'default', false, 'underline', '', false, 'Toggle underline'],
  ['default', 'default', false, '', 'Disabled', true, ''],
  ['outline', 'default', false, '', 'Disabled', true, ''],
  ['outline', 'sm', true, 'bookmark-fill', 'Bookmark', false, ''],
]
PAGES.toggle = {
  note: `The markup is Base UI's toggle: aria-pressed and data-pressed on a pressed toggle, disabled and data-disabled when disabled. The icons are lucide's own markup, sized by the style's [&_svg:not([class*='size-'])]:size-4.
     Children of the column: 1 default with an icon, off; 2 the same, on; 3 outline with an icon, off; 4 the same, on; 5 outline sm, text; 6 outline default, text; 7 outline lg, text; 8 outline, icon only; 9 default disabled; 10 outline disabled; 11 outline sm, pressed, a bookmark that fills when pressed, with the word Bookmark.`,
  page: (of, head) => {
    const t = of('toggle')
    const cell = ([variant, size, on, icon, text, disabled, label]: (typeof TOGGLE_CELLS)[number]) =>
      `    <button type="button"${label ? ` aria-label="${label}"` : ''} aria-pressed="${on}"${on ? ' data-pressed' : ''}${disabled ? ' disabled data-disabled=""' : ''} data-slot="toggle" class="${t.cva('toggleVariants', { variant, size })}">${icon ? TOGGLE_ICONS[icon] : ''}${text}</button>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${TOGGLE_CELLS.map(cell).join('\n')}
  </div>
</main>
`
  },
}

// ---------- tabs (the cells are the new-york page's: gate/reference/shadcn/tabs.html) ----------
const TABS_TEXT = [['Account', 'Make changes to your account here.'], ['Password', 'Change your password here.'], ['Team', 'Invite the people you work with.']]
const TABS_ICON_TEXT = [['Preview', 'Preview what you have made here.'], ['Code', 'The code of what you have made is here.']]
const TABS_DISABLED_TEXT = [['Home', 'Make changes to your account here.'], ['Disabled', '']]
const TABS_ICONS = [lucide('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4"/><path d="M2 8h20"/><path d="M6 4v4"/>'), lucide('<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>')]
PAGES.tabs = {
  note: `The markup is Base UI's tabs: the selected tab carries data-active and aria-selected, and the root and list data-horizontal or data-vertical (the shadcn classes read group-data-vertical/tabs and data-horizontal: Base UI sets them from its orientation). Only the selected panel is in the page.
     Children of the column: 1 default list, three tabs, the first selected; 2 the line variant; 3 vertical; 4 vertical with the line variant; 5 the default list of two tabs, Preview and Code, each with an icon (the docs' tabs-icons); 6 the default list of Home and a disabled tab (Base UI's disabled and data-disabled), with the first panel (the docs' tabs-disabled draws the list alone).`,
  page: (of, head) => {
    const t = of('tabs')
    const cell = (variant: string, orientation: string, icons: boolean, TEXT = icons ? TABS_ICON_TEXT : TABS_TEXT, disabledAt = -1) =>
      `    <div data-slot="tabs" data-orientation="${orientation}" data-${orientation} class="${t.slot('tabs')}">
      <div role="tablist" aria-orientation="${orientation}" data-slot="tabs-list" data-variant="${variant}" data-${orientation} class="${t.cva('tabsListVariants', { variant })}">
${TEXT.map(([l], i) => `        <button type="button" role="tab"${i === disabledAt ? ' disabled data-disabled' : ''} aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"${i === 0 ? ' data-active' : ''} data-slot="tabs-trigger" class="${t.slot('tabs-trigger')}">${icons && i < 2 ? TABS_ICONS[i] : ''}${l}</button>`).join('\n')}
      </div>
      <div role="tabpanel" data-active data-slot="tabs-content" class="${t.slot('tabs-content')}"><p>${TEXT[0][1]}</p></div>
    </div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${[cell('default', 'horizontal', false), cell('line', 'horizontal', false), cell('default', 'vertical', false), cell('line', 'vertical', false), cell('default', 'horizontal', true), cell('default', 'horizontal', false, TABS_DISABLED_TEXT, 1)].join('\n')}
  </div>
</main>
`
  },
}

// ---------- toggle-group (the cells are the new-york page's: gate/reference/shadcn/toggle-group.html) ----------
/** The seven cells of toggle-group.html: [variant, size, spacing, disabled, text]. */
const GROUP_CELLS: [string, string, number, boolean, boolean | 'both', ('horizontal' | 'vertical')?][] = [['outline', 'default', 0, false, false], ['default', 'default', 0, false, false], ['default', 'sm', 0, false, false], ['default', 'lg', 0, false, false], ['outline', 'sm', 2, false, false], ['default', 'default', 0, true, false], ['outline', 'sm', 0, false, true], ['outline', 'sm', 0, false, 'both'], ['outline', 'sm', 0, false, false, 'vertical']]
// ToggleGroupItem's own classes (the string before toggleVariants in its cn()), copied from bases/base/ui/toggle-group.tsx
const GROUP_ITEM = 'cn-toggle-group-item shrink-0 focus:z-10 focus-visible:z-10 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t'
PAGES['toggle-group'] = {
  note: `The markup is Base UI's toggle group: data-horizontal on the group, aria-pressed on an item. The group's \`style="--gap:N"\` is the component's own (gap-[--spacing(var(--gap))] is N x 4 px). Every cell sets its spacing, as the new-york page does (Base's default is 2, new-york's 0).
     Children of the column: 1 outline, spacing 0; 2 default variant; 3 default, size sm; 4 default, size lg; 5 outline, size sm, spacing 2; 6 default, disabled; 7 outline, size sm, spacing 0, with the words Top, Bottom and Left; 8 the same with an icon before each word; 9 outline, size sm, vertical (data-vertical), the three icons.`,
  page: (of, head) => {
    const g = of('toggle-group')
    const t = of('toggle')
    const cell = ([variant, size, spacing, disabled, text, orientation = 'horizontal']: (typeof GROUP_CELLS)[number]) =>
      `    <div data-slot="toggle-group" role="group" data-variant="${variant}" data-size="${size}" data-spacing="${spacing}" data-orientation="${orientation}" data-${orientation} style="--gap:${spacing}" class="${g.slot('toggle-group')}"${disabled ? ' data-disabled=""' : ''}>
${['bold', 'italic', 'underline'].map((n, i) => `      <button type="button" aria-label="Toggle ${n}" aria-pressed="false"${disabled ? ' disabled data-disabled=""' : ''} data-slot="toggle-group-item" data-variant="${variant}" data-size="${size}" data-spacing="${spacing}" class="${g.merge(g.expand(GROUP_ITEM), t.cva('toggleVariants', { variant, size }))}">${text === 'both' ? TOGGLE_ICONS[n] + ['Top', 'Bottom', 'Left'][i] : text ? ['Top', 'Bottom', 'Left'][i] : TOGGLE_ICONS[n]}</button>`).join('\n')}
    </div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${GROUP_CELLS.map(cell).join('\n')}
  </div>
</main>
`
  },
}

// ---------- the tick controls and the slider (Base UI: data-checked / data-unchecked, role=checkbox on a button; the cells are the new-york pages') ----------
const CHECK = `<svg ${LUCIDE} class="lucide lucide-check"><path d="M20 6 9 17l-5-5"/></svg>`
/** The state attributes of a Base UI tick control: `checked` writes aria-checked and data-checked (data-unchecked otherwise), a disabled one `disabled data-disabled`, an invalid one aria-invalid. */
const tickAttrs = (checked: boolean, disabled = false, invalid = false) =>
  ` aria-checked="${checked}" data-${checked ? 'checked' : 'unchecked'}=""${disabled ? ' disabled data-disabled=""' : ''}${invalid ? ' aria-invalid="true"' : ''}`
const TICK_PAGE = `<main>
  <div class="flex flex-col items-start gap-4 p-6">`
PAGES.checkbox = {
  note: 'Base UI renders the root as a <button role="checkbox"> with data-checked or data-unchecked, and the checked one holds the indicator span and the check. Hidden form inputs are left out.\n     Children of the column: 1 unchecked, 2 checked, 3 disabled, 4 aria-invalid, 5 checked and aria-invalid, 6 checked and disabled.',
  page: (of, head) => {
    const k = of('checkbox')
    const cell = (checked: boolean, disabled = false, invalid = false) =>
      `    <button type="button" role="checkbox" data-slot="checkbox"${tickAttrs(checked, disabled, invalid)} class="${k.slot('checkbox')}">${checked ? `<span data-slot="checkbox-indicator" data-checked="" class="${k.slot('checkbox-indicator')}">${CHECK}</span>` : ''}</button>`
    return `${head}\n${TICK_PAGE}\n${[cell(false), cell(true), cell(false, true), cell(false, false, true), cell(true, false, true), cell(true, true)].join('\n')}\n  </div>\n</main>\n`
  },
}
PAGES['radio-group'] = {
  note: 'Base UI renders a <div role="radiogroup"> of <button role="radio"> items with data-checked or data-unchecked; the checked item holds the indicator span and its dot (a span with the class of cn-radio-group-indicator-icon). The first item (or the checked one) has tabindex 0.\n     Children of the column: 1 two items, none checked; 2 the first checked; 3 disabled; 4 aria-invalid; 5 the first checked and aria-invalid.',
  page: (of, head) => {
    const g = of('radio-group')
    const dot = g.expand('cn-radio-group-indicator-icon')
    const item = (value: string, checked: boolean, first: boolean, disabled: boolean, invalid: boolean) =>
      `      <button type="button" role="radio" data-slot="radio-group-item" value="${value}" tabindex="${first ? 0 : -1}"${tickAttrs(checked, disabled, invalid)} class="${g.slot('radio-group-item')}">${checked ? `<span data-slot="radio-group-indicator" data-checked="" class="${g.slot('radio-group-indicator')}"><span class="${dot}"></span></span>` : ''}</button>`
    const group = (checked: boolean, disabled = false, invalid = false) =>
      `    <div role="radiogroup" data-slot="radio-group" class="${g.slot('radio-group')}">\n${item('a', checked, true, disabled, invalid)}\n${item('b', false, false, disabled, invalid)}\n    </div>`
    return `${head}\n${TICK_PAGE}\n${[group(false), group(true), group(false, true), group(false, false, true), group(true, false, true)].join('\n')}\n  </div>\n</main>\n`
  },
}
PAGES.switch = {
  note: 'Base UI renders the root as a <button role="switch"> with data-checked or data-unchecked and data-size, holding the thumb span (the same state attributes). Hidden form inputs are left out.\n     Children of the column: 1 unchecked, 2 checked, 3 disabled, 4 aria-invalid, 5 size sm, 6 size sm checked.',
  page: (of, head) => {
    const w = of('switch')
    const cell = (size: string, checked: boolean, disabled = false, invalid = false) =>
      `    <button type="button" role="switch" data-slot="switch" data-size="${size}"${tickAttrs(checked, disabled, invalid)} class="${w.slot('switch')}"><span data-slot="switch-thumb" data-size="${size}" data-${checked ? 'checked' : 'unchecked'}=""${disabled ? ' data-disabled=""' : ''} class="${w.slot('switch-thumb')}"></span></button>`
    return `${head}\n${TICK_PAGE}\n${[cell('default', false), cell('default', true), cell('default', false, true), cell('default', false, false, true), cell('sm', false), cell('sm', true)].join('\n')}\n  </div>\n</main>\n`
  },
}
PAGES.slider = {
  note: 'Base UI renders the root div (data-horizontal) over a Control div, the track, the indicator (the range) and a thumb with thumbAlignment="edge" (the thumb stays inside the track: `left: calc(v% + (half - v * half / 50) px)`, as Radix\'s page has it). The Control has no data-slot: its classes are copied from slider.tsx. Hidden form inputs are left out.\n     Children of the column: 1 value 50, 2 value 25, 3 value 100, 4 disabled at 50.',
  page: (of, head) => {
    const s = of('slider')
    const control = s.expand('cn-slider relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:w-auto data-vertical:flex-col')
    const thumbClass = s.slot('slider-thumb')
    // the size of the thumb (size-3 or size-4) sets the offset of the edge alignment
    const half = /(^|\s)size-(\d+)(\s|$)/.exec(thumbClass)![2] === '3' ? 6 : 8
    const cell = (v: number, disabled = false) => {
      const off = half - (v * half) / 50
      const d = disabled ? ' data-disabled=""' : ''
      return `    <div data-slot="slider" data-horizontal=""${d} class="${s.slot('slider')}">
      <div data-horizontal=""${d} class="${control}">
        <div data-slot="slider-track" data-horizontal=""${d} class="${s.slot('slider-track')}"><div data-slot="slider-range" data-horizontal=""${d} class="${s.slot('slider-range')}" style="position:absolute;left:0%;right:${100 - v}%"></div></div>
        <div data-slot="slider-thumb" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuenow="${v}" aria-valuemax="100" aria-orientation="horizontal" data-horizontal=""${d} tabindex="${disabled ? -1 : 0}" class="${thumbClass}" style="position:absolute;left:calc(${v}% + ${off}px);transform:translateX(-50%)"></div>
      </div>
    </div>`
    }
    return `${head}\n<main>\n  <div class="flex flex-col gap-4 p-6">\n${[cell(50), cell(25), cell(100), cell(50, true)].join('\n')}\n  </div>\n</main>\n`
  },
}

// the pages made from the New York pages (gate/chat-pages.ts)
Object.assign(PAGES, CHAT_PAGES)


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
  note: `The markup is the new-york page's (the icon is the svg Culm draws for \`alert-circle\`, lucide's circle-alert, with no size of its own: the style's \`*:[svg:not([class*='size-'])]:size-4\` makes it 16 px). Children of the column, in order: default without icon, destructive without icon, default with icon, destructive with icon, and a fifth: default with icon and an AlertAction (a div with data-slot alert-action holding a Button of size xs, as Base's alert-example.tsx draws it; the new-york alert has no AlertAction, so this cell has no new-york counterpart).`,
  page: (of, head) => {
    const a = of('alert')
    const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>'
    const cell = (variant: string, icon: boolean, action = false) => `    <div data-slot="alert" role="alert" class="${a.cva('alertVariants', { variant })}">
      ${icon ? ICON : ''}
      <div data-slot="alert-title" class="${a.slot('alert-title')}">Heads up!</div>
      <div data-slot="alert-description" class="${a.slot('alert-description')}">You can add components and dependencies to your app using the cli.</div>${action ? `\n      <div data-slot="alert-action" class="${a.slot('alert-action')}">${buttonOf(of, 'default', 'xs', 'Undo')}</div>` : ''}
    </div>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell('default', false)}
${cell('destructive', false)}
${cell('default', true)}
${cell('destructive', true)}
${cell('default', true, true)}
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

// ---------- the content blocks: progress, separator, skeleton, spinner, marker ----------
PAGES.progress = {
  note: `Base UI's Progress: Root (role=progressbar), Track and Indicator (the width is the value; no translate), and for the labelled form ProgressLabel and ProgressValue. The generator drops cn-progress-root (no rule in either style).
     Children of the column: 1 value 0, 2 value 33, 3 value 100, 4 the labelled form at 70 (a label and its value over the bar: Culm's \`static\` look).`,
  page: (of, head) => {
    const p = of('progress')
    const cell = (value: number, head = '') => `    <div role="progressbar" aria-valuenow="${value}" data-slot="progress" class="${p.slot('progress')}">${head}<div data-slot="progress-track" class="${p.slot('progress-track')}"><div data-slot="progress-indicator" class="${p.slot('progress-indicator')}" style="width: ${value}%"></div></div></div>`
    const labelled = `<span data-slot="progress-label" class="${p.slot('progress-label')}">Progress</span><span data-slot="progress-value" class="${p.slot('progress-value')}">70%</span>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell(0)}
${cell(33)}
${cell(100)}
${cell(70, labelled)}
  </div>
</main>
`
  },
}
PAGES.separator = {
  note: `Base UI's Separator: role=separator with data-horizontal or data-vertical (the classes key on them). The class string has no cn-* name, so it is the same in every style.
     Children of the column: 1 horizontal; 2 a h-5 flex row holding text, a vertical separator and text.`,
  page: (of, head) => {
    const sep = of('separator').slot('separator')
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
    <div data-slot="separator" role="separator" data-horizontal aria-orientation="horizontal" class="${sep}"></div>
    <div class="flex h-5 items-center gap-4 text-sm"><span>Blog</span><div data-slot="separator" role="separator" data-vertical aria-orientation="vertical" class="${sep}"></div><span>Docs</span></div>
  </div>
</main>
`
  },
}
PAGES.skeleton = {
  note: `Skeleton with the size classes the shadcn docs demo gives it (cn() = tailwind-merge: rounded-full and rounded-xl replace the style's radius).
     Children of the column: 1 line (h-4 w-[250px]); 2 circle (size-12 rounded-full); 3 card (h-[125px] w-[250px] rounded-xl). animate-pulse is the Tailwind utility (the page is shot twice: paused at the first frame and 1000 ms in).`,
  page: (of, head) => {
    const k = of('skeleton')
    const cell = (size: string) => `    <div data-slot="skeleton" class="${k.merge(k.slot('skeleton'), size)}"></div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${cell('h-4 w-[250px]')}
${cell('size-12 rounded-full')}
${cell('h-[125px] w-[250px] rounded-xl')}
  </div>
</main>
`
  },
}
PAGES.spinner = {
  note: `Spinner on lucide's Loader2Icon (loader-circle), role="status" aria-label="Loading": lucide's own attributes, 24 x 24 viewBox, stroke currentColor, width 2, round caps and joins. animate-spin is the Tailwind utility (the page is shot paused at the first frame and 250 ms in).
     Children of the column: 1 the spinner (in the page's text colour), 2 the same in muted-foreground (text-muted-foreground, the way shadcn's docs colour one).`,
  page: (of, head) => {
    const s = of('spinner')
    const svg = (extra = '') => `    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="status" aria-label="Loading" data-slot="spinner" class="${s.merge(s.slot('spinner'), extra)}"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${svg()}
${svg('text-muted-foreground')}
  </div>
</main>
`
  },
}
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>'
PAGES.marker = {
  note: `Base's Marker (useRender: data-slot="marker" and data-variant come from the state): markerVariants (the cva), MarkerIcon and MarkerContent. The icon is the svg Culm draws for \`clock\`.
     Children of the column: default, default with an icon, separator, border, and the default as an <a href> (the render form, which underlines and hovers).`,
  page: (of, head) => {
    const m = of('marker')
    const root = (variant: string, inner: string, tag = 'div') => `    <${tag}${tag === 'a' ? ' href="#"' : ''} data-slot="marker" data-variant="${variant}" class="${m.cva('markerVariants', { variant })}">${inner}</${tag}>`
    const content = (words: string) => `<span data-slot="marker-content" class="${m.slot('marker-content')}">${words}</span>`
    const icon = `<span data-slot="marker-icon" aria-hidden="true" class="${m.slot('marker-icon')}">${CLOCK}</span>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${root('default', content('Today'))}
${root('default', icon + content('Today at 9:41'))}
${root('separator', content('New messages'))}
${root('border', content('Yesterday'))}
${root('default', content('Jump to latest'), 'a')}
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
// ---------- popups: the content of a popover, hover card, tooltip or menu beside its trigger (Base UI: data-open, data-side, data-align; a Positioner holds the popup) ----------
/** The static place of a popup: Base UI's Positioner puts it `sideOffset` px off the trigger on `side`; here `absolute` against a `relative w-fit` wrapper (no script). Also written by hand in the new-york pages. */
export const POSITIONER: Record<string, string> = {
  'bottom-start': 'absolute top-full left-0 mt-1 isolate z-50',
  'bottom-center': 'absolute top-full left-1/2 mt-1 -translate-x-1/2 isolate z-50',
  'top-center': 'absolute bottom-full left-1/2 mb-1 -translate-x-1/2 isolate z-50',
}
PAGES.popover = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: 1 a \`relative w-fit\` wrapper holding the closed trigger; 2 the same with the trigger open and the popup (the docs' Basic example: align start, sideOffset 4, a header of a title and a description).
     The popup is Base UI's: data-open, data-side="bottom", data-align="start"; its Positioner (\`isolate z-50\`) is the absolute wrapper that puts it \`mt-1\` under the trigger, the static equal of the position the popper computes. The tw-animate classes draw nothing here (the theme gives them custom properties only).`,
  page: (of, head) => {
    const p = of('popover')
    const trigger = (open: boolean) => `<button type="button" data-slot="popover-trigger" aria-haspopup="dialog" aria-expanded="${open}"${open ? ' data-popup-open' : ''} class="${of('button').variant('outline', 'default')}">Open Popover</button>`
    const popup = `<div class="${POSITIONER['bottom-start']}"><div data-slot="popover-content" role="dialog" data-open data-side="bottom" data-align="start" class="${p.slot('popover-content')}"><div data-slot="popover-header" class="${p.slot('popover-header')}"><h2 data-slot="popover-title" class="${p.slot('popover-title')}">Dimensions</h2><p data-slot="popover-description" class="${p.slot('popover-description')}">Set the dimensions for the layer.</p></div></div></div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <div class="relative w-fit">${trigger(false)}</div>
    <div class="relative w-fit">${trigger(true)}${popup}</div>
  </div>
</main>
`
  },
}

PAGES['hover-card'] = {
  note: `Children of a flex flex-col items-center gap-4 p-6 column: 1 a \`relative w-fit\` wrapper holding the link trigger "@nextjs"; 2 the same with the card open below it, centred (the docs' demo: HoverCard, side bottom, align center, sideOffset 4), its text a name, a line and a muted date (the demo's avatar is an image of github.com and is left out).
     The card is Base UI's preview card popup (data-open, data-side="bottom"); its Positioner is the absolute wrapper that puts it \`mt-1\` under the trigger, centred.`,
  page: (of, head) => {
    const h = of('hover-card')
    const trigger = `<a data-slot="hover-card-trigger" href="#" class="${of('button').variant('link', 'default')}">@nextjs</a>`
    const card = `<div class="${POSITIONER['bottom-center']}"><div data-slot="hover-card-content" data-open data-side="bottom" data-align="center" class="${h.slot('hover-card-content')}"><div class="space-y-1"><h4 class="text-sm font-semibold">@nextjs</h4><p class="text-sm">The React Framework – created and maintained by @vercel.</p><div class="text-xs text-muted-foreground">Joined December 2021</div></div></div></div>`
    return `${head}
<main>
  <div class="flex flex-col items-center gap-4 p-6">
    <div class="relative w-fit">${trigger}</div>
    <div class="relative w-fit">${trigger}${card}</div>
  </div>
</main>
`
  },
}
// the four sides of a tooltip: where the Positioner puts it and which way the arrow points (the arrow classes are `cn-tooltip-arrow` and the Arrow's own, copied from tooltip.tsx)
const TIP_SIDES: Record<string, { at: string; arrow: string }> = {
  top: { at: 'absolute w-max bottom-full left-1/2 mb-1 -translate-x-1/2 isolate z-50', arrow: 'data-[side=top]:-bottom-2.5 left-1/2 -translate-x-1/2' },
  bottom: { at: 'absolute w-max top-full left-1/2 mt-1 -translate-x-1/2 isolate z-50', arrow: 'data-[side=bottom]:top-1 left-1/2 -translate-x-1/2' },
  left: { at: 'absolute w-max right-full top-1/2 mr-1 -translate-y-1/2 isolate z-50', arrow: 'data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2' },
  right: { at: 'absolute w-max left-full top-1/2 ml-1 -translate-y-1/2 isolate z-50', arrow: 'data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2' },
}
PAGES.tooltip = {
  note: `Children of a flex flex-col items-center gap-4 p-6 column, each wrapper \`relative w-fit my-10\` (room for the tooltip above and below): 1 the outline trigger "Hover"; 2 to 5 the same with the tooltip open on top, bottom, left and right (the docs' demo and its sides example: sideOffset 4, centred, the arrow).
     The popup is Base UI's (data-open, data-side); its Positioner is the absolute wrapper that puts it \`m*-1\` off the trigger, centred. Base's Arrow is a separate element, absolute, \`left-1/2 -translate-x-1/2\` here for the middle where the popper writes \`left\` in px.`,
  page: (of, head) => {
    const tip = of('tooltip')
    const trigger = `<button type="button" data-slot="tooltip-trigger" class="${of('button').variant('outline', 'default')}">Hover</button>`
    const arrowBase = tip.expand('cn-tooltip-arrow cn-tooltip-arrow-logical z-50 bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5')
    const open = (side: string) => `<div class="${TIP_SIDES[side].at}"><div data-slot="tooltip-content" data-open data-side="${side}" data-align="center" class="${tip.slot('tooltip-content')}">Add to library<div data-side="${side}" data-align="center" class="${arrowBase} absolute ${side === 'top' || side === 'bottom' ? 'left-1/2 -translate-x-1/2' : ''}"></div></div></div>`
    const cell = (inner: string) => `    <div class="relative w-fit my-10">${trigger}${inner}</div>`
    return `${head}
<main>
  <div class="flex flex-col items-center gap-4 p-6">
${cell('')}
${['top', 'bottom', 'left', 'right'].map((side) => cell(open(side))).join('\n')}
  </div>
</main>
`
  },
}

// the menus of dropdown-menu.tsx: the demos' rows (examples/dropdown-menu-demo.tsx, -checkboxes.tsx, -radio-group.tsx) in Base UI's markup (data-slot, data-checked on a checked item; the indicator is mounted only while checked)
const MENU_CHECK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check"><path d="M20 6 9 17l-5-5"></path></svg>'
const MENU_CHEVRON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right ml-auto"><path d="m9 18 6-6-6-6"></path></svg>'
function menuRows(of: (name: string) => Classes) {
  const m = of('dropdown-menu')
  const item = (t: string, k?: string, dis = false) => `<div role="menuitem" data-slot="dropdown-menu-item"${dis ? ' data-disabled aria-disabled="true"' : ''} tabindex="-1" class="${m.slot('dropdown-menu-item')}">${t}${k ? `<span data-slot="dropdown-menu-shortcut" class="${m.slot('dropdown-menu-shortcut')}">${k}</span>` : ''}</div>`
  const label = (t: string) => `<div data-slot="dropdown-menu-label" class="${m.slot('dropdown-menu-label')}">${t}</div>`
  const sep = `<div role="separator" data-slot="dropdown-menu-separator" class="${m.slot('dropdown-menu-separator')}"></div>`
  const indicator = (kind: 'checkbox' | 'radio', on: boolean) => `<span class="${m.expand('cn-dropdown-menu-item-indicator pointer-events-none')}" data-slot="dropdown-menu-${kind}-item-indicator">${on ? MENU_CHECK : ''}</span>`
  const check = (t: string, on = false, dis = false) => `<div role="menuitemcheckbox" aria-checked="${on}"${on ? ' data-checked' : ' data-unchecked'}${dis ? ' data-disabled aria-disabled="true"' : ''} data-slot="dropdown-menu-checkbox-item" tabindex="-1" class="${m.slot('dropdown-menu-checkbox-item')}">${indicator('checkbox', on)}${t}</div>`
  const radio = (t: string, on = false) => `<div role="menuitemradio" aria-checked="${on}"${on ? ' data-checked' : ' data-unchecked'} data-slot="dropdown-menu-radio-item" tabindex="-1" class="${m.slot('dropdown-menu-radio-item')}">${indicator('radio', on)}${t}</div>`
  const sub = `<div role="menuitem" aria-haspopup="menu" aria-expanded="false" data-slot="dropdown-menu-sub-trigger" tabindex="-1" class="${m.slot('dropdown-menu-sub-trigger')}">Invite users${MENU_CHEVRON}</div>`
  // the popup: min-w-56 in the page's own class (Base's `w-(--anchor-width)` is the trigger's width, which the popper sets; a static page has no anchor), so the merged string drops w-(--anchor-width) for min-w-56 as the examples' `className="min-w-56"` does
  const menu = (rows: string[]) => `<div class="${POSITIONER['bottom-start']}"><div role="menu" data-slot="dropdown-menu-content" data-open data-side="bottom" data-align="start" tabindex="-1" class="${m.merge(m.slot('dropdown-menu-content'), 'min-w-56')}">${rows.join('')}</div></div>`
  const trigger = (open: boolean) => `<button type="button" data-slot="dropdown-menu-trigger" aria-haspopup="menu" aria-expanded="${open}"${open ? ' data-popup-open' : ''} class="${of('button').variant('outline', 'default')}">Open</button>`
  return { item, label, sep, check, radio, sub, menu, trigger }
}
PAGES['dropdown-menu'] = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: 1 a \`relative w-fit\` wrapper holding the closed outline trigger "Open"; 2 the same with the trigger open and the demo menu (examples/dropdown-menu-demo.tsx: align start, sideOffset 4, \`min-w-56\`), whose submenu trigger is closed.
     The popup is Base UI's (data-open, data-side="bottom"); its Positioner is the absolute wrapper that puts it \`mt-1\` under the trigger, the static equal of the popper's position.`,
  page: (of, head) => {
    const r = menuRows(of)
    const rows = [r.label('My Account'), r.item('Profile', '⇧⌘P'), r.item('Billing', '⌘B'), r.item('Settings', '⌘S'), r.item('Keyboard shortcuts', '⌘K'), r.sep, r.item('Team'), r.sub, r.item('New Team', '⌘+T'), r.sep, r.item('GitHub'), r.item('Support'), r.item('API', undefined, true), r.sep, r.item('Log out', '⇧⌘Q')]
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <div class="relative w-fit">${r.trigger(false)}</div>
    <div class="relative w-fit">${r.trigger(true)}${r.menu(rows)}</div>
  </div>
</main>
`
  },
}
PAGES['dropdown-menu-sets'] = {
  source: 'dropdown-menu',
  note: `Children of a flex flex-col items-start gap-4 p-6 column, each wrapper \`relative w-fit mb-40\` (room for its menu): 1 the open trigger and the checkboxes menu (examples/dropdown-menu-checkboxes.tsx); 2 the open trigger and the radio group menu (-radio-group.tsx). The menus are two pages' worth of rows: the 900 px viewport of the gate does not hold them with the demo menu.`,
  page: (of, head) => {
    const r = menuRows(of)
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <div class="relative w-fit mb-40">${r.trigger(true)}${r.menu([r.label('Appearance'), r.sep, r.check('Status Bar', true), r.check('Activity Bar', false, true), r.check('Panel')])}</div>
    <div class="relative w-fit mb-40">${r.trigger(true)}${r.menu([r.label('Panel Position'), r.sep, r.radio('Top'), r.radio('Bottom', true), r.radio('Right')])}</div>
  </div>
</main>
`
  },
}

/**
 * tw-animate-css's classes (`animate-in`, `fade-in-0`, `zoom-in-95`, `slide-in-from-top-2`, the same for `out`), which every popup of a style uses (`data-open:animate-in ...`): the pin holds no tw-animate-css, and the generator wants every class to have a rule.
 * They are defined here as the custom properties tw-animate sets and nothing else: no `animation` is written, so the reference page does not play them at load (the accordion's keyframes above do, which is why its suite switches them off). They are for the generator's "has a rule" check; the motion check (`style-motion.spec.ts`) and the browser checks read the class names, not these rules.
 */
const TW_ANIMATE_CSS = `
@utility animate-in { --tw-animate: enter; }
@utility animate-out { --tw-animate: exit; }
@utility fade-in-* { --tw-enter-opacity: calc(--value(integer) / 100); }
@utility fade-out-* { --tw-exit-opacity: calc(--value(integer) / 100); }
@utility zoom-in-* { --tw-enter-scale: calc(--value(integer) / 100); }
@utility zoom-out-* { --tw-exit-scale: calc(--value(integer) / 100); }
@utility slide-in-from-top-* { --tw-enter-translate-y: calc(var(--spacing) * -1 * --value(integer)); }
@utility slide-in-from-bottom-* { --tw-enter-translate-y: calc(var(--spacing) * --value(integer)); }
@utility slide-in-from-left-* { --tw-enter-translate-x: calc(var(--spacing) * -1 * --value(integer)); }
@utility slide-in-from-right-* { --tw-enter-translate-x: calc(var(--spacing) * --value(integer)); }
`

/** The theme of a style: the new-york theme (neutral colours, radius default) with the radius scale above `xl` and a note on the font. */
export function themeOf(newYorkTheme: string, style: RefStyle): string {
  const xl = '  --radius-xl: calc(var(--radius) * 1.4);\n'
  if (!newYorkTheme.includes(xl)) throw new Error('theme.css has no --radius-xl line to extend')
  const font = style === 'nova' ? 'Geist' : 'Inter'
  return newYorkTheme.replace(
    xl,
    `${xl}  --radius-2xl: calc(var(--radius) * 1.8);\n  --radius-3xl: calc(var(--radius) * 2.2);\n  --radius-4xl: calc(var(--radius) * 2.6);\n`,
  ).concat(ACCORDION_CSS, TW_ANIMATE_CSS).replace(
    ' */\n@custom-variant',
    `\n   ${style} adds: --radius-2xl, -3xl, -4xl (SOURCE.md, "Reference pages of nova and rhea": the pin has no globals.css; 18, 22 and 26 px at --radius 0.625rem).
   Font: the preset names ${font}; the gate draws both sides in the system stack below, because a page naming it would draw differently on a machine that has it (core's font list has ${style === 'rhea' ? 'Inter' : 'no Geist'}). */
@custom-variant`,
  )
}

export async function build(style: PageStyle, component: string, opts: { src: string; flavour?: Flavour }): Promise<{ html: string; missing: string[]; dropped: string[] }> {
  const registry = join(opts.src, 'apps/v4/registry')
  const entry = PAGES[component]
  if (!entry) throw new Error(`no page recipe for ${component}: add one to PAGES`)
  const ny = style === 'new-york'
  const flavour = opts.flavour ?? entry.flavour?.[style] ?? 'base'
  const rules = ny ? new Map<string, string>(Object.entries(entry.nyRules ?? {})) : parseStyle(readFileSync(join(registry, `styles/style-${style}.css`), 'utf8'))
  const tools: Tools = { rules, merge: await twMergeOf(), dropped: new Set(), radix: flavour === 'radix' }
  const dirOf = ny ? 'new-york-v4/ui' : `bases/${flavour}/ui`
  // a component new-york-v4 has no file for (the toast) is read from the Base file, with `nyRules` for its `cn-*` names
  const dirFor = (name: string) => (ny && !existsSync(join(registry, `${dirOf}/${name}.tsx`)) ? `bases/${flavour}/ui` : dirOf)
  const source = `${dirFor(entry.source ?? component)}/${entry.source ?? component}.tsx`
  const noNy = ny && source.startsWith('bases/') ? `\n     new-york-v4 has no ${component}.tsx (a deliberate choice, not a gap): this is the Base file, with ${Object.entries(entry.nyRules ?? {}).map(([k, v]) => `${k} = ${v}`).join(', ') || 'no style rules'} where a style would put its own (the numbers are a choice, not shadcn's).` : ''
  const head = `<!-- ${entry.from ?? `shadcn-ui/ui apps/v4/registry/${source} at ${PIN}: each class string ${ny ? '' : `with every cn-* name replaced by its @apply list from registry/styles/style-${style}.css, `}merged as cn() merges (tailwind-merge).`}
     ${entry.note}${noNy}
     Made by gate/build-style-reference.ts; do not edit by hand. -->`
  const html = entry.page((name) => classesOf(readSource(join(registry, `${dirFor(name)}/${name}.tsx`)), tools), head, style, (name) => classesOf(readSource(join(registry, `new-york-v4/ui/${name}.tsx`)), { ...tools, merge: (x) => x })) // unmerged: a New York page keeps a class tailwind-merge would drop (min-w-0 beside min-w-40), and the page's own additions are what is left over
  if (/\bcn-[\w-]+/.test(html.replace(/<!--[\s\S]*?-->/, ''))) throw new Error(`${component}: a cn-* name is left in the page`)
  // every class of the page must have a rule in the css Tailwind builds from it
  const theme = ny ? readFileSync(join(REFERENCE, 'shadcn/theme.css'), 'utf8') : themeOf(readFileSync(join(REFERENCE, 'shadcn/theme.css'), 'utf8'), style)
  const built = await buildReference(html, entry.css ? theme + '\n' + readFileSync(join(REFERENCE, 'shadcn', entry.css), 'utf8') : theme)
  // a non-ASCII character (the removed line's `−`) is a CSS identifier character: Tailwind leaves it unescaped
  const esc = (t: string) => t.replace(/[^a-zA-Z0-9_\u0080-\uffff-]/g, (ch) => '\\' + ch)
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
  page: drawerPage(false),
}
PAGES['drawer-open'] = {
  note: `The open drawer, the docs demo's content (drawer-demo.tsx: Move Goal, a stepper, the chart below, Submit and Cancel). R7 (owner-accepted): static markup with the open attributes; the tw-animate-css classes and vaul's slide come from stylesheets the page does not have, so it shows the end state. The markup is vaul's (New York, Nova) or Base UI's (Rhea) at rest; the two portal parts sit in the column, as fixed boxes, so each is a cell. The chart is recharts' output worked out by hand (DRAWER_GOALS, drawerBars). Children of the column: 1 the trigger, 2 the overlay, 3 the content (Rhea: the viewport that holds the popup).`,
  source: 'drawer',
  flavour: { nova: 'radix', rhea: 'base' },
  page: drawerPage(true),
}

// ---------- the sheet (Radix in New York, Base UI in Nova and Rhea) ----------
// sheet-demo.tsx (New York) and bases/base/examples/sheet-example.tsx (Nova, Rhea): the trigger "Open", then the overlay and the content in a portal, as the dialog's pages do. The four sides are four pages (sheet-open: right, the default; sheet-left-open, sheet-top-open, sheet-bottom-open); sheet-form-open has the demo's two fields; sheet-no-x-open has no close X.
// New York's content takes its side's classes through `side === "right" && "..."` in cn(): the page asks for the branch of its side. The body is New York's `grid flex-1 auto-rows-min gap-6 px-4` of two `grid gap-3` rows; Nova's and Rhea's is a `px-4` (`px-6`) div that holds a FieldGroup of two Fields (the example's `style-nova:px-4 ... style-rhea:px-6`).
type SheetSide = 'right' | 'left' | 'top' | 'bottom'
const sheetPage = (opts: { side: SheetSide; form?: boolean; x?: boolean }): Page => (of, head, style) => {
  const d = of('sheet')
  const ny = style === 'new-york'
  const f = of('field')
  const state = ny ? 'data-state="open"' : 'data-open'
  const trig = `    <button type="button" aria-haspopup="dialog" aria-expanded="true" aria-controls="content" ${ny ? 'data-state="open"' : 'data-popup-open'} data-slot="sheet-trigger" class="${of('button').variant('outline', 'default')}">Open</button>`
  const field = (id: string, label: string) =>
    ny
      ? `<div class="grid gap-3"><label data-slot="label" for="${id}" class="${of('label').slot('label')}">${label}</label><input data-slot="input" id="${id}" name="${id}" value="${label === 'Name' ? 'Pedro Duarte' : '@peduarte'}" class="${of('input').slot('input')}"></div>`
      : `<div role="group" data-slot="field" data-orientation="vertical" class="${f.cva('fieldVariants', { orientation: 'vertical' })}"><label data-slot="label" for="${id}" class="${f.merge(of('label').slot('label'), f.slot('field-label', 0))}">${label}</label><input data-slot="input" id="${id}" name="${id}" value="${label === 'Name' ? 'Pedro Duarte' : '@peduarte'}" class="${of('input').slot('input')}"></div>`
  const body = !opts.form
    ? ''
    : ny
      ? `<div class="grid flex-1 auto-rows-min gap-6 px-4">${field('sheet-demo-name', 'Name')}${field('sheet-demo-username', 'Username')}</div>`
      : `<div class="${style === 'nova' ? 'px-4' : 'px-6'}"><div data-slot="field-group" class="${f.slot('field-group')}">${field('sheet-demo-name', 'Name')}${field('sheet-demo-username', 'Username')}</div></div>`
  const close = ny
    ? `<button type="button" class="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-secondary">${X.replace('width="24" height="24"', 'class="lucide lucide-x size-4" width="24" height="24"')}<span class="sr-only">Close</span></button>`
    : `<button type="button" data-slot="sheet-close" class="${d.merge(of('button').variant('ghost', 'icon-sm'), d.expand('cn-sheet-close'))}">${X}<span class="sr-only">Close</span></button>`
  const footer = `<div data-slot="sheet-footer" class="${d.slot('sheet-footer')}"><button type="button" class="${of('button').variant('default', 'default')}">Save changes</button><button type="button" data-slot="sheet-close" class="${of('button').variant('outline', 'default')}">Close</button></div>`
  const when = Object.fromEntries((['right', 'left', 'top', 'bottom'] as const).map((s) => [`side === "${s}"`, s === opts.side]))
  const content = ny ? d.slot('sheet-content', 0, when) : d.slot('sheet-content')
  return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${trig}
  </div>
</main>
    <div ${state} data-slot="sheet-overlay" class="${d.slot('sheet-overlay')}" style="pointer-events: auto;" aria-hidden="true"></div>
    <div role="dialog" id="content" aria-describedby="desc" aria-labelledby="title" ${state} data-slot="sheet-content"${ny ? '' : ` data-side="${opts.side}"`} class="${content}" tabindex="-1" style="pointer-events: auto;"><div data-slot="sheet-header" class="${d.slot('sheet-header')}"><h2 id="title" data-slot="sheet-title" class="${d.slot('sheet-title')}">Edit profile</h2><p id="desc" data-slot="sheet-description" class="${d.slot('sheet-description')}">Make changes to your profile here. Click save when you're done.</p></div>${body}${footer}${opts.x === false ? '' : close}</div>
`
}
PAGES.sheet = {
  note: `SheetTrigger (the outline button, Open) alone: the closed sheet. Children of the column: 1 the trigger. The open pages are sheet-open.html (the right side, the default), sheet-left-open.html, sheet-top-open.html, sheet-bottom-open.html (each: the content with its header, footer of Save changes and Close, and the close X), sheet-form-open.html (the right side with the demo's two fields between the header and the footer) and sheet-no-x-open.html (showCloseButton false). Open: the trigger under the overlay, the overlay, the content.`,
  page: (of, head, style) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <button type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="content" ${style === 'new-york' ? 'data-state="closed"' : ''} data-slot="sheet-trigger" class="${of('button').variant('outline', 'default')}">Open</button>
  </div>
</main>
`,
}
for (const [name, opts, what] of [
  ['sheet-open', { side: 'right' }, 'the open sheet, from the right (the default)'],
  ['sheet-left-open', { side: 'left' }, 'the open sheet, from the left'],
  ['sheet-top-open', { side: 'top' }, 'the open sheet, from the top'],
  ['sheet-bottom-open', { side: 'bottom' }, 'the open sheet, from the bottom'],
  ['sheet-form-open', { side: 'right', form: true }, "the open sheet from the right with the demo's Name and Username fields between the header and the footer"],
  ['sheet-no-x-open', { side: 'right', x: false }, 'the open sheet without the close X (showCloseButton false)'],
] as const)
  PAGES[name] = { note: `${what}: the trigger under the overlay, then the overlay, then the content (R7: static markup with the open attributes, the end state of the animation). Overlay and content are cells of this page for the motion sheet.`, source: 'sheet', page: sheetPage(opts) }

// ---------- the menubar (Radix in New York and Nova, Base UI in Rhea) ----------
// The docs' "Basic" example (menubar-example.tsx): File (New Tab, New Window, a disabled New Incognito Window, a separator, Print) and Edit (Undo, Redo, a separator, Cut, Copy, Paste).
// A Base menubar is the dropdown menu's parts with the menubar's classes over them (menubar.tsx wraps DropdownMenuItem, -Separator, -Shortcut, -Content), so Rhea's classes are the two merged as cn() merges them.
const menubarPage = (open: boolean): Page => (of, head, style) => {
  const m = of('menubar')
  const base = style !== 'new-york'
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
  flavour: { nova: 'base', rhea: 'base' },
  page: menubarPage(false),
}
PAGES['menubar-open'] = {
  note: 'The menubar with File open: children 1 the menubar (File expanded), 2 the content in the wrapper Radix or Base UI portals it into (fixed, translated to the trigger less 4 px across and 8 px below its bottom). R7: static markup with the open attributes; the animation classes draw nothing here.',
  source: 'menubar',
  flavour: { nova: 'base', rhea: 'base' },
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
  const base = style !== 'new-york'
  const ny = style === 'new-york'
  const triggerStyle = n.cva('navigationMenuTriggerStyle', {})
  const trigger = (words: string, isOpen: boolean) =>
    `<button id="trigger-${words.length}" ${base ? (isOpen ? 'data-popup-open="" ' : '') : `data-state="${isOpen ? 'open' : 'closed'}" `}aria-expanded="${isOpen}" aria-controls="content-${words.length}" data-slot="navigation-menu-trigger" class="${n.merge(triggerStyle, 'group')}"${base ? '' : ' data-radix-collection-item=""'}>${words}${' '}<svg ${LUCIDE} class="${ny ? n.expand('relative top-[1px] ml-1 size-3 transition duration-300 group-data-[state=open]:rotate-180') : n.expand('cn-navigation-menu-trigger-icon lucide lucide-chevron-down')}" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button>`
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
  flavour: { nova: 'base', rhea: 'base' },
  page: navPage(false),
}
PAGES['navigation-menu-open'] = {
  note: "The navigation menu with Getting started open: children 1 the navigation menu (its viewport, in Radix, is inside the root under the list; Base UI's positioner is a fixed sibling cell). R7: static markup with the open attributes; the animation classes draw nothing here.",
  source: 'navigation-menu',
  flavour: { nova: 'base', rhea: 'base' },
  page: navPage(true),
}

// ---------- the toast (Base UI: the toast is a fixed card in a viewport; the page draws each variation as a card in a 120 px box, which holds the card's `absolute right-0 bottom-0 w-full` the way the viewport does) ----------
const X24 = `<svg ${'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'} class="lucide lucide-x" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>`
const TOAST_ICONS: Record<string, { body: string; cls?: string }> = {
  success: { body: '<circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path>' },
  info: { body: '<circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path>' },
  warning: { body: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>' },
  error: { body: '<path d="m15 9-6 6"></path><path d="m9 9 6 6"></path><path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z"></path>', cls: 'text-destructive' },
  loading: { body: '<path d="M21 12a9 9 0 1 1-6.219-8.56"></path>', cls: 'animate-spin' },
}
const TOAST_CELLS = [
  { name: 'basic (toast-demo): title, description and the close button', action: false, type: '' },
  { name: 'with an action (Undo)', action: true, type: '' },
  { name: 'success (toast-types)', action: false, type: 'success' },
  { name: 'info', action: false, type: 'info' },
  { name: 'warning', action: false, type: 'warning' },
  { name: 'error', action: false, type: 'error' },
  { name: 'loading (the spinner is held at its first frame by the gate)', action: false, type: 'loading' },
]
PAGES.toast = {
  note: `Each child of the column is one toast at rest (its box is the card's, \`data-cell\`), in a 120 px box with the margins of the viewport (\`mx-4 max-w-sm sm:ml-auto sm:mr-4 sm:w-full\`); the viewport's own \`fixed\` is the box and the toast's \`absolute right-0 bottom-0 w-full\` stays. The toast's transform, height and z-index are set by Base UI from variables the page does not have, so they read as none and auto.
     Children: ${TOAST_CELLS.map((c, i) => `${i + 1} ${c.name}`).join('; ')}. The status icons are lucide's, the paths written from memory (the pin has no lucide).`,
  nyRules: { 'cn-toast': 'rounded-2xl' },
  page: (of, head) => {
    const t = of('toast')
    const b = of('button')
    const cell = (c: (typeof TOAST_CELLS)[number], i: number) => {
      const ic = c.type
        ? `<span data-slot="toast-icon" class="${t.slot('toast-icon')}"><svg ${LUCIDE24} class="lucide${TOAST_ICONS[c.type].cls ? ' ' + TOAST_ICONS[c.type].cls : ''}" aria-hidden="true">${TOAST_ICONS[c.type].body}</svg></span>`
        : ''
      const action = c.action ? `<button data-slot="toast-action" class="${b.merge(b.variant('outline', 'sm'), t.slot('toast-action'))}">Undo</button>` : ''
      const close = `<button data-slot="toast-close" aria-label="Close toast" class="${b.merge(b.variant('ghost', 'icon-sm'), t.slot('toast-close'))}">${X24}</button>`
      return `    <div class="relative mx-4 h-[120px] max-w-sm sm:mr-4 sm:ml-auto sm:w-full">
      <div data-slot="toast" data-cell="${i + 1}" class="${t.slot('toast')}"><div data-slot="toast-content" class="${t.slot('toast-content')}">${ic}<div class="flex min-w-0 flex-1 flex-col gap-1"><div data-slot="toast-title" class="${t.slot('toast-title')}">Event created</div><div data-slot="toast-description" class="${t.slot('toast-description')}">Sunday, December 3 at 9:00 AM</div></div>${action}${close}</div></div>
    </div>`
    }
    return `${head}
<main>
  <div class="flex flex-col gap-4">
${TOAST_CELLS.map(cell).join('\n')}
  </div>
</main>
`
  },
}

// ---------- sonner (not a shadcn file: shadcn's Toaster wraps the `sonner` package, so the page draws sonner's own DOM with sonner's own css, vendored beside the pages) ----------
const SONNER_CSS = () => readFileSync(join(REFERENCE, 'vendor/sonner-2.0.7.css'), 'utf8')
const SONNER_CELLS = [
  { name: 'demo (sonner-demo): title, description and the Undo action', type: '', description: 'Sunday, December 03, 2023 at 9:00 AM', action: true, title: 'Event has been created' },
  { name: 'default (sonner-types)', type: '', description: '', action: false, title: 'Event has been created' },
  { name: 'success', type: 'success', description: '', action: false, title: 'Event has been created' },
  { name: 'info', type: 'info', description: '', action: false, title: 'Be at the area 10 minutes before the event time' },
  { name: 'warning', type: 'warning', description: '', action: false, title: 'Event start time cannot be earlier than 8am' },
  { name: 'error', type: 'error', description: '', action: false, title: 'Event has not been created' },
]
PAGES.sonner = {
  note: `shadcn's Sonner wraps the \`sonner\` package, which is not in the pin: this page is the DOM sonner 2.0.7 renders for one toast of each cell (section, ol, li), with its own css (gate/reference/vendor/sonner-2.0.7.css, unchanged) and the props shadcn passes (the \`--normal-*\` and \`--border-radius\` variables, \`toastOptions.classNames.toast: "cn-toast"\` in Base, the lucide icons at size-4). The css's \`position: fixed\` on the list is \`absolute\` here (each cell is a 120 px box that stands for the viewport), and sonner's \`theme\` attribute, which it sets from the system theme in script, is set by a script that follows prefers-color-scheme. A toast is drawn mounted, at rest: sonner's \`--y\`/opacity entry is over.
     Children: ${SONNER_CELLS.map((c, i) => `${i + 1} ${c.name}`).join('; ')}.`,
  page: (of, head, style) => {
    const cls = style === 'new-york' ? '' : ` class="${of('sonner').expand('cn-toast')}"`
    const iconOf = (t: string) => (t ? `<div data-icon=""><svg ${LUCIDE24} class="lucide size-4" aria-hidden="true">${TOAST_ICONS[t].body}</svg></div>` : '')
    const cell = (c: (typeof SONNER_CELLS)[number], i: number) => `    <div class="cell">
      <section aria-label="Notifications alt+T" tabindex="-1" aria-live="polite" aria-relevant="additions text" aria-atomic="false"><ol dir="ltr" tabindex="-1" class="toaster group" data-sonner-toaster="true" data-sonner-theme="light" data-y-position="bottom" data-x-position="right" style="--front-toast-height:0px;--width:356px;--gap:14px;--normal-bg:var(--popover);--normal-text:var(--popover-foreground);--normal-border:var(--border);--border-radius:var(--radius);--offset-top:24px;--offset-right:24px;--offset-bottom:24px;--offset-left:24px;--mobile-offset-top:16px;--mobile-offset-right:16px;--mobile-offset-bottom:16px;--mobile-offset-left:16px"><li tabindex="0"${cls} data-sonner-toast="" data-cell="${i + 1}" data-rich-colors="false" data-styled="true" data-mounted="true" data-promise="false" data-swiped="false" data-removed="false" data-visible="true" data-y-position="bottom" data-x-position="right" data-index="0" data-front="true" data-swiping="false" data-dismissible="true" data-type="${c.type || 'normal'}" data-invert="false" data-swipe-out="false" data-swipe-direction="right" data-expanded="false" style="--index:0;--toasts-before:0;--z-index:1;--offset:0px;--initial-height:0px">${iconOf(c.type)}<div data-content=""><div data-title="">${c.title}</div>${c.description ? `<div data-description="">${c.description}</div>` : ''}</div>${c.action ? '<button data-button="true" data-action="true" data-styled="true">Undo</button>' : ''}</li></ol></section>
    </div>`
    return `${head}
<style>
${SONNER_CSS()}
/* the page's own: a cell stands for the viewport */
.cell { position: relative; height: 120px; }
[data-sonner-toaster] { position: absolute !important; }
</style>
<script>
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const theme = () => document.querySelectorAll('[data-sonner-toaster]').forEach((e) => e.setAttribute('data-sonner-theme', dark.matches ? 'dark' : 'light'))
  theme()
  dark.addEventListener('change', theme)
</script>
<main>
  <div class="flex flex-col gap-4">
${SONNER_CELLS.map(cell).join('\n')}
  </div>
</main>
`
  },
}

// ---------- the carousel (embla: a strip moved by a transform; the page shows its end states) ----------
const LUCIDE24 = 'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
type CarouselCell = { name: string; orientation: 'horizontal' | 'vertical'; root: string; strip?: string; item?: string; text: string; content?: string; slide: number; count: number; nopad?: boolean }
const CAROUSEL_CELLS: CarouselCell[] = [
  { name: 'demo, slide 1 (carousel-demo)', orientation: 'horizontal', root: 'w-full max-w-xs', text: 'text-4xl', slide: 1, count: 5 },
  { name: 'demo, slide 2: Previous is on', orientation: 'horizontal', root: 'w-full max-w-xs', text: 'text-4xl', slide: 2, count: 5 },
  { name: 'demo, slide 5: Next is disabled', orientation: 'horizontal', root: 'w-full max-w-xs', text: 'text-4xl', slide: 5, count: 5 },
  { name: 'size (carousel-size)', orientation: 'horizontal', root: 'w-full max-w-sm', item: 'md:basis-1/2 lg:basis-1/3', text: 'text-3xl', slide: 1, count: 5 },
  { name: 'spacing (carousel-spacing)', orientation: 'horizontal', root: 'w-full max-w-sm', strip: '-ml-1', item: 'pl-1 md:basis-1/2 lg:basis-1/3', text: 'text-2xl', slide: 1, count: 5 },
  { name: 'orientation (carousel-orientation)', orientation: 'vertical', root: 'w-full max-w-xs', strip: '-mt-1 h-[200px]', item: 'pt-1 md:basis-1/2', text: 'text-3xl', slide: 1, count: 5, nopad: true },
]
PAGES.carousel = {
  note: `The page shows the carousel at rest, which is all a still page can show: embla writes a px transform on the strip, here the same shift in % of the strip (the strip is one slide wide). A button the carousel disables is \`disabled\`. The docs examples' md and lg basis classes are kept as they are; a Base page's items are Card with CardContent (the examples directory of the pin has the Base demos only as carousel-example.tsx, so the New York demo's markup is used in every style).
     Each cell is a wrapper (px-12, py-12 for the vertical one) that holds the carousel and its Previous and Next buttons, which sit outside the carousel's own box (-left-12, -right-12, -top-12, -bottom-12).
     Children of the column: ${CAROUSEL_CELLS.map((c, i) => `${i + 1} ${c.name}`).join('; ')}.`,
  page: (of, head, style) => {
    const k = of('carousel')
    const card = of('card')
    const button = of('button')
    const size = style === 'new-york' ? 'icon' : 'icon-sm'
    const arrow = (dir: 'left' | 'right') =>
      style === 'new-york'
        ? `<svg ${LUCIDE24} class="lucide lucide-arrow-${dir}" aria-hidden="true">${dir === 'left' ? '<path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path>' : '<path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path>'}</svg>`
        : `<svg ${LUCIDE24} class="lucide lucide-chevron-${dir}" aria-hidden="true">${dir === 'left' ? '<path d="m15 18-6-6 6-6"></path>' : '<path d="m9 18 6-6-6-6"></path>'}</svg>`
    const cell = (c: CarouselCell) => {
      const h = c.orientation === 'horizontal'
      const when = { 'orientation === "horizontal"': h }
      const move = (c.slide - 1) * 100
      const stripClass = k.merge('flex', h ? '-ml-4' : '-mt-4 flex-col', c.strip ?? '')
      const item = k.merge(k.slot('carousel-item', undefined, when), c.item ?? '')
      const slide = (n: number) => `<div role="group" aria-roledescription="slide" data-slot="carousel-item" class="${item}"><div class="p-1"><div data-slot="card"${card.attrs('card')} class="${card.slot('card')}"><div data-slot="card-content" class="${card.merge(card.slot('card-content'), `flex ${c.nopad ? '' : 'aspect-square '}items-center justify-center p-6`)}"><span class="${c.text} font-semibold">${n}</span></div></div></div></div>`
      const nav = (dir: 'previous' | 'next', disabled: boolean) =>
        `<button type="button" data-slot="carousel-${dir}" class="${button.merge(button.variant('outline', size), k.slot(`carousel-${dir}`, undefined, when))}"${disabled ? ' disabled' : ''}>${arrow(dir === 'previous' ? 'left' : 'right')}<span class="sr-only">${dir === 'previous' ? 'Previous slide' : 'Next slide'}</span></button>`
      const axis = h ? 'X' : 'Y'
      return `    <div class="${h ? 'px-12' : 'py-12'}">
      <div role="region" aria-roledescription="carousel" data-slot="carousel" class="${k.merge(k.slot('carousel'), c.root)}">
        <div class="overflow-hidden" data-slot="carousel-content">
          <div class="${stripClass}"${move ? ` style="transform:translate${axis}(-${move}%)"` : ''}>
${Array.from({ length: c.count }, (_, i) => `            ${slide(i + 1)}`).join('\n')}
          </div>
        </div>
        ${nav('previous', c.slide === 1)}
        ${nav('next', c.slide === c.count)}
      </div>
    </div>`
    }
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${CAROUSEL_CELLS.map(cell).join('\n')}
  </div>
</main>
`
  },
}

// ---------- motion: what moves on a reference page ----------
// The static pixel gate cannot see a transition or an animation. Per reference cell (a child of the page's column, in the order of the page's cells) the generator writes the motion classes of that cell
// to `motion.json` beside the pages, so a spec can ask whether the kit answers each of them (`packages/shadcn/__tests__/style-motion.spec.ts`).
const MOTION = /^(transition|\[transition:|duration-|ease-|delay-|animate-|fade-(in|out)|zoom-(in|out)|slide-(in|out))/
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
/** Where a block's pages go by other names: new-york's pages are named for the parts (form-error, field-parts), the style pages for the block. */
const NY_PAGES: Record<string, string[]> = { form: ['form-error'], 'field-layout': ['field-parts', 'field-orientations'] }
/** The motion cells of a component in a directory of pages: its own page, then its open page (`<name>-open.html`: an open dialog's overlay and content are cells of it); a component whose new-york pages go by other names reads those. `undefined`: no page here. */
export function motionCellsOf(dir: string, c: string): string[][] | undefined {
  const names = (existsSync(join(dir, `${c}.html`)) ? [c, `${c}-open`] : NY_PAGES[c] ?? []).filter((n) => existsSync(join(dir, `${n}.html`)))
  return names.length ? names.flatMap((n) => motionOf(readFileSync(join(dir, `${n}.html`), 'utf8'))) : undefined
}
/** `motion.json` of a directory of reference pages: for each component of PAGES that has a page there, its cells' motion classes. */
export function writeMotion(dir: string): void {
  const out: Record<string, string[][]> = {}
  for (const c of Object.keys(PAGES).sort()) {
    const cells = motionCellsOf(dir, c)
    if (cells) out[c] = cells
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

PAGES.select = select
PAGES['select-open'] = selectOpen
PAGES['select-lists'] = selectLists
PAGES['scroll-area'] = scrollArea
PAGES['scroll-area-rtl'] = scrollAreaRtl

// ---------- command (cmdk in every style; the docs' inline demo and the dialog) ----------
const COMMAND_ICONS = {
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
  calculator: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  'credit-card': '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
} as const
const commandIcon = (name: keyof typeof COMMAND_ICONS) => `<svg ${LUCIDE} class="lucide" aria-hidden="true">${COMMAND_ICONS[name]}</svg>`
/** The command and its contents. `dialog` is the dialog's copy: New York's CommandDialog classes. */
function commandMarkup(of: (c: string) => Classes, style: PageStyle, className: string, dialog: boolean): string {
  const k = of('command')
  const ny = style === 'new-york'
  const item = (icon: keyof typeof COMMAND_ICONS, words: string, keys?: string, at?: { selected?: boolean; disabled?: boolean }) =>
    `<div data-slot="command-item" role="option" aria-selected="${at?.selected ? 'true' : 'false'}"${at?.selected ? (ny ? ' data-selected="true"' : ' data-selected=""') : ''}${at?.disabled ? ' aria-disabled="true" data-disabled="true"' : ''} class="${k.slot('command-item')}">${commandIcon(icon)}<span>${words}</span>${keys ? `<span data-slot="command-shortcut" class="${k.slot('command-shortcut')}">${keys}</span>` : ''}</div>`
  const group = (heading: string, items: string[]) => `<div data-slot="command-group" role="presentation" class="${k.slot('command-group')}"><div cmdk-group-heading="" aria-hidden="true">${heading}</div><div role="group">${items.join('')}</div></div>`
  const magnifier = (cls: string) => `<svg ${LUCIDE} class="${cls}" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>`
  const field = (cls: string) => `<input data-slot="command-input" role="combobox" aria-expanded="true" aria-label="Type a command or search..." placeholder="Type a command or search..." class="${cls}">`
  let input: string
  if (ny) input = `<div data-slot="command-input-wrapper" class="flex h-9 items-center gap-2 border-b px-3">${magnifier('size-4 shrink-0 opacity-50')}${field(k.slot('command-input'))}</div>`
  else {
    const g = of('input-group')
    input = `<div data-slot="command-input-wrapper" class="${k.slot('command-input-wrapper')}"><div data-slot="input-group" role="group" class="${g.merge(g.slot('input-group'), k.expand('cn-command-input-group'))}">${field(k.slot('command-input'))}<div role="group" data-slot="input-group-addon" data-align="inline-start" class="${g.cva('inputGroupAddonVariants', { align: 'inline-start' })}">${magnifier(k.expand('cn-command-input-icon'))}</div></div></div>`
  }
  return `<div data-slot="command" class="${k.merge(k.slot('command'), className)}">${input}<div data-slot="command-list" role="listbox" class="${k.slot('command-list')}">${group('Suggestions', [item('calendar', 'Calendar', undefined, { selected: true }), item('smile', 'Search Emoji'), item('calculator', 'Calculator', undefined, { disabled: true })])}<div data-slot="command-separator" role="separator" class="${k.slot('command-separator')}"></div>${group('Settings', [item('user', 'Profile', '⌘P'), item('credit-card', 'Billing', '⌘B'), item('settings', 'Settings', '⌘S')])}</div></div>`
}
PAGES.command = {
  note: `The docs' inline command demo with its first item selected, as cmdk selects it on mount. New York: command-demo.tsx (rounded-lg border shadow-md, md:min-w-[450px], Calculator disabled). Nova and Rhea: command-example.tsx's inline example (a Card without padding around the Command), at max-w-sm. Children of the column: 1 the command.`,
  page: (of, head, style) => {
    const body =
      style === 'new-york'
        ? commandMarkup(of, style, 'rounded-lg border shadow-md md:min-w-[450px]', false)
        : `<div data-slot="card" data-size="default" class="${of('card').merge(of('card').slot('card'), 'w-full max-w-sm p-0')}"><div data-slot="card-content" class="${of('card').merge(of('card').slot('card-content'), 'p-0')}">${commandMarkup(of, style, '', false)}</div></div>`
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    ${style === 'new-york' ? `<div class="w-full max-w-[450px]">${body}</div>` : body}
  </div>
</main>
`
  },
}

// ---------- combobox (the closed control of the popup demo: an outline Button and a chevron) ----------
PAGES.combobox = {
  note: `The closed combobox as a button. New York: combobox-demo.tsx (outline, w-[200px] justify-between, ChevronsUpDown at half opacity). Nova and Rhea: combobox-example.tsx's popup trigger (outline, w-64 justify-between font-normal, the muted ChevronDown of ComboboxTrigger). Children of the column: 1 the button.`,
  source: 'button',
  page: (of, head, style) => {
    const ny = style === 'new-york'
    const b = of('button')
    const chevron = ny ? '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>' : '<path d="m6 9 6 6 6-6"/>'
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <button type="button" role="combobox" aria-expanded="false" data-slot="combobox-trigger" class="${b.merge(b.variant('outline', 'default'), ny ? 'w-[200px] justify-between' : 'w-64 justify-between font-normal')}">Select framework...<svg ${LUCIDE} class="${ny ? 'opacity-50' : 'text-muted-foreground size-4'}" aria-hidden="true">${chevron}</svg></button>
  </div>
</main>
`
  },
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
  const [style, ...components] = args as [PageStyle, ...string[]]
  if (!(['new-york', ...STYLES] as string[]).includes(style) || !components.length) throw new Error(`usage: build-style-reference.ts <new-york|${STYLES.join('|')}> <component>...`)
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
