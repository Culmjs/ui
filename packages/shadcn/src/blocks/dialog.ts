import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, OVERLAY, TRANSPARENT } from '../palette.ts'
import { styleOf } from './button.ts'

// shadcn.dialog: shadcn v4 (new-york) dialog.tsx at c666d3cf, with the docs demo's content (dialog-demo: Edit profile, Cancel and Save changes). A native modal <dialog> (core's `dialog` layer) gives the focus trap, Escape and the return of focus, and no script.
// The layer is full height and transparent and holds three things: an overlay node (`fixed inset-0 bg-black/50`, painted first), then the content
// (`fixed top-[50%] left-[50%] grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-lg border bg-background p-6 shadow-lg sm:max-w-lg`: a 16 px frame round it centres it on the viewport, 16 px from each edge on a phone and 512 px wide at most).
// The overlay is its own node because a modal dialog is at most the viewport less 36 px tall (the browser's `max-height: calc(100% - 6px - 2em)`, and a node has no max-height decl), so a fill on the layer would leave 18 px bands. The browser also draws its own `::backdrop` (`rgba(0,0,0,.1)`) under it: OVERLAY is sized for that (palette.ts).
// Header `flex flex-col gap-2 text-center sm:text-left`, title `text-lg leading-none font-semibold`, description `text-sm text-muted-foreground`, footer `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end`, close `absolute top-4 right-4 rounded-xs opacity-70 hover:opacity-100` over a 16 px X.
// The footer's buttons close the dialog (a command), and core refuses a button that has a command and a link (validate/tree.ts:2013), so they have a label setting and no link setting.
// `sm` is 640 px in Tailwind and core's phone layer ends at 600 px: the content stops at 512 px from 545 px, where shadcn's is calc(100% - 2rem) to 639 px, and the phone arrangement (centred header, stacked full-width footer with Save first) ends at 600 px, not 640 (gap dialog-sm-breakpoint).
const px = (n: number) => ({ n, unit: 'px' as const })
const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

/** A button of the dialog's footer: the exact shadcn button of its variant (R6, `styleOf`) and the native command. On a phone it is full width, in the order a `flex-col-reverse` gives (the phone layer is all it adds). */
export const closeButton = (id: string, name: string, label: string, variant: string, order: number): Node => ({
  id,
  kind: 'button',
  name,
  slot: {},
  props: { label, command: 'close', opens: 'panel' },
  style: { ...styleOf(variant), phone: { width: 'fill', order } },
})

const tree: Node = {
  id: 'root',
  kind: 'column',
  name: 'Dialog',
  slot: {},
  children: [
    { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open Dialog', command: 'show-modal', opens: 'panel' }, style: styleOf('outline') },
    {
      id: 'panel',
      kind: 'column',
      name: 'Dialog',
      slot: {},
      props: { layer: 'dialog' },
      style: { base: { width: 'fill', maxWidth: { n: 100, unit: '%' }, height: { n: 100, unit: 'vh' }, padding: 16, align: 'center', justify: 'center', bg: TRANSPARENT } },
      children: [
        { id: 'overlay', kind: 'column', name: 'Overlay', slot: {}, style: { base: { position: 'fixed', inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, bg: OVERLAY } } },
        {
          id: 'content',
          kind: 'column',
          name: 'Content',
          slot: {},
          style: { base: { position: 'relative', width: 'fill', maxWidth: px(512), padding: 24, gap: 16, radius: 10, bg: c('background'), color: c('foreground'), border: { width: 1, color: c('border') }, shadow: { style: 'shadcn-shadow-lg' } } },
          children: [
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
            {
              id: 'footer',
              kind: 'row',
              name: 'Footer',
              slot: {},
              style: { base: { gap: 8, justify: 'end' }, phone: { direction: 'column' } },
              children: [closeButton('cancel', 'Cancel', 'Cancel', 'outline', 1), closeButton('save', 'Save changes', 'Save changes', 'default', 0)],
            },
            {
              id: 'close',
              kind: 'button',
              name: 'Close',
              slot: {},
              props: { label: 'Close', command: 'close', opens: 'panel', icon: 'close', iconOnly: true },
              style: {
                base: { position: 'absolute', inset: { top: px(16), right: px(16) }, size: 16, width: px(16), height: px(16), padding: 0, radius: 2, color: c('foreground'), opacity: 0.7 },
                hover: { opacity: 1 },
                focus: { shadow: [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }, { x: 0, y: 0, blur: 0, spread: 4, color: c('ring') }] },
              },
            },
          ],
        },
      ],
    },
  ],
}

const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export const dialog: BlockDef = {
  id: 'shadcn.dialog',
  version: 1,
  name: 'Dialog',
  category: 'containers',
  guide:
    'A button that opens a modal dialog: overlay, title, description, Cancel and Save changes, and a close X. Site only: a surface refuses a layer. Settings: label (the trigger), title, description, cancelLabel, saveLabel; the two buttons close the dialog and take no link. Escape, Cancel, Save changes and the X close it and return focus to the trigger.',
  looks: [{ id: 'default', name: 'Default', tree }],
  settings: [
    text1('label', 'Trigger label', 'trigger.props.label'),
    text1('title', 'Title', 'title.props.runs'),
    text1('description', 'Description', 'description.props.runs'),
    text1('cancelLabel', 'Cancel label', 'cancel.props.label'),
    text1('saveLabel', 'Save label', 'save.props.label'),
  ],
}
