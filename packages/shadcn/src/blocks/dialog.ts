import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { c, ringOf, type Hex } from '../palette.ts'
import { buttonKit } from './button.ts'
import type { ButtonVariant } from '../styles/button.ts'
import { fieldKit } from './field.ts'
import { dialogValues } from '../styles/dialog.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.dialog: shadcn v4 (new-york) dialog.tsx at c666d3cf, with the docs demo's content (dialog-demo: Edit profile, Cancel and Save changes). A native modal <dialog> (core's `dialog` layer) gives the focus trap, Escape and the return of focus, and no script.
// The dialog IS shadcn's DialogContent (`layer` below): `grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-lg border bg-background p-6 shadow-lg sm:max-w-lg`, centred (the browser centres a modal dialog), 512 px wide at most, and `fade-in-0 zoom-in-95` / `fade-out-0 zoom-out-95` in 200 ms (`opening`, `scale`).
// shadcn's overlay is a node (`fixed inset-0 bg-black/50`, fading with the content). The kit's is the browser's own `::backdrop`, which core's `backdrop: '#00000080'` paints over the whole screen and fades with the dialog's timing (`compile/opening.ts:79-90`, `backdropRules` at 952ca886): no node, and no compensation for the browser's own 10% dim, which the author rule replaces.
// Header `flex flex-col gap-2 text-center sm:text-left`, title `text-lg leading-none font-semibold`, description `text-sm text-muted-foreground`, footer `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end`, close `absolute top-4 right-4 rounded-xs opacity-70 hover:opacity-100` over a 16 px X.
// The footer's buttons close the dialog (a command), and core allows a link on a close button only since pack 25052801; the kit has not added the setting (gap dialog-close-link), so they have a label setting and no link setting.
// `sm` is 640 px in Tailwind and core's phone layer ends at 600 px: the panel stops at 512 px from 545 px, where shadcn's is calc(100% - 2rem) to 639 px, and the phone arrangement (centred header, stacked full-width footer with Save first) ends at 600 px, not 640 (gap dialog-sm-breakpoint).
// Built from the style's table (styles/dialog.ts): nova and rhea draw the style's button, field and ring, and the close X is the style's ghost icon button.
export const px = (n: number) => ({ n, unit: 'px' as const })
export const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

// Tailwind's shadow-xl (rhea): two layers, black at 10%.
const shadowXl = [{ x: 0, y: 20, blur: 25, spread: -5, color: '#0000001a' as Hex }, { x: 0, y: 8, blur: 10, spread: -6, color: '#0000001a' as Hex }]

/** The parts a modal dialog and an alert dialog share, in a style. */
export function dialogParts(style: StyleName) {
  const v = dialogValues[style]
  const { styleOf } = buttonKit(style)

  /** A button of the dialog's footer: the exact shadcn button of its variant (R6, `styleOf`) and the native command. On a phone it is full width, in the order a `flex-col-reverse` gives (the phone layer is all it adds). */
  const closeButton = (id: string, name: string, label: string, variant: ButtonVariant, order: number, hidden = false): Node => {
    const st = { ...styleOf(variant), phone: { width: 'fill' as const, order } }
    if (hidden) st.base = { ...st.base, hidden: true }
    return { id, kind: 'button', name, slot: {}, props: { label, command: 'close', opens: 'panel' }, style: st }
  }

  // new-york: `absolute top-4 right-4 rounded-xs opacity-70 hover:opacity-100` over a 16 px X, its own button; nova and rhea: the ghost icon-sm Button at `absolute top-2 right-2` (rhea top-4 right-4 bg-secondary)
  const closeX = (): Node => {
    const props = { label: 'Close', command: 'close', opens: 'panel', icon: 'close', iconOnly: true }
    if (v.close === 'raw')
      return {
        id: 'close',
        kind: 'button',
        name: 'Close',
        slot: {},
        props,
        style: {
          base: { position: 'absolute', inset: { top: px(v.closeInset), right: px(v.closeInset) }, size: 16, width: px(16), height: px(16), padding: 0, radius: 2, color: c('foreground'), opacity: 0.7, transition: { what: 'opacity', ms: 150, ease: 'smooth' } },
          hover: { opacity: 1 },
          focus: { shadow: [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }, { x: 0, y: 0, blur: 0, spread: 4, color: c('ring') }] },
        },
      }
    const st = styleOf('ghost', 'icon-sm')
    st.base = { ...st.base, position: 'absolute', inset: { top: px(v.closeInset), right: px(v.closeInset) }, ...(v.closeBg ? { bg: c(v.closeBg) } : {}) }
    return { id: 'close', kind: 'button', name: 'Close', slot: {}, props, style: st }
  }

  /** nova's footer: `bg-muted/50 -mx-4 -mb-4 rounded-b-xl border-t p-4`, the band running to the content's edges (the content keeps its padding, the band takes it back). */
  const band = () => ({ padding: v.pad, bg: c('muted-50'), borderTop: { width: 1, color: c('border') }, radius: [0, 0, v.radius, v.radius] as [number, number, number, number], margin: [0, -v.pad, -v.pad, -v.pad] as [number, number, number, number] })
  const footerBase = (): Record<string, unknown> => ({ gap: 8, justify: 'end', ...(v.footer === 'band' ? band() : {}) })

  /**
   * The modal dialog as the panel itself (core beta.10: `backdrop`, `maxHeight`, `closedBy`, `opening` on a dialog layer). Shared with shadcn.alert-dialog, which passes no `closedBy`: the dialog is `any` (Escape and a click outside close it, as Radix's Dialog does; a browser without `closedBy` closes it on Escape only), and a modal dialog with no `closedBy` is `closerequest`, which is Radix's AlertDialog.
   * `size: 13` is the width: the browser clamps a modal dialog to `max-width: calc(100% - 6px - 2em)` and core has no calc(), no auto width and no side inset that stretches a width (decl.ts: `width` is fit, fill or a size), so the font size is the one lever that gives shadcn's `calc(100% - 2rem)` (2em at 13 px is 26 px, plus the browser's 6, is 32). Every text, button and field below sets its own size (a unit test holds that), and a site whose `styles.textRange` starts above 13 refuses the block, and text a site adds inside with no size inherits the 13 (both costs: gap dialog-width-font-size).
   * `maxHeight: 2000px` replaces the browser's own `max-height: calc(100% - 6px - 2em)`: shadcn's content has no max height and core has no `none` (decl.ts: a size), so the largest size stands in; the box grows with its content, as shadcn's does; content taller than 2,000 px is squeezed (shadcn's has no limit). `overflow: visible` replaces the browser's `auto` on a modal dialog, which put the alert dialog's media square 11 px off.
   * No `inset`, `move` or `margin`: the browser centres a modal dialog (`inset: 0; margin: auto`), which draws shadcn's fixed 50% and half-size lift to the pixel. With `top: 50%` instead (the first try) a dialog taller than half the screen is pushed up by the over-constrained `bottom: 0` (Chrome 159: 62 px at 390 x 300).
   */
  const ring = v.edge === 'ring' ? ringOf(v.ring as 'card-ring') : undefined
  const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(v.shadow === 'xl' ? shadowXl : [])]
  const layer = (name: string, inner: Node[], closedBy?: 'any', width = v.width): Node => ({
    id: 'panel',
    kind: 'column',
    name,
    slot: { align: 'start' },
    props: closedBy ? { layer: 'dialog', closedBy } : { layer: 'dialog' },
    style: {
      base: {
        width: px(width),
        maxHeight: px(2000),
        size: 13,
        padding: v.pad,
        gap: v.gap,
        radius: v.radius,
        bg: c(v.bg),
        color: c(v.fg),
        ...(v.edge === 'border'
          ? { border: { width: 1, color: c('border') }, shadow: { style: 'shadcn-shadow-lg' } }
          : { shadow: ringShadow(ring!.light) }),
        backdrop: v.backdrop,
        overflow: 'visible',
        opacity: 0,
        scale: 0.95,
        transition: { what: 'all', ms: v.ms, ease: 'out', opening: true },
      },
      ...(ring?.dark ? { dark: { shadow: ringShadow(ring.dark) } } : {}),
      open: { opacity: 1, scale: 1 },
    },
    children: inner,
  })

  return { v, styleOf, closeButton, closeX, footerBase, layer }
}

/** shadcn.dialog in a style. */
export function dialogKit(style: StyleName): BlockDef {
  const { v, styleOf, closeButton, closeX, footerBase, layer } = dialogParts(style)
  const { fieldTree } = fieldKit(style)

  // The demo's body, `grid gap-4` of two `grid gap-3` rows of a Label (`leading-none`) and an Input: a core form (a field must sit inside one, validate/tree.ts:1688-1692) of two fields, hidden at first (`fields`). nova and rhea: a FieldGroup of two Fields (the style's Field gap, 8 and 12, against the 4 px core fixes: gap field-label-gap).
  // shadcn's rows are 12 px apart and a core field's `gap` is the style's own (v.fieldGap); the demo's default values ("Pedro Duarte", "@peduarte") are not here, a field has no value prop (document/kinds.ts:683-715; gap dialog-field-value).
  // Username posts as `username`: a form's explicit post names are unique (validate/origins.ts:185-193).
  // A field's `name` is its role (name, email, subject or message, document/kinds.ts:689) and only `name` and `email` get an autocomplete (compile/elementsForm.ts:343-349), so Username takes the role `subject`: no autocomplete="name" to fill a full name into it. Its post is `username`.
  const demoField = (id: string, name: string, label: string, role: string, post?: string): Node => {
    const n = fieldTree(id, name, { name: role, label, ...(post ? { post } : {}) })
    n.required = false
    n.style!.base = { ...n.style!.base, gap: v.fieldGap, ...(style === 'new-york' ? { lineHeight: 1 } : {}) }
    return n
  }
  const body: Node = {
    id: 'body',
    kind: 'form',
    name: 'Fields',
    slot: {},
    props: { formId: 'profile' },
    // an optional part (`fields`), absent at first: `required: false`, as a form the page might hide is refused otherwise (validate/required.ts:234-256)
    required: false,
    style: { base: { gap: v.bodyGap } },
    children: [demoField('fullname', 'Name', 'Name', 'name'), demoField('username', 'Username', 'Username', 'subject', 'username')],
  }

  const tree: Node = {
    id: 'root',
    kind: 'column',
    name: 'Dialog',
    slot: {},
    children: [
      { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Dialog', command: 'show-modal', opens: 'panel' }, style: styleOf('outline') },
      layer('Dialog', [
        {
          id: 'header',
          kind: 'column',
          name: 'Header',
          slot: {},
          style: { base: { gap: v.headerGap }, ...(v.headerCentre ? { phone: { textAlign: 'center' } } : {}) },
          children: [
            text('title', 'Title', 'h2', 'Edit profile', { size: v.title.size, lineHeight: v.title.lineHeight, weight: v.title.weight, color: c(v.fg), margin: 0 }),
            text('description', 'Description', 'p', "Make changes to your profile here. Click save when you're done.", { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') }),
          ],
        },
        body,
        {
          id: 'footer',
          kind: 'row',
          name: 'Footer',
          slot: {},
          style: { base: footerBase(), phone: { direction: 'column' } },
          // DialogFooter's `showCloseButton` (false at first): a third button, the outline Close, last in the footer, so first on a phone (`flex-col-reverse`).
          children: [closeButton('cancel', 'Cancel', 'Cancel', 'outline', 2), closeButton('save', 'Save changes', 'Save changes', 'default', 1), closeButton('dismiss', 'Close button', 'Close', 'outline', 0)],
        },
        closeX(),
      ], 'any'),
    ],
  }

  const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

  return {
    id: 'shadcn.dialog',
    version: 4,
    name: 'Dialog',
    category: 'containers',
    guide:
      'A button that opens a modal dialog: dimmed backdrop, title, description, Cancel and Save changes, and a close X. Site only: a surface refuses a layer. Settings: label, title, description, cancelLabel, saveLabel, showClose (the X), footerClose (outline Close, absent until shown; footerCloseLabel works once it is), fields (Name, Username, absent until shown). Its text size of 13 only sets the width: text you add must set its own size. Escape, the buttons and the X close it.',
    // the demo's fields and the third footer button are optional parts (core's `looks[].optional` and a `choose` option's `parts`): a page that does not show them does not carry their css (2.4 to 2.7 KB)
    looks: [{ id: 'default', name: 'Default', tree, optional: ['body', 'dismiss'] }],
    settings: [
      text1('label', 'Trigger label', 'trigger.props.label'),
      text1('title', 'Title', 'title.props.runs'),
      text1('description', 'Description', 'description.props.runs'),
      text1('cancelLabel', 'Cancel label', 'cancel.props.label'),
      text1('saveLabel', 'Save label', 'save.props.label'),
      // DialogContent's `showCloseButton` (the X, shown at first) and DialogFooter's (the outline Close button, hidden at first).
      { key: 'showClose', label: 'Close X', type: 'select', options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'show', nodes: ['close'] }] },
      { key: 'footerClose', label: 'Footer close button', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'choose', options: { '': { parts: [] }, show: { parts: ['dismiss'] } }, default: '' }] },
      // the demo's Name and Username fields, between the header and the footer
      { key: 'fields', label: 'Name and Username fields', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'choose', options: { '': { parts: [] }, show: { parts: ['body'] } }, default: '' }] },
      text1('footerCloseLabel', 'Footer close label', 'dismiss.props.label'),
    ],
  }
}

export const dialog: BlockDef = dialogKit('new-york')
