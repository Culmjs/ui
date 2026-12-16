import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { styleOf } from './button.ts'
import { closeButton, layer, text } from './dialog.ts'

// shadcn.alert-dialog: shadcn v4 (new-york) alert-dialog.tsx at c666d3cf, with the docs demo's content (alert-dialog-demo: "Are you absolutely sure?", Cancel and Continue), size default.
// It is the dialog's layer, overlay and content (see dialog.ts: the overlay node, OVERLAY, the 16 px frame) with an alert dialog's header and footer, and no close X:
// header `grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center` (left aligned from 640 px), title `text-lg font-semibold` (28 px line), description `text-sm text-muted-foreground`,
// footer `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end` of AlertDialogCancel (the outline button) and AlertDialogAction (the default button): both exact shadcn buttons (R6, `styleOf`).
// Cancel closes the dialog (a command, so it has no link: core refuses both, validate/tree.ts:2013). Continue is a link (default: the home page): a native dialog has no handler to run, and a click that goes nowhere would be a dead button.
// Not drawn: size sm (`data-size="sm"`: max-w-xs, a two column footer) and AlertDialogMedia (SOURCE.md, Gaps).
const tree: Node = {
  id: 'root',
  kind: 'column',
  name: 'Alert dialog',
  slot: {},
  children: [
    { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Show Dialog', command: 'show-modal', opens: 'panel' }, style: styleOf('outline') },
    layer('Alert dialog', [
        {
          id: 'header',
          kind: 'column',
          name: 'Header',
          slot: {},
          style: { base: { gap: 6 }, phone: { textAlign: 'center' } },
          children: [
            text('title', 'Title', 'h2', 'Are you absolutely sure?', { size: 18, lineHeight: 28 / 18, weight: 600, color: c('foreground'), margin: 0 }),
            text('description', 'Description', 'p', 'This action cannot be undone. This will permanently delete your account and remove your data from our servers.', { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') }),
          ],
        },
        {
          id: 'footer',
          kind: 'row',
          name: 'Footer',
          slot: {},
          style: { base: { gap: 8, justify: 'end' }, phone: { direction: 'column' } },
          children: [
            closeButton('cancel', 'Cancel', 'Cancel', 'outline', 1),
            { id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Continue', link: { page: '/' } }, style: { ...styleOf('default'), phone: { width: 'fill', order: 0 } } },
          ],
        },
    ]),
  ],
}

const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export const alertDialog: BlockDef = {
  id: 'shadcn.alert-dialog',
  version: 1,
  name: 'Alert dialog',
  category: 'containers',
  guide:
    'A button that opens a modal alert: overlay, title, description, Cancel and Continue. Site only: a surface refuses a layer. Settings: label (the trigger), title, description, cancelLabel, actionLabel, actionLink (where Continue goes, the home page at first). Cancel closes it and takes no link. Escape and Cancel close it and return focus to the trigger; there is no close X.',
  looks: [{ id: 'default', name: 'Default', tree }],
  settings: [
    text1('label', 'Trigger label', 'trigger.props.label'),
    text1('title', 'Title', 'title.props.runs'),
    text1('description', 'Description', 'description.props.runs'),
    text1('cancelLabel', 'Cancel label', 'cancel.props.label'),
    text1('actionLabel', 'Action label', 'action.props.label'),
    { key: 'actionLink', label: 'Action link', type: 'link', actions: [{ do: 'set', path: 'action.props.link' }] },
  ],
}
