import type { BlockDef, Plugin } from '@culmjs/core'
import { accordion, accordionKit } from './blocks/accordion.ts'
import { alertBlock } from './blocks/alert.ts'
import { aspectRatioBlock } from './blocks/aspect-ratio.ts'
import { emptyBlock } from './blocks/empty.ts'
import { avatarBlock, avatarGroupBlock } from './blocks/avatar.ts'
import { badge } from './blocks/badge.ts'
import { bubbleBlock, bubbleKit } from './blocks/bubble.ts'
import { attachmentBlock, attachmentKit } from './blocks/attachment.ts'
import { attachmentGroupBlock, attachmentGroupKit } from './blocks/attachment-group.ts'
import { messageBlock, messageKit } from './blocks/message.ts'
import { breadcrumbBlock } from './blocks/breadcrumb.ts'
import { button, buttonKit } from './blocks/button.ts'
import { paginationBlock } from './blocks/pagination.ts'
import { buttonGroup } from './blocks/button-group.ts'
import { cardBlock, cardKit } from './blocks/card.ts'
import { carousel, carouselKit } from './blocks/carousel.ts'
import { alertDialog } from './blocks/alert-dialog.ts'
import { collapsible } from './blocks/collapsible.ts'
import { dialog } from './blocks/dialog.ts'
import { drawer, drawerKit } from './blocks/drawer.ts'
import { menubar, menubarKit } from './blocks/menubar.ts'
import { navigationMenu, navigationMenuKit } from './blocks/navigation-menu.ts'
import { checkboxBlock, checkboxKit } from './blocks/checkbox.ts'
import { radioGroupBlock, radioGroupKit } from './blocks/radio-group.ts'
import { nativeSelectBlock, nativeSelectKit } from './blocks/native-select.ts'
import { fieldBlock, fieldKit } from './blocks/field.ts'
import { fieldLayout } from './blocks/field-layout.ts'
import { fieldSeparator, fieldSeparatorKit } from './blocks/field-separator.ts'
import { fieldText, fieldTextKit } from './blocks/field-text.ts'
import { formBlock } from './blocks/form.ts'
import { inputBlock, inputKit } from './blocks/input.ts'
import { inputGroupBlock } from './blocks/input-group.ts'
import { itemBlock } from './blocks/item.ts'
import { itemGroupBlock } from './blocks/item-group.ts'
import { kbd, kbdKit } from './blocks/kbd.ts'
import { labelBlock, labelKit } from './blocks/label.ts'
import { markerBlock } from './blocks/marker.ts'
import { separator } from './blocks/separator.ts'
import { switchBlock, switchKit } from './blocks/switch.ts'
import { sliderBlock, sliderKit } from './blocks/slider.ts'
import { skeletonBlock } from './blocks/skeleton.ts'
import { spinnerBlock } from './blocks/spinner.ts'
import { progress } from './blocks/progress.ts'
import { table, tableKit } from './blocks/table.ts'
import { textareaBlock, textareaKit } from './blocks/textarea.ts'
import { sonner, sonnerKit } from './blocks/sonner.ts'
import { toast, toastKit } from './blocks/toast.ts'
import { typography, typographyKit } from './blocks/typography.ts'
import type { StyleName } from './styles/index.ts'
import { paletteOf } from './styles/palette.ts'

type Allow = NonNullable<Plugin['allow']>[number]
const allowParts = (rule: Allow['rule'], block: string, ...parts: string[]): Allow[] => parts.map((part) => ({ rule, block, part }))

const BLOCKS: BlockDef[] = [accordion, alertBlock, alertDialog, aspectRatioBlock, attachmentBlock, attachmentGroupBlock, avatarBlock, avatarGroupBlock, badge, breadcrumbBlock, bubbleBlock, button, buttonGroup, cardBlock, carousel, checkboxBlock, collapsible, dialog, drawer, emptyBlock, fieldBlock, fieldLayout, fieldSeparator, fieldText, formBlock, inputBlock, inputGroupBlock, itemBlock, itemGroupBlock, labelBlock, kbd, markerBlock, menubar, messageBlock, separator, skeletonBlock, spinnerBlock, progress, radioGroupBlock, nativeSelectBlock, navigationMenu, paginationBlock, sliderBlock, switchBlock, sonner, table, textareaBlock, toast, typography]

/** A block in a style: the converted blocks are built from the style's table, the others are New York's. This is the one list of converted blocks: converting a block adds a line here (STYLES.md). */
const inStyle = (style: StyleName): Record<string, BlockDef> =>
  style === 'new-york'
    ? {}
    : {
        'shadcn.accordion': accordionKit(style),
        'shadcn.attachment': attachmentKit(style).block,
        'shadcn.attachment-group': attachmentGroupKit(style),
        'shadcn.bubble': bubbleKit(style).block,
        'shadcn.button': buttonKit(style).block,
        'shadcn.card': cardKit(style),
        'shadcn.drawer': drawerKit(style),
        'shadcn.carousel': carouselKit(style),
        'shadcn.checkbox': checkboxKit(style),
        'shadcn.sonner': sonnerKit(style),
        'shadcn.toast': toastKit(style),
        'shadcn.field': fieldKit(style).block,
        'shadcn.field-separator': fieldSeparatorKit(style),
        'shadcn.field-text': fieldTextKit(style),
        'shadcn.input': inputKit(style),
        'shadcn.kbd': kbdKit(style),
        'shadcn.label': labelKit(style),
        'shadcn.menubar': menubarKit(style),
        'shadcn.message': messageKit(style),
        'shadcn.native-select': nativeSelectKit(style),
        'shadcn.navigation-menu': navigationMenuKit(style),
        'shadcn.radio-group': radioGroupKit(style),
        'shadcn.slider': sliderKit(style),
        'shadcn.switch': switchKit(style),
        'shadcn.table': tableKit(style),
        'shadcn.typography': typographyKit(style),
        'shadcn.textarea': textareaKit(style),
      }

/** The blocks converted to style tables (src/styles/): each is built per style, and has a reference page, an exact spec and a digest in every style but New York (`__tests__/styles.spec.ts` checks the files). */
export const CONVERTED: readonly string[] = Object.keys(inStyle('nova'))
/** The blocks still the New York ones in every style, so the fan-out can see what is left. */
export const NOT_YET: readonly string[] = BLOCKS.map((b) => b.id).filter((id) => !CONVERTED.includes(id))

/** The Culm UI kit in one shadcn style: components as blocks. Data only, no functions. A site registers one style; block ids stay `shadcn.<name>`. */
export function makePlugin(style: StyleName = 'new-york'): Plugin {
  const own = inStyle(style)
  const colours = paletteOf(style)
  return {
    name: '@culmjs/ui-shadcn',
    version: 1,
    api: [2],
    runs: ['load', 'edit', 'build'],
    trust: 'declarative',
    styles: colours.styles,
    looks: colours.looks,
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
      // the collapsible's trigger is shadcn's ghost icon button at size-8, 32 px
      { rule: 'tap-target', block: 'shadcn.collapsible', part: 'toggle' },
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
      // the dialog's trigger is shadcn's outline button, 36 px. The closed dialog's other buttons (Cancel, Save changes, Close, Continue: 36 px) are not drawn, so check never reads them and they have no entry; the close X is a 16 px square, under the 24 px floor (gap tap-floor)
      { rule: 'tap-target', block: 'shadcn.dialog', part: 'trigger' },
      // the drawer's trigger is the outline button, 36 px (the stepper's 32 px buttons and the footer's are in the closed drawer, never read)
      { rule: 'tap-target', block: 'shadcn.drawer', part: 'trigger' },
      // the drawer demo's bar chart is painted #000000 in both schemes: shadcn's own `hsl(var(--foreground))` is invalid over the v4 oklch variables, so its page draws it black (the drawer's exact spec compares both schemes)
      { rule: 'raw-colour', block: 'shadcn.drawer', part: 'chart' },
      // the open menubar's disabled item is `opacity-50` on popover-foreground: 3.6:1 in the light scheme, shadcn's own look (a disabled control has no contrast requirement of its own)
      ...allowParts('contrast', 'shadcn.menubar', 'file2t'),
      // the menus' popups are state panels positioned under their triggers by hand (gap menu-anchor), so the File menu (192 px, minWidth) and the navigation menu's panel (396 to 402 px) reach past their wrapper on desktop and past the 390 px phone, as shadcn's own do (the phone has no popper to flip them: gap navigation-menu-phone)
      ...allowParts('off-screen', 'shadcn.menubar', 'filepanel'),
      ...allowParts('overflow', 'shadcn.menubar', 'filepanel'),
      ...allowParts('off-screen', 'shadcn.navigation-menu', 'panel'),
      ...allowParts('overflow', 'shadcn.navigation-menu', 'panel'),
      // the menubar's triggers are shadcn's own: py-1 around text-sm in new-york (28 px), py-[2px] in nova and rhea (24 px, at the 24 px floor)
      { rule: 'tap-target', block: 'shadcn.menubar', part: 'filetrigger' },
      { rule: 'tap-target', block: 'shadcn.menubar', part: 'edittrigger' },
      // the navigation menu's trigger and link are h-9, 36 px
      { rule: 'tap-target', block: 'shadcn.navigation-menu', part: 'trigger' },
      { rule: 'tap-target', block: 'shadcn.navigation-menu', part: 'docs' },
      // the alert dialog's trigger is the outline button, 36 px
      { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'trigger' },
      // Task 11: the other rules culm check measured on every composition of every block (packages/base/gate/reference/SOURCE.md, "Check exceptions"). A part under the contrast floor (3:1) has no entry: the disabled input group's addon and button (gap contrast-disabled-addon)
      // text: contrast of 3:1 to 4.5:1, shadcn's own colours (muted-foreground on its fills, destructive/80 and /90, the 50% opacity of a disabled control)
      ...allowParts('contrast', 'shadcn.attachment', 'description'),
      ...allowParts('contrast', 'shadcn.avatar', 'initials', 'plateinitials'),
      ...allowParts('contrast', 'shadcn.avatar-group', 'a1t', 'a2t', 'a3t', 'countt'),
      ...allowParts('contrast', 'shadcn.bubble', 'content', 'content2', 'content3', 'link'),
      ...['field', 'label', 'native-select'].flatMap((b) => allowParts('contrast', `shadcn.${b}`, '$root')),
      ...allowParts('contrast', 'shadcn.item', 'description'),
      ...allowParts('contrast', 'shadcn.item-group', 'i1description', 'i2description', 'i3description'),
      ...allowParts('contrast', 'shadcn.kbd', 'label', 'label2', 'label3'),
      ...allowParts('contrast', 'shadcn.message', 'content', 'content2', 'initials', 'initials2'),
      // the bubble's reactions are the emoji shadcn's reaction buttons hold
      ...allowParts('emoji-icon', 'shadcn.bubble', 'r1', 'r2'),
      // a list's bullet is a 5 px dot placed 17 px left of its item, in the list's padding (shadcn's `ul` is `ml-6 list-disc`)
      ...allowParts('overflow', 'shadcn.typography', 'i1d', 'i2d', 'i3d'),
      // carousel (W2 n4): shadcn's Previous and Next sit outside the carousel (-left-12, -right-12), so on a phone the wrapper of Next reaches past the screen, as shadcn's does; the buttons are icon-sm (32 px)
      ...allowParts('overflow', 'shadcn.carousel', 'nxw', 'pvoff'),
      ...allowParts('off-screen', 'shadcn.carousel', 'nxw'),
      ...allowParts('tap-target', 'shadcn.carousel', 'nx'),
      // toast and sonner (W2 n4): shadcn's close X is icon-sm (32 px), the Undo action and the demo trigger are sm (32 px tall)
      ...allowParts('tap-target', 'shadcn.toast', 'close', 'trigger'),
      ...allowParts('tap-target', 'shadcn.sonner', 'action', 'trigger'),
      // overlaps shadcn draws on purpose (a trigger link over its card, avatars stacked, a badge on an avatar, reactions under a bubble, inline code in a paragraph) and the item's cover, the kit's cover link for gap item-link-focus (core's containers take no link). A finding names both nodes, so each part has its own entry
      ...allowParts('overlap', 'shadcn.attachment', 'actions', 'content', 'hbox', 'trigger', 'vbox'),
      ...allowParts('overlap', 'shadcn.avatar', 'badge', 'circle'),
      ...allowParts('overlap', 'shadcn.avatar-group', 'a1', 'a2', 'a3', 'count'),
      ...allowParts('overlap', 'shadcn.bubble', 'content', 'content3', 'link', 'reactions'),
      ...allowParts('overlap', 'shadcn.item', 'content', 'cover', 'footer', 'header', 'media'),
      ...allowParts('overlap', 'shadcn.typography', 'after', 'before', 'code'),
      // a link that fills its parent's width: the attachment's trigger and the marker's link (shadcn's `a` is a block), and the item's cover (the kit's device for gap item-link-focus)
      ...allowParts('stretched-button', 'shadcn.attachment', 'trigger'),
      ...allowParts('stretched-button', 'shadcn.item', 'cover'),
      ...allowParts('stretched-button', 'shadcn.marker', 'link'),
    ],
    blocks: BLOCKS.map((b) => own[b.id] ?? b),
  }
}

/** The default is New York. */
const plugin: Plugin = makePlugin()

export default plugin

export { COLOURS } from './tokens.ts'
export { DESTRUCTIVE_TINT } from './palette.ts'
export { THEME_PICKER } from './looks.ts'
