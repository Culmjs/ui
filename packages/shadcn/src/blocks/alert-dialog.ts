import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { buttonKit } from './button.ts'
import { BUTTON_VARIANTS } from '../styles/button.ts'
import { chooseOf, labels, paths } from './style.ts'
import { dialogParts, px, text } from './dialog.ts'
import { alertDialogValues } from '../styles/dialog.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.alert-dialog: shadcn v4 (new-york) alert-dialog.tsx at c666d3cf, with the docs demo's content (alert-dialog-demo: "Are you absolutely sure?", Cancel and Continue), size default.
// It is the dialog's panel (see dialog.ts `layer`: the dialog IS the content, core's backdrop, the 13 px font size that gives the width) with an alert dialog's header and footer, and no close X. Radix's AlertDialog closes on Escape and not on a click outside: the block sets NO `closedBy`, because a modal dialog's default (`closerequest`) is exactly that, and a browser that does not know `closedBy` behaves the same (the dialog, shared `layer`, is `any`):
// header `grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center` (left aligned from 640 px), title `text-lg font-semibold` (28 px line), description `text-sm text-muted-foreground`,
// footer `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end` of AlertDialogCancel (the outline button) and AlertDialogAction (the default button): both exact shadcn buttons (R6, `styleOf`).
// Cancel closes the dialog (a command, so it has no link setting: core allows both for a close command since 25052801, gap dialog-close-link). Continue is a link (default: the home page): a native dialog has no handler to run, and a click that goes nowhere would be a dead button.
// size `sm` (`data-size="sm"`: `max-w-xs`, the header centred at every width and the footer `grid grid-cols-2`) and AlertDialogMedia (`mb-2 inline-flex size-16 items-center justify-center rounded-md bg-muted`, its svg `size-8`; beside the title from 640 px in size default, `row-span-2`, `gap-x-6`; above it otherwise) are settings; the media is hidden at first.
// shadcn's AlertDialog has no `showCloseButton` at this commit (DialogFooter has: shadcn.dialog's `footerClose`); Cancel is the footer's close button.
export function alertDialogKit(style: StyleName): BlockDef {
  const a = alertDialogValues[style]
  const { v, styleOf, closeButton, footerBase, layer } = dialogParts(style)
  const { variants } = buttonKit(style)
  const panel = (inner: Node[]): Node => {
    const n = layer('Alert dialog', inner, undefined, a.width)
    // nova and rhea: `w-full max-w-xs` below 640 px (the phone layer ends at 600: gap alert-dialog-sm-breakpoint)
    if (a.phoneWidth) n.style!.phone = { width: px(a.phoneWidth) }
    return n
  }
  // nova and rhea: `text-balance md:text-pretty`. Balance below 768 px is core's `md` layer; `pretty` from 768 px has no decl (gap description-text-pretty), so new-york's tree is untouched
  const description = text('description', 'Description', 'p', 'This action cannot be undone. This will permanently delete your account and remove your data from our servers.', { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') })
  if (style !== 'new-york') description.style = { ...description.style, md: { balance: true } }
  const tree: Node = {
    id: 'root',
    kind: 'column',
    name: 'Alert dialog',
    slot: {},
    children: [
      { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Show Dialog', command: 'show-modal', opens: 'panel' }, style: styleOf('outline') },
      panel([
        {
          // a row from 601 px with the media beside the copy (size default), a column on a phone and for size sm (see SIZES)
          id: 'header',
          kind: 'column',
          name: 'Header',
          slot: {},
          style: { base: { direction: 'row', gap: a.headerGap, align: 'start' }, phone: { direction: 'column', gap: 6, align: 'center', textAlign: 'center' } },
          children: [
            {
              id: 'media',
              kind: 'row',
              name: 'Media',
              slot: {},
              style: { base: { width: px(a.media.size), minWidth: px(a.media.size), height: px(a.media.size), margin: [0, 0, 8, 0], radius: a.media.radius, bg: c('muted'), color: c('foreground'), justify: 'center', align: 'center' }, phone: { direction: 'row' } },
              children: [{ id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'bell' }, style: { base: { size: a.media.icon } } }],
            },
            {
              id: 'copy',
              kind: 'column',
              name: 'Copy',
              slot: {},
              style: { base: { width: 'fill', gap: 6 } },
              children: [
                text('title', 'Title', 'h2', 'Are you absolutely sure?', { size: a.title.size, lineHeight: a.title.lineHeight, weight: a.title.weight, color: c(v.fg), margin: 0 }),
                description,
              ],
            },
          ],
        },
        {
          id: 'footer',
          kind: 'row',
          name: 'Footer',
          slot: {},
          style: { base: footerBase(), phone: { direction: 'column' } },
          children: [
            closeButton('cancel', 'Cancel', 'Cancel', 'outline', 1),
            { id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Continue', link: { page: '/' } }, style: { ...styleOf('default'), phone: { width: 'fill', order: 0 } } },
          ],
        },
      ]),
    ],
  }

  // `data-size`: default is `sm:max-w-lg` (512 px) with the header beside the media from 640 px; sm is `max-w-xs` (320 px), the header always centred with the media above it, and the footer `grid grid-cols-2`: the two buttons side by side in the order they are written, at every width, one column each (`grow`, which is `flex: 1 1 0%`).
  const sizesOf = (a: { width: number; smPad: boolean }): Record<string, Record<string, unknown>> => ({
    default: {
      'panel.style.base.width': px(a.width),
      'header.style.base.direction': 'row',
      'header.style.base.gap': 24,
      'header.style.base.align': 'start',
      'footer.style.phone.direction': 'column',
      'cancel.style.phone.order': 1,
      ...(a.smPad ? { 'action.style.base.padding': [8, 16, 8, 16] } : {}),
    },
    // `w-full max-w-xs`: the viewport wide up to 320 px, even on a 320 px screen (the default's `max-w-[calc(100%-2rem)]` leaves 16 px each side). `maxWidth: fill` lifts the browser's own clamp.
    sm: {
      'panel.style.base.width': px(320),
      'panel.style.base.maxWidth': 'fill',
      'header.style.base.gap': 6,
      'header.style.base.align': 'center',
      'header.style.base.textAlign': 'center',
      'footer.style.phone.direction': 'row',
      'cancel.style.phone.order': 0,
      'cancel.slot.grow': 1,
      'action.slot.grow': 1,
      // `flex: 1 1 0%` shares the width left after each item's padding and border, and the outline button has a 1 px border on each side that the default button has not (a grid's `1fr` tracks do not mind): the default button takes 1 px more padding a side, and its text, centred, does not move
      ...(a.smPad ? { 'action.style.base.padding': [8, 17, 8, 17] } : {}),
    },
  })
  const SIZES = sizesOf(a)

  // The variant of a button: one choose over shadcn.button's layers (R6), written to that button's own paths, as button-group does. A variant clears the paths the others write, so changing it leaves no border or shadow of the last one.
  const variantOf = (id: string, key: string, label: string, first: string): Setting => ({ key, label, type: 'select', options: labels(Object.fromEntries(BUTTON_VARIANTS.map((v) => [v, 1]))), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(BUTTON_VARIANTS.map((v) => [v, paths(variants[v], id)]))), default: first }] })

  const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.alert-dialog',
    version: 4,
    name: 'Alert dialog',
    category: 'containers',
    guide:
      'A modal alert: dimmed backdrop, title, description, Cancel and Continue. Site only: a surface refuses a layer. Settings: label (the trigger), title, description, cancelLabel, actionLabel, actionLink (home at first), cancelVariant, actionVariant (any button variant; sm fits the pair), size (default or sm), media (icon square, absent until shown), icon. Cancel closes it and takes no link. Its text size of 13 only sets the width: text you add must set its own size.',
    // the media square is an optional part (core's `looks[].optional` and a `choose` option's `parts`): a page that does not show it does not carry its css (about 450 B). `icon` names its icon once it is shown.
    looks: [{ id: 'default', name: 'Default', tree, optional: ['media'] }],
    settings: [
      text1('label', 'Trigger label', 'trigger.props.label'),
      text1('title', 'Title', 'title.props.runs'),
      text1('description', 'Description', 'description.props.runs'),
      text1('cancelLabel', 'Cancel label', 'cancel.props.label'),
      text1('actionLabel', 'Action label', 'action.props.label'),
      { key: 'size', label: 'Size', type: 'select', options: [{ label: 'Default', value: 'default' }, { label: 'Small', value: 'sm' }], actions: [{ do: 'choose', options: chooseOf(SIZES), default: 'default' }] },
      { key: 'media', label: 'Media', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'choose', options: { '': { parts: [] }, show: { parts: ['media'] } }, default: '' }] },
      text1('icon', 'Media icon', 'icon.props.name'),
      variantOf('cancel', 'cancelVariant', 'Cancel variant', 'outline'),
      variantOf('action', 'actionVariant', 'Action variant', 'default'),
      { key: 'actionLink', label: 'Action link', type: 'link', actions: [{ do: 'set', path: 'action.props.link' }] },
    ],
  }
}

export const alertDialog: BlockDef = alertDialogKit('new-york')
