import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { classesOf, readSource, type Source } from '../gate/build-style-reference.ts'

// The reader of shadcn's ui files (gate/build-style-reference.ts, readSource). A wrong page is worse than none, so the reader reads a part right or says it cannot.
// It needs the TypeScript 5.x compiler API from TAILWIND_MERGE_DIR's tree; the real-file tests also need SHADCN_SRC (a checkout at the pin).
const needTs = process.env.TAILWIND_MERGE_DIR ? false : 'TAILWIND_MERGE_DIR is not set (the reader needs typescript 5.x from there)'
const needSrc = needTs || (process.env.SHADCN_SRC ? false : 'SHADCN_SRC is not set')
if (needSrc) console.warn(`reader.spec.ts: ${needSrc}: the reader guard is SKIPPED. Set SHADCN_SRC and TAILWIND_MERGE_DIR (STYLES.md, Setup) before you hand a block over.`)
const UI = () => join(process.env.SHADCN_SRC!, 'apps/v4/registry/bases/base/ui')

// ---------- what the reader refuses: a fixture file per case ----------
const dir = needTs ? '' : mkdtempSync(join(tmpdir(), 'culm-reader-'))
const fixture = (name: string, body: string) => {
  const f = join(dir, `${name}.tsx`)
  writeFileSync(f, body)
  return f
}
// the `cn-*` names stay as they are: only the reading is tested here, not the style css
const tools = { rules: { has: () => true, get: (t: string) => t } as unknown as Map<string, string>, merge: (s: string) => s, dropped: new Set<string>() }

test('a data-slot the file does not hold: asking for it throws, naming the file and the slot', { skip: needTs }, () => {
  const src = readSource(fixture('thing', `export const A = () => <div data-slot="thing" className={cn("cn-thing flex", className)} />`))
  assert.equal(classesOf(src, tools).slot('thing'), 'cn-thing flex')
  assert.throws(() => classesOf(src, tools).slot('thing-body'), /thing\.tsx: no part with data-slot "thing-body" was read \(read: thing\)/)
})

test('an element with no className adds no class, and is not given the next element\'s (the old reader\'s misreading)', { skip: needTs }, () => {
  const src = readSource(
    fixture('pair', `export const A = () => <Root data-slot="pair" {...props}><div data-slot="pair-body" className={cn("cn-pair-body p-2", className)} /></Root>`),
  )
  assert.deepEqual(src.slots.get('pair'), [{ classes: '', attrs: {}, bare: true }])
  assert.equal(classesOf(src, tools).slot('pair-body'), 'cn-pair-body p-2')
  assert.deepEqual(src.problems, [])
})

test('a plain className string is read', { skip: needTs }, () => {
  const src = readSource(fixture('plain', `export const A = () => <div data-slot="plain-container" className="cn-plain-container" />`))
  assert.equal(classesOf(src, tools).slot('plain-container'), 'cn-plain-container')
})

test('a condition inside cn() throws when the slot is used, and is listed as a problem', { skip: needTs }, () => {
  const src = readSource(fixture('cond', `export const A = ({ on }) => <div data-slot="cond" className={cn("cn-cond", on || "ring-2", className)} />`))
  assert.match(src.problems.join('\n'), /cond\.tsx: slot "cond": cn\(\) holds a condition: on \|\| "ring-2"/)
  assert.throws(() => classesOf(src, tools).slot('cond'), /cond\.tsx: slot "cond": cn\(\) holds a condition/)
})

test('a ternary of two strings inside cn() is read: the slot needs `when` to say which way each goes', { skip: needTs }, () => {
  const src = readSource(fixture('cond2', `export const A = ({ o }) => <div data-slot="c2" className={cn("cn-c2 flex", o === "h" ? "pl-4" : "pt-4", className)} />`), { strict: true })
  const k = classesOf(src, tools)
  assert.equal(k.slot('c2', undefined, { 'o === "h"': true }), 'cn-c2 flex pl-4')
  assert.equal(k.slot('c2', undefined, { 'o === "h"': false }), 'cn-c2 flex pt-4')
  assert.throws(() => k.slot('c2'), /c2.*o === "h"/s)
  assert.throws(() => k.slot('c2', undefined, { 'o === "h"': true, 'nope': true }), /no condition "nope"/)
  // a ternary that holds anything but two strings is still refused
  assert.throws(() => readSource(fixture('cond3', `export const A = ({ o }) => <div data-slot="c3" className={cn(o ? x : "b")} />`), { strict: true }), /c3.*a condition/s)
})

test('`test && "classes"` inside cn() is a condition with nothing for the other way (new-york-v4 sheet.tsx: side === "right" && ...)', { skip: needTs }, () => {
  const src = readSource(fixture('and', `export const A = ({ side }) => <div data-slot="a1" className={cn("fixed", side === "right" && "right-0", side === "left" && "left-0", className)} />`), { strict: true })
  const k = classesOf(src, tools)
  assert.equal(k.slot('a1', undefined, { 'side === "right"': true, 'side === "left"': false }), 'fixed right-0')
  assert.equal(k.slot('a1', undefined, { 'side === "right"': false, 'side === "left"': true }), 'fixed left-0')
  assert.throws(() => k.slot('a1'), /a1.*side === "right"/s)
})

test('render={render} passes the caller\'s render through and is not a drawn part', { skip: needTs }, () => {
  const src = readSource(fixture('rend', `export const A = ({ render }) => <Thing data-slot="rend" render={render} className="cn-rend p-2" />`))
  assert.equal(classesOf(src, tools).slot('rend'), 'cn-rend p-2')
  assert.deepEqual(src.problems, [])
})

test('a cva value written as an array of strings (new-york-v4 field.tsx) is the strings joined', { skip: needTs }, () => {
  const src = readSource(fixture('arr', `const fVariants = cva("f", { variants: { o: { v: ["a b", "c"], h: "d" } } })`), { strict: true })
  assert.equal(classesOf(src, tools).cva('fVariants', { o: 'v' }), 'f a b c')
  assert.throws(() => readSource(fixture('arr2', `const fVariants = cva("f", { variants: { o: { v: ["a", x] } } })`), { strict: true }), /arr2.*a value is not a string literal/s)
})

test('a cva it cannot name throws; a second cva is read under its own name', { skip: needTs }, () => {
  const loose = readSource(fixture('loose', `export default cva("x", { variants: { size: { sm: "h-1" } } })`))
  assert.match(loose.problems.join('\n'), /loose\.tsx: cva: a cva\( with no const name/)
  const two = readSource(
    fixture('two', `const aVariants = cva("a", { variants: { size: { sm: "a-sm" } } })\nconst bVariants = cva("b", { variants: { size: { sm: "b-sm" } } })`),
  )
  assert.deepEqual([...two.cva.keys()], ['aVariants', 'bVariants'])
  assert.throws(() => classesOf(two, tools).cva(undefined, { size: 'sm' }), /two\.tsx: size sm: the file has 2 cva tables \(aVariants, bVariants\): name one/)
  assert.equal(classesOf(two, tools).cva('bVariants', { size: 'sm' }), 'b b-sm')
  const compound = readSource(fixture('compound', `const xVariants = cva("x", { variants: { v: { a: "a" } }, compoundVariants: [{ v: "a", class: "z" }] })`))
  assert.throws(() => classesOf(compound, tools).cva('xVariants', { v: 'a' }), /compound\.tsx: cva xVariants: has compoundVariants/)
})

test('a refused cva is counted: a nameless lookup beside one good and one refused table throws, and a file with only a refused table says why', { skip: needTs }, () => {
  const mixed = readSource(
    fixture('mixed', `const buttonVariants = cva("b", { variants: { size: { sm: "b-sm" } }, compoundVariants: [{ size: "sm", class: "z" }] })\nconst iconVariants = cva("icon", { variants: { size: { sm: "size-3" } } })`),
  )
  assert.throws(() => classesOf(mixed, tools).cva(undefined, { size: 'sm' }), /mixed\.tsx: size sm: the file has 2 cva tables \(iconVariants, buttonVariants\): name one/)
  assert.throws(() => classesOf(mixed, tools).cva('buttonVariants', { size: 'sm' }), /cva buttonVariants: has compoundVariants/)
  assert.equal(classesOf(mixed, tools).cva('iconVariants', { size: 'sm' }), 'icon size-3')
  const only = readSource(fixture('only', `const xVariants = cva("x", { variants: { v: { a: "a" } }, compoundVariants: [] })`))
  assert.throws(() => classesOf(only, tools).variant('a', 'b'), /only\.tsx: cva xVariants: has compoundVariants/)
})

test('className: cn(...) in useRender is read under its state.slot, and a cva call in it is a `via`', { skip: needTs }, () => {
  const src = readSource(
    fixture(
      'render',
      `const rVariants = cva("r", { variants: { size: { sm: "r-sm" } } })
       const A = () => useRender({ props: mergeProps({ className: cn("cn-link", className) }, props), state: { slot: "link" } })
       const B = () => useRender({ props: mergeProps({ className: cn(rVariants({ size }), className) }, props), state: { slot: "box" } })`,
    ),
  )
  assert.equal(classesOf(src, tools).slot('link'), 'cn-link')
  assert.throws(() => classesOf(src, tools).slot('box'), /render\.tsx: slot "box" takes the classes of rVariants/)
  assert.equal(classesOf(src, tools).cva('rVariants', { size: 'sm' }), 'r r-sm')
})

test('the same data-slot on two parts that differ: asking without an index throws; with one it reads that part', { skip: needTs }, () => {
  const src = readSource(
    fixture('dup', `export const A = () => <><div data-slot="x" className={cn("cn-one", className)} /><div data-slot="x" className={cn("cn-two", className)} /></>`),
  )
  assert.throws(() => classesOf(src, tools).slot('x'), /dup\.tsx: slot "x" is on 2 parts that differ/)
  assert.equal(classesOf(src, tools).slot('x', 1), 'cn-two')
})

test('a part drawn through a render prop is refused: its classes are on another element', { skip: needTs }, () => {
  const src = readSource(
    fixture('rp', `export const A = () => <Close data-slot="close" render={<Button className="cn-close" />}>x</Close>\nexport const B = () => <Button className={cn("cn-link", className)} render={<a data-slot="link" />} />`),
  )
  assert.throws(() => classesOf(src, tools).slot('close'), /rp\.tsx: slot "close": is drawn through a render prop/)
  assert.throws(() => classesOf(src, tools).slot('link'), /slot "link": is drawn through a render prop/)
})

test('a data-slot that is not a string, or one the reader missed, is a problem', { skip: needTs }, () => {
  const src = readSource(fixture('dyn', `export const A = ({ s }) => <div data-slot={s} className="x" />`))
  assert.match(src.problems.join('\n'), /dyn\.tsx: a data-slot: is not a string literal/)
})

// ---------- every Base file the kit draws ----------
const FILES = 'marker table dialog sheet drawer menubar navigation-menu alert-dialog accordion native-select progress field item input-group checkbox radio-group switch collapsible card badge input textarea kbd label separator skeleton spinner pagination breadcrumb avatar aspect-ratio button empty alert button-group carousel toggle toggle-group tabs trace code-block questionnaire'.split(' ')

/** What the reader cannot read in these files, by reason. Each is a part drawn through a `render` prop (Base UI's way to put a Button inside a Close or a link): its classes sit on the render element or on its parent. A recipe that needs one needs the reader taught first. */
const RECORDED_THROWS: Record<string, string[]> = {
  dialog: ['slot:dialog-close'],
  'alert-dialog': ['slot:alert-dialog-cancel'],
  sheet: ['slot:sheet-close'], // the close X is a Button drawn through `render`, as the dialog's
  pagination: ['slot:pagination-link'],
}

/** A part's classes name it (`cn-card-title`), but for these, where shadcn names the class after another thing or has none. A read that gives a slot another part's classes shows here. */
const NOT_NAMED_BY_SLOT: Record<string, string[]> = {
  progress: ['progress'], // cn-progress-root
  'native-select': ['native-select-option', 'native-select-optgroup'], // the option's own classes
  separator: ['separator'],
  spinner: ['spinner'],
  'aspect-ratio': ['aspect-ratio'],
  'input-group': ['input-group-control'], // cn-input-group-input and cn-input-group-textarea
  carousel: ['carousel', 'carousel-content', 'carousel-item'], // none of the three has a cn-* name
  field: ['field-label'], // the second field-label is cn-field-title
  drawer: ['drawer-viewport', 'drawer-content', 'drawer-header', 'drawer-footer'], // Base UI's viewport holds its own classes (fixed inset-0); content, header and footer are cn-drawer-<part>-base
  'code-block': ['code-block-line-content'], // a bare `min-w-0` span in the line
}

let sources: Map<string, Source> | undefined
const read = (f: string) => (sources ??= new Map()).get(f) ?? (sources.set(f, readSource(join(UI(), `${f}.tsx`))), sources.get(f)!)

for (const f of FILES) {
  test(`${f}.tsx: reads every part, or throws with the slot (and each part is the part it is named for)`, { skip: needSrc }, () => {
    const src = read(f)
    const bad = [...src.bad.keys()].sort()
    assert.deepEqual(bad, RECORDED_THROWS[f] ?? [], `${f}: the parts the reader cannot read: ${src.problems.join(' | ')}`)
    for (const [slot, parts] of src.slots) {
      if (bad.includes(`slot:${slot}`)) continue
      for (const [i, p] of parts.entries()) {
        if (p.bare || p.via || NOT_NAMED_BY_SLOT[f]?.includes(slot)) continue
        assert.ok(p.classes.split(/\s+/).includes(`cn-${slot}`), `${f}: slot ${slot}[${i}] holds "${p.classes}": not its own classes`)
      }
    }
  })
}

// Known class strings, copied from the source text of each file: the reader returns exactly these.
const KNOWN: [file: string, slot: string, classes: string, nth?: number][] = [
  ['table', 'table-container', 'cn-table-container'],
  ['table', 'table', 'cn-table'],
  ['table', 'table-row', 'cn-table-row has-aria-expanded:bg-muted/50'],
  ['dialog', 'dialog-footer', 'cn-dialog-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'],
  ['dialog', 'dialog-header', 'cn-dialog-header flex flex-col'],
  ['dialog', 'dialog-title', 'cn-dialog-title cn-font-heading'],
  ['alert-dialog', 'alert-dialog-media', 'cn-alert-dialog-media'],
  ['alert-dialog', 'alert-dialog-action', 'cn-alert-dialog-action'],
  ['accordion', 'accordion', 'cn-accordion flex w-full flex-col'],
  ['accordion', 'accordion-content', 'cn-accordion-content overflow-hidden'],
  ['native-select', 'native-select-option', 'bg-[Canvas] text-[CanvasText]'],
  ['progress', 'progress', 'cn-progress-root flex flex-wrap gap-3'],
  ['progress', 'progress-indicator', 'cn-progress-indicator h-full transition-all'],
  ['field', 'field-content', 'cn-field-content group/field-content flex flex-1 flex-col leading-snug'],
  ['field', 'field-label', 'cn-field-title flex w-fit items-center', 1],
  ['item', 'item-content', 'cn-item-content flex flex-1 flex-col [&+[data-slot=item-content]]:flex-none'],
  ['item', 'item-header', 'cn-item-header flex basis-full items-center justify-between'],
  ['input-group', 'input-group-control', 'cn-input-group-textarea flex-1 resize-none', 1],
  ['input-group', 'input-group', 'group/input-group cn-input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto'],
  ['checkbox', 'checkbox-indicator', 'cn-checkbox-indicator grid place-content-center text-current transition-none'],
  ['radio-group', 'radio-group', 'cn-radio-group w-full'],
  ['switch', 'switch-thumb', 'cn-switch-thumb pointer-events-none block ring-0 transition-transform'],
  ['card', 'card', 'cn-card group/card flex flex-col'],
  ['card', 'card-footer', 'cn-card-footer flex items-center'],
  ['card', 'card-action', 'cn-card-action col-start-2 row-span-2 row-start-1 self-start justify-self-end'],
  ['input', 'input', 'cn-input w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'],
  ['textarea', 'textarea', 'cn-textarea flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50'],
  ['kbd', 'kbd-group', 'cn-kbd-group inline-flex items-center'],
  ['label', 'label', 'cn-label flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed'],
  ['separator', 'separator', 'shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch'],
  ['skeleton', 'skeleton', 'cn-skeleton animate-pulse'],
  ['spinner', 'spinner', 'size-4 animate-spin'],
  ['pagination', 'pagination-content', 'cn-pagination-content flex items-center'],
  ['breadcrumb', 'breadcrumb-list', 'cn-breadcrumb-list flex flex-wrap items-center wrap-break-word'],
  ['breadcrumb', 'breadcrumb-link', 'cn-breadcrumb-link'], // a useRender part
  ['avatar', 'avatar-group-count', 'cn-avatar-group-count relative flex shrink-0 items-center justify-center ring-2 ring-background'],
  ['aspect-ratio', 'aspect-ratio', 'relative aspect-(--ratio)'],
  ['empty', 'empty-header', 'cn-empty-header flex max-w-sm flex-col items-center'],
  ['alert', 'alert-action', 'cn-alert-action'],
  ['carousel', 'carousel', 'relative'],
  ['button-group', 'button-group-text', 'cn-button-group-text flex items-center [&_svg]:pointer-events-none'],
]
for (const [file, slot, classes, nth] of KNOWN) {
  test(`${file}.tsx: ${slot}${nth === undefined ? '' : `[${nth}]`} is "${classes.slice(0, 50)}${classes.length > 50 ? '...' : ''}"`, { skip: needSrc }, () => {
    assert.equal(classesOf(read(file), tools).slot(slot, nth).replace(/\s+/g, ' '), classes)
  })
}

test('carousel.tsx: the item and the buttons are read both ways by orientation', { skip: needSrc }, () => {
  const k = classesOf(read('carousel'), tools)
  assert.equal(k.slot('carousel-item', undefined, { 'orientation === "horizontal"': true }), 'min-w-0 shrink-0 grow-0 basis-full pl-4')
  assert.equal(k.slot('carousel-item', undefined, { 'orientation === "horizontal"': false }), 'min-w-0 shrink-0 grow-0 basis-full pt-4')
  assert.match(k.slot('carousel-previous', undefined, { 'orientation === "horizontal"': false }), /-top-12 left-1\/2 -translate-x-1\/2 rotate-90/)
})

test('the cva tables of the files that have one: names, groups and their first values', { skip: needSrc }, () => {
  const t = (f: string, name: string) => read(f).cva.get(name)!
  assert.deepEqual(Object.keys(t('button', 'buttonVariants').variants), ['variant', 'size'])
  assert.equal(t('button', 'buttonVariants').variants.size['icon-xs'], 'cn-button-size-icon-xs')
  assert.deepEqual(Object.keys(t('item', 'itemVariants').variants), ['variant', 'size'])
  assert.deepEqual([...read('item').cva.keys()], ['itemVariants', 'itemMediaVariants'])
  assert.deepEqual([...read('input-group').cva.keys()], ['inputGroupAddonVariants', 'inputGroupButtonVariants'])
  assert.equal(t('field', 'fieldVariants').variants.orientation.vertical.startsWith('cn-field-orientation-vertical'), true)
  assert.equal(t('alert', 'alertVariants').variants.variant.default, 'cn-alert-variant-default')
  assert.equal(t('badge', 'badgeVariants').base.startsWith('cn-badge group/badge'), true)
  assert.deepEqual(Object.keys(t('empty', 'emptyMediaVariants').variants.variant), ['default', 'icon'])
  assert.equal(t('button-group', 'buttonGroupVariants').variants.orientation.horizontal.startsWith('cn-button-group-orientation-horizontal'), true)
})
