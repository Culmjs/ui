import type { Plugin } from '@culmjs/core'
import { accordion } from './blocks/accordion.ts'
import { alertBlock } from './blocks/alert.ts'
import { aspectRatioBlock } from './blocks/aspect-ratio.ts'
import { emptyBlock } from './blocks/empty.ts'
import { avatarBlock, avatarGroupBlock } from './blocks/avatar.ts'
import { badge } from './blocks/badge.ts'
import { bubbleBlock } from './blocks/bubble.ts'
import { attachmentBlock } from './blocks/attachment.ts'
import { attachmentGroupBlock } from './blocks/attachment-group.ts'
import { messageBlock } from './blocks/message.ts'
import { breadcrumbBlock } from './blocks/breadcrumb.ts'
import { button } from './blocks/button.ts'
import { paginationBlock } from './blocks/pagination.ts'
import { buttonGroup } from './blocks/button-group.ts'
import { cardBlock } from './blocks/card.ts'
import { alertDialog } from './blocks/alert-dialog.ts'
import { collapsible } from './blocks/collapsible.ts'
import { dialog } from './blocks/dialog.ts'
import { checkboxBlock } from './blocks/checkbox.ts'
import { radioGroupBlock } from './blocks/radio-group.ts'
import { nativeSelectBlock } from './blocks/native-select.ts'
import { fieldBlock } from './blocks/field.ts'
import { fieldLayout } from './blocks/field-layout.ts'
import { fieldSeparator } from './blocks/field-separator.ts'
import { fieldText } from './blocks/field-text.ts'
import { formBlock } from './blocks/form.ts'
import { inputBlock } from './blocks/input.ts'
import { inputGroupBlock } from './blocks/input-group.ts'
import { itemBlock } from './blocks/item.ts'
import { itemGroupBlock } from './blocks/item-group.ts'
import { kbd } from './blocks/kbd.ts'
import { labelBlock } from './blocks/label.ts'
import { markerBlock } from './blocks/marker.ts'
import { separator } from './blocks/separator.ts'
import { switchBlock } from './blocks/switch.ts'
import { skeletonBlock } from './blocks/skeleton.ts'
import { spinnerBlock } from './blocks/spinner.ts'
import { progress } from './blocks/progress.ts'
import { table } from './blocks/table.ts'
import { textareaBlock } from './blocks/textarea.ts'
import { typography } from './blocks/typography.ts'
import { looks } from './looks.ts'
import { palette } from './palette.ts'

/** The Culm UI kit: components as blocks. Data only, no functions. */
const plugin: Plugin = {
  name: '@culmjs/ui-shadcn',
  version: 1,
  api: [2],
  runs: ['load', 'edit', 'build'],
  trust: 'declarative',
  styles: palette,
  looks,
  // shadcn's button is 36 px (h-9): under the 44 px a phone asks for, over the 24 px floor of an exception. Each block that draws one names its part (R6); Task 11 measures the rest.
  allow: [
    { rule: 'tap-target', block: 'shadcn.button', part: '$root' },
    // the badge as an <a> is 22 px tall (text-xs over 16, padding 3): shadcn's own size; the span look is no target
    { rule: 'tap-target', block: 'shadcn.badge', part: 'link' },
    { rule: 'tap-target', block: 'shadcn.marker', part: 'link' },
    // the bubble's link content is 40.75 px tall (text-sm over 22.75, py-2, border 1); the confirm look's button is shadcn's ghost xs, 24 px
    { rule: 'tap-target', block: 'shadcn.bubble', part: 'link' },
    { rule: 'tap-target', block: 'shadcn.bubble', part: 'action' },
    // the message footer's buttons are shadcn's ghost icon button, 36 px
    { rule: 'tap-target', block: 'shadcn.message', part: 'a1' },
    { rule: 'tap-target', block: 'shadcn.message', part: 'a2' },
    { rule: 'tap-target', block: 'shadcn.message', part: 'a3' },
    // the attachment's actions are shadcn's ghost icon-xs button, 24 px, and its trigger is a transparent link over the card
    { rule: 'tap-target', block: 'shadcn.attachment', part: 'a1' },
    { rule: 'tap-target', block: 'shadcn.attachment', part: 'a2' },
    { rule: 'tap-target', block: 'shadcn.attachment', part: 'trigger' },
    // the group's cards carry the same buttons with their ids numbered (a11 to a25, trigger1 to trigger5: hidden, as the single card's), the first three cards on the group look and all five on the gallery's
    ...[1, 2, 3, 4, 5].flatMap((k) => ['a1', 'a2', 'trigger'].map((p) => ({ rule: 'tap-target' as const, block: 'shadcn.attachment-group', part: `${p}${k}` }))),
    // the breadcrumb's links are text, 20 px tall (text-sm over 20), shadcn's own size. These two entries do nothing: core's tap floor is 24 px (FLOOR.tapSide), so an allow cannot cover a 20 px side and the findings stay (gap tap-floor, pinned in __browser__/kit.spec.ts)
    { rule: 'tap-target', block: 'shadcn.breadcrumb', part: 'l1a' },
    { rule: 'tap-target', block: 'shadcn.breadcrumb', part: 'l2a' },
    // pagination: the number buttons are 36 px squares (shadcn's size-9); Previous and Next are the 36 px ghost button (the word's, wide, and the phone's, 40 px)
    ...['n1', 'n2', 'n3', 'pvd', 'pvm', 'nxd', 'nxm'].map((part) => ({ rule: 'tap-target' as const, block: 'shadcn.pagination', part })),
    { rule: 'tap-target', block: 'shadcn.button-group', part: 'b1' },
    { rule: 'tap-target', block: 'shadcn.button-group', part: 'b2' },
    { rule: 'tap-target', block: 'shadcn.button-group', part: 'b3' },
    { rule: 'tap-target', block: 'shadcn.card', part: 'action' },
    { rule: 'tap-target', block: 'shadcn.card', part: 'cardaction' },
    { rule: 'tap-target', block: 'shadcn.empty', part: 'action' },
    { rule: 'tap-target', block: 'shadcn.item', part: 'action' },
    { rule: 'tap-target', block: 'shadcn.item-group', part: 'i1action' },
    { rule: 'tap-target', block: 'shadcn.item-group', part: 'i2action' },
    { rule: 'tap-target', block: 'shadcn.item-group', part: 'i3action' },
    { rule: 'tap-target', block: 'shadcn.form', part: 'submit' },
    // the horizontal and responsive Field's button is shadcn's default (36 px)
    { rule: 'tap-target', block: 'shadcn.field-layout', part: 'action' },
    // the input group's button is 24 px tall (h-6): shadcn's own size, at the 24 px floor of an exception
    { rule: 'tap-target', block: 'shadcn.input-group', part: 'action' },
    // the dialog's trigger, Cancel and Save changes are shadcn's outline, outline and default buttons, 36 px; the close X is a 16 px square (gap tap-floor: the allow does nothing under the 24 px floor)
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'trigger' },
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'cancel' },
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'save' },
    // the footer's Close button (showCloseButton) is the outline button, 36 px
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'dismiss' },
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'close' },
    // the alert dialog's trigger and Cancel are the outline button and Continue the default button, 36 px
    { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'trigger' },
    { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'cancel' },
    { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'action' },
  ],
  blocks: [accordion, alertBlock, alertDialog, aspectRatioBlock, attachmentBlock, attachmentGroupBlock, avatarBlock, avatarGroupBlock, badge, breadcrumbBlock, bubbleBlock, button, buttonGroup, cardBlock, checkboxBlock, collapsible, dialog, emptyBlock, fieldBlock, fieldLayout, fieldSeparator, fieldText, formBlock, inputBlock, inputGroupBlock, itemBlock, itemGroupBlock, labelBlock, kbd, markerBlock, messageBlock, separator, skeletonBlock, spinnerBlock, progress, radioGroupBlock, nativeSelectBlock, paginationBlock, switchBlock, table, textareaBlock, typography],
}

export default plugin

export { COLOURS } from './tokens.ts'
export { DESTRUCTIVE_TINT } from './palette.ts'
