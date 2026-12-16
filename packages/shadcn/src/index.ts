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

type Allow = NonNullable<Plugin['allow']>[number]
const allowParts = (rule: Allow['rule'], block: string, ...parts: string[]): Allow[] => parts.map((part) => ({ rule, block, part }))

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
    // no entry for the badge's link (22 px), the marker's link (20 px) and the breadcrumb's links (20 px): shadcn's own sizes, under the 24 px floor (FLOOR.tapSide) an allow cannot lower, so culm check reports them (gap tap-floor)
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
    // the group's cards carry the same buttons with their ids numbered: the group look draws the three cards' ghost icon-xs buttons (a21 to a23, 24 px); every other button of the block (a11 to a15, a24, a25, trigger1 to trigger5) is hidden in both looks, so none is ever read
    ...allowParts('tap-target', 'shadcn.attachment-group', 'a21', 'a22', 'a23'),
    // pagination: the number buttons are 36 px squares (shadcn's size-9); Previous and Next on a phone are the 40 px ghost button. The word buttons (pvd, nxd) are hidden on a phone, the only layout tap-target reads (measure/checks.ts:667), so they have no entry
    ...allowParts('tap-target', 'shadcn.pagination', 'n1', 'n2', 'n3', 'pvm', 'nxm'),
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
    // the dialog's trigger, Cancel and Save changes are shadcn's outline, outline and default buttons, 36 px; the close X is a 16 px square, under the 24 px floor, so it has no entry (gap tap-floor)
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'trigger' },
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'cancel' },
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'save' },
    // the footer's Close button (showCloseButton) is the outline button, 36 px
    { rule: 'tap-target', block: 'shadcn.dialog', part: 'dismiss' },
    // the alert dialog's trigger and Cancel are the outline button and Continue the default button, 36 px
    { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'trigger' },
    { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'cancel' },
    { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'action' },
    // Task 11: the other rules culm check measured on every composition of every block (packages/base/gate/reference/SOURCE.md, "Check exceptions"). A part under the contrast floor (3:1) has no entry: the attachment's title and trigger, the item's cover and the disabled input group's addon and button (gaps contrast-shimmer, contrast-hidden-label, contrast-disabled-addon)
    // text: contrast of 3:1 to 4.5:1, shadcn's own colours (muted-foreground on its fills, destructive/80 and /90, the 50% opacity of a disabled control)
    ...allowParts('contrast', 'shadcn.attachment', 'description'),
    ...allowParts('contrast', 'shadcn.avatar', 'initials'),
    ...allowParts('contrast', 'shadcn.avatar-group', 'a1t', 'a2t', 'a3t', 'countt'),
    ...allowParts('contrast', 'shadcn.bubble', 'content', 'content2', 'content3', 'link'),
    ...['checkbox', 'field', 'label', 'native-select', 'radio-group', 'switch'].flatMap((b) => allowParts('contrast', `shadcn.${b}`, '$root')),
    ...allowParts('contrast', 'shadcn.item', 'description'),
    ...allowParts('contrast', 'shadcn.item-group', 'i1description', 'i2description', 'i3description'),
    ...allowParts('contrast', 'shadcn.kbd', 'label', 'label2', 'label3'),
    ...allowParts('contrast', 'shadcn.message', 'content', 'content2', 'initials', 'initials2'),
    // the bubble's reactions are the emoji shadcn's reaction buttons hold
    ...allowParts('emoji-icon', 'shadcn.bubble', 'r1', 'r2'),
    // the attachment's title while uploading or processing is shadcn's shimmer: a gradient clipped to the letters
    ...allowParts('gradient-text', 'shadcn.attachment', 'title'),
    // a list's bullet is a 5 px dot placed 17 px left of its item, in the list's padding (shadcn's `ul` is `ml-6 list-disc`)
    ...allowParts('overflow', 'shadcn.typography', 'i1d', 'i2d', 'i3d'),
    // overlaps shadcn draws on purpose: a trigger or cover link over its card, avatars stacked, a badge on an avatar, reactions under a bubble, inline code in a paragraph. A finding names both nodes, so each part has its own entry
    ...allowParts('overlap', 'shadcn.attachment', 'actions', 'content', 'hbox', 'trigger', 'vbox'),
    ...allowParts('overlap', 'shadcn.avatar', 'badge', 'fb'),
    ...allowParts('overlap', 'shadcn.avatar-group', 'a1', 'a2', 'a3', 'count'),
    ...allowParts('overlap', 'shadcn.bubble', 'content', 'content3', 'link', 'reactions'),
    ...allowParts('overlap', 'shadcn.item', 'content', 'cover', 'footer', 'header', 'media'),
    ...allowParts('overlap', 'shadcn.typography', 'after', 'before', 'code'),
    // a link that fills its parent's width: the item's cover link, the attachment's trigger and the marker's link (shadcn's `a` is a block)
    ...allowParts('stretched-button', 'shadcn.attachment', 'trigger'),
    ...allowParts('stretched-button', 'shadcn.item', 'cover'),
    ...allowParts('stretched-button', 'shadcn.marker', 'link'),
  ],
  blocks: [accordion, alertBlock, alertDialog, aspectRatioBlock, attachmentBlock, attachmentGroupBlock, avatarBlock, avatarGroupBlock, badge, breadcrumbBlock, bubbleBlock, button, buttonGroup, cardBlock, checkboxBlock, collapsible, dialog, emptyBlock, fieldBlock, fieldLayout, fieldSeparator, fieldText, formBlock, inputBlock, inputGroupBlock, itemBlock, itemGroupBlock, labelBlock, kbd, markerBlock, messageBlock, separator, skeletonBlock, spinnerBlock, progress, radioGroupBlock, nativeSelectBlock, paginationBlock, switchBlock, table, textareaBlock, typography],
}

export default plugin

export { COLOURS } from './tokens.ts'
export { DESTRUCTIVE_TINT } from './palette.ts'
