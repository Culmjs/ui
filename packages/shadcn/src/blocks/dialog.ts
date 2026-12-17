import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, OVERLAY, TRANSPARENT } from '../palette.ts'
import { styleOf } from './button.ts'
import { fieldTree } from './field.ts'

// shadcn.dialog: shadcn v4 (new-york) dialog.tsx at c666d3cf, with the docs demo's content (dialog-demo: Edit profile, Cancel and Save changes). A native modal <dialog> (core's `dialog` layer) gives the focus trap, Escape and the return of focus, and no script.
// The layer is full height and transparent and holds three things: an overlay node (`fixed inset-0 bg-black/50`, painted first), then the content
// (`fixed top-[50%] left-[50%] grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg sm:max-w-lg`: fixed, 50% from the top and lifted half its height (`move`, style/decl.ts:951-962), 16 px from each side and centred between them (`place`), 512 px wide at most).
// The content is fixed and moved as shadcn's is on purpose: with flex centring instead, the same pixels draw differently where a rounded corner crosses the compositor's 512 px tile edge (the alert dialog's buttons: 12 and 19 px over, `exact-alert-dialog.spec.ts`, "other design").
// The overlay is its own node because a modal dialog is at most the viewport less 36 px tall (the browser's `max-height: calc(100% - 6px - 2em)`, and a node has no max-height decl), so a fill on the layer would leave 18 px bands. The browser also draws its own `::backdrop` (`rgba(0,0,0,.1)`) under it: OVERLAY is sized for that (palette.ts).
// Header `flex flex-col gap-2 text-center sm:text-left`, title `text-lg leading-none font-semibold`, description `text-sm text-muted-foreground`, footer `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end`, close `absolute top-4 right-4 rounded-xs opacity-70 hover:opacity-100` over a 16 px X.
// The footer's buttons close the dialog (a command), and core refuses a button that has a command and a link (validate/tree.ts:2013), so they have a label setting and no link setting.
// `sm` is 640 px in Tailwind and core's phone layer ends at 600 px: the content stops at 512 px from 545 px, where shadcn's is calc(100% - 2rem) to 639 px, and the phone arrangement (centred header, stacked full-width footer with Save first) ends at 600 px, not 640 (gap dialog-sm-breakpoint).
export const px = (n: number) => ({ n, unit: 'px' as const })
export const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

/** A button of the dialog's footer: the exact shadcn button of its variant (R6, `styleOf`) and the native command. On a phone it is full width, in the order a `flex-col-reverse` gives (the phone layer is all it adds). */
export const closeButton = (id: string, name: string, label: string, variant: string, order: number, hidden = false): Node => {
  const style = { ...styleOf(variant), phone: { width: 'fill' as const, order } }
  if (hidden) style.base = { ...style.base, hidden: true }
  return { id, kind: 'button', name, slot: {}, props: { label, command: 'close', opens: 'panel' }, style }
}

/** The layer of a modal dialog: a transparent, viewport-wide <dialog> holding the overlay node and the content (`inner`), which is fixed, centred and painted over it. Shared with shadcn.alert-dialog. */
export const layer = (name: string, inner: Node[]): Node => ({
  id: 'panel',
  kind: 'column',
  name,
  slot: {},
  props: { layer: 'dialog' },
  // `opening` fades the layer in and out in 200 ms, ease out (core beta10 compile/opening.ts), the fade-in-0 / fade-out-0 of shadcn's overlay and content. shadcn's zoom-in-95 is not drawn (gap dialog-open-animation): a `scale` on the layer, the only node core can zoom, makes it the containing block of the fixed overlay and content, so the overlay would stop short of the screen's edge (18 px bands, measured), settled and mid-zoom.
  style: { base: { width: 'fill', maxWidth: { n: 100, unit: '%' }, height: { n: 100, unit: 'vh' }, bg: TRANSPARENT, opacity: 0, transition: { what: 'opacity', ms: 200, ease: 'out', opening: true } }, open: { opacity: 1 } },
  children: [
    { id: 'overlay', kind: 'column', name: 'Overlay', slot: {}, style: { base: { position: 'fixed', inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, bg: OVERLAY } } },
    {
      id: 'content',
      kind: 'column',
      name: 'Content',
      slot: { align: 'start' },
      style: { base: { position: 'fixed', inset: { top: { n: 50, unit: '%' }, right: px(16), left: px(16) }, place: 'center', move: { x: px(0), y: { n: -50, unit: '%' } }, maxWidth: px(512), padding: 24, gap: 16, radius: 10, bg: c('background'), color: c('foreground'), border: { width: 1, color: c('border') }, shadow: { style: 'shadcn-shadow-lg' } } },
      children: inner,
    },
  ],
})

// The demo's body, `grid gap-4` of two `grid gap-3` rows of a Label (`leading-none`) and an Input: a core form (a field must sit inside one, validate/tree.ts:1688-1692) of two fields, hidden at first (`fields`).
// shadcn's rows are 12 px apart and a core field fixes 4 px between its label and control (gap field-label-gap); the demo's default values ("Pedro Duarte", "@peduarte") are not here, a field has no value prop (document/kinds.ts:683-715; gap dialog-field-value).
// Username posts as `username`: a form's explicit post names are unique (validate/origins.ts:185-193).
// A field's `name` is its role (name, email, subject or message, document/kinds.ts:689) and only `name` and `email` get an autocomplete (compile/elementsForm.ts:343-349), so Username takes the role `subject`: no autocomplete="name" to fill a full name into it. Its post is `username`.
const demoField = (id: string, name: string, label: string, role: string, post?: string): Node => {
  const n = fieldTree(id, name, { name: role, label, ...(post ? { post } : {}) })
  n.required = false
  n.style!.base = { ...n.style!.base, lineHeight: 1 }
  return n
}
const body: Node = {
  id: 'body',
  kind: 'form',
  name: 'Fields',
  slot: {},
  props: { formId: 'profile' },
  // hidden at first, so `required: false`: a form or a field that the page hides is refused otherwise (validate/required.ts:234-256)
  required: false,
  style: { base: { gap: 16, hidden: true } },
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
        style: { base: { gap: 8 }, phone: { textAlign: 'center' } },
        children: [
          text('title', 'Title', 'h2', 'Edit profile', { size: 18, lineHeight: 1, weight: 600, color: c('foreground'), margin: 0 }),
          text('description', 'Description', 'p', "Make changes to your profile here. Click save when you're done.", { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') }),
        ],
      },
      body,
      {
        id: 'footer',
        kind: 'row',
        name: 'Footer',
        slot: {},
        style: { base: { gap: 8, justify: 'end' }, phone: { direction: 'column' } },
        // DialogFooter's `showCloseButton` (false at first): a third button, the outline Close, last in the footer, so first on a phone (`flex-col-reverse`).
        children: [closeButton('cancel', 'Cancel', 'Cancel', 'outline', 2), closeButton('save', 'Save changes', 'Save changes', 'default', 1), closeButton('dismiss', 'Close button', 'Close', 'outline', 0, true)],
      },
      {
        id: 'close',
        kind: 'button',
        name: 'Close',
        slot: {},
        props: { label: 'Close', command: 'close', opens: 'panel', icon: 'close', iconOnly: true },
        style: {
          base: { position: 'absolute', inset: { top: px(16), right: px(16) }, size: 16, width: px(16), height: px(16), padding: 0, radius: 2, color: c('foreground'), opacity: 0.7, transition: { what: 'opacity', ms: 150, ease: 'smooth' } },
          hover: { opacity: 1 },
          focus: { shadow: [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }, { x: 0, y: 0, blur: 0, spread: 4, color: c('ring') }] },
        },
      },
    ]),
  ],
}

const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export const dialog: BlockDef = {
  id: 'shadcn.dialog',
  version: 3,
  name: 'Dialog',
  category: 'containers',
  guide:
    'A button that opens a modal dialog: overlay, title, description, Cancel and Save changes, and a close X. Site only: a surface refuses a layer. Settings: label (the trigger), title, description, cancelLabel, saveLabel, showClose (the X), footerClose (an outline Close button), footerCloseLabel and fields (a Name and a Username field, hidden at first); the footer buttons close the dialog and take no link. Escape, the buttons and the X close it and return focus to the trigger.',
  looks: [{ id: 'default', name: 'Default', tree }],
  settings: [
    text1('label', 'Trigger label', 'trigger.props.label'),
    text1('title', 'Title', 'title.props.runs'),
    text1('description', 'Description', 'description.props.runs'),
    text1('cancelLabel', 'Cancel label', 'cancel.props.label'),
    text1('saveLabel', 'Save label', 'save.props.label'),
    // DialogContent's `showCloseButton` (the X, shown at first) and DialogFooter's (the outline Close button, hidden at first).
    { key: 'showClose', label: 'Close X', type: 'select', options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'show', nodes: ['close'] }] },
    { key: 'footerClose', label: 'Footer close button', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['dismiss'] }] },
    // the demo's Name and Username fields, between the header and the footer
    { key: 'fields', label: 'Name and Username fields', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['body'] }] },
    text1('footerCloseLabel', 'Footer close label', 'dismiss.props.label'),
  ],
}
