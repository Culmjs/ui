import type { BlockDef, Plugin } from '@culmjs/core'
import { accordion, accordionKit } from './blocks/accordion.ts'
import { alertBlock, alertKit } from './blocks/alert.ts'
import { aspectRatioBlock, aspectRatioKit } from './blocks/aspect-ratio.ts'
import { scrollAreaBlock, scrollAreaKit } from './blocks/scroll-area.ts'
import { scrollFadeBlock, scrollFadeKit, scrollFadeSettingFns } from './blocks/scroll-fade.ts'
import { shimmerBlock, shimmerKit, shimmerSettingFns } from './blocks/shimmer.ts'
import { emptyBlock, emptyKit } from './blocks/empty.ts'
import { avatarBlock, avatarGroupBlock, avatarKit } from './blocks/avatar.ts'
import { badge, badgeKit, badgeSettingFns } from './blocks/badge.ts'
import { bubbleBlock, bubbleKit } from './blocks/bubble.ts'
import { attachmentBlock, attachmentKit } from './blocks/attachment.ts'
import { attachmentGroupBlock, attachmentGroupKit } from './blocks/attachment-group.ts'
import { messageBlock, messageKit } from './blocks/message.ts'
import { breadcrumbBlock, breadcrumbKit } from './blocks/breadcrumb.ts'
import { button, buttonKit } from './blocks/button.ts'
import { dropdownMenuBlock, dropdownMenuKit } from './blocks/dropdown-menu.ts'
import { inputOtpBlock, inputOtpKit } from './blocks/input-otp.ts'
import { resizableBlock, resizableKit } from './blocks/resizable.ts'
import { contextMenuBlock, contextMenuKit } from './blocks/context-menu.ts'
import { hoverCardBlock, hoverCardKit } from './blocks/hover-card.ts'
import { tooltipBlock, tooltipKit } from './blocks/tooltip.ts'
import { popoverBlock, popoverKit } from './blocks/popover.ts'
import { paginationBlock, paginationKit } from './blocks/pagination.ts'
import { buttonGroup, buttonGroupKit } from './blocks/button-group.ts'
import { cardBlock, cardKit } from './blocks/card.ts'
import { carousel, carouselKit } from './blocks/carousel.ts'
import { alertDialog, alertDialogKit } from './blocks/alert-dialog.ts'
import { chartBlocks, chartSettingFns } from './blocks/chart.ts'
import { chartAllows } from './blocks/chart-allows.ts'
import { chartRtlMeasure } from './blocks/chart-rtl.ts'
import { collapsible, collapsibleKit } from './blocks/collapsible.ts'
import { combobox, comboboxKit } from './blocks/combobox.ts'
import { command, commandKit, commandSettingFns } from './blocks/command.ts'
import { dialog, dialogKit } from './blocks/dialog.ts'
import { drawer, drawerKit } from './blocks/drawer.ts'
import { sheet, sheetKit } from './blocks/sheet.ts'
import { menubar, menubarKit } from './blocks/menubar.ts'
import { navigationMenu, navigationMenuKit } from './blocks/navigation-menu.ts'
import { checkboxBlock, checkboxKit } from './blocks/checkbox.ts'
import { radioGroupBlock, radioGroupKit } from './blocks/radio-group.ts'
import { nativeSelectBlock, nativeSelectKit } from './blocks/native-select.ts'
import { selectBlock, selectKit, selectSettingFns } from './blocks/select.ts'
import { fieldBlock, fieldKit } from './blocks/field.ts'
import { fieldLayout, fieldLayoutKit } from './blocks/field-layout.ts'
import { fieldSeparator, fieldSeparatorKit } from './blocks/field-separator.ts'
import { fieldText, fieldTextKit } from './blocks/field-text.ts'
import { formBlock, formKit } from './blocks/form.ts'
import { inputBlock, inputKit } from './blocks/input.ts'
import { inputGroupBlock, inputGroupKit } from './blocks/input-group.ts'
import { itemBlock, itemKit } from './blocks/item.ts'
import { itemGroupBlock, itemGroupKit } from './blocks/item-group.ts'
import { kbd, kbdKit } from './blocks/kbd.ts'
import { calendarBlock, calendarKit, calendarSettingFns } from './blocks/calendar-block.ts'
import { labelBlock, labelKit } from './blocks/label.ts'
import { SCREEN_BLOCKS, SCREEN_KITS, screenSettingFns } from './blocks/screens.ts'
import { sidebarSettingFns } from './blocks/sidebar-settings.ts'
import { markerBlock, markerKit } from './blocks/marker.ts'
import { separator, separatorKit } from './blocks/separator.ts'
import { sidebarBlock, sidebarKit } from './blocks/sidebar.ts'
import { sidebar13Kit } from './blocks/sidebar-dialog.ts'
import { sidebar10Kit } from './blocks/sidebar-10.ts'
import { sidebar09Kit } from './blocks/sidebar-09.ts'
import { sidebar11Kit } from './blocks/sidebar-11.ts'
import { sidebar01Kit, sidebar02Kit, sidebar03Kit, sidebar04Kit, sidebar05Kit, sidebar06Kit, sidebar07Kit, sidebar08Kit, sidebar16Kit, sidebar14Kit } from './blocks/sidebar-screens.ts'
import { switchBlock, switchKit } from './blocks/switch.ts'
import { sliderBlock, sliderKit } from './blocks/slider.ts'
import { skeletonBlock, skeletonKit } from './blocks/skeleton.ts'
import { spinnerBlock, spinnerKit } from './blocks/spinner.ts'
import { progress, progressKit } from './blocks/progress.ts'
import { table, tableKit } from './blocks/table.ts'
import { dataTableBlock, dataTableKit, dataTableSettingFns } from './blocks/data-table.ts'
import { messageScrollerBlock, messageScrollerKit } from './blocks/message-scroller.ts'
import { textareaBlock, textareaKit } from './blocks/textarea.ts'
import { codeBlockBlock, codeBlockKit } from './blocks/code-block.ts'
import { questionnaireBlock, questionnaireKit } from './blocks/questionnaire.ts'
import { tabsKit, tabs } from './blocks/tabs.ts'
import { toggle, toggleKit, toggleSettingFns } from './blocks/toggle.ts'
import { groupSettingFns, toggleGroup, toggleGroupKit } from './blocks/toggle-group.ts'
import { sonner, sonnerKit } from './blocks/sonner.ts'
import { toast, toastKit } from './blocks/toast.ts'
import { traceBlock, traceKit } from './blocks/trace.ts'
import { checkpointBlock, checkpointKit } from './blocks/ai-checkpoint.ts'
import { stackTraceBlock, stackTraceKit } from './blocks/ai-stack-trace.ts'
import { chatBlock, chatKit } from './blocks/ai-chat.ts'
import { promptInputBlock, promptInputKit } from './blocks/ai-prompt-input.ts'
import { modelSelectorBlock, modelSelectorKit } from './blocks/ai-model-selector.ts'
import { subagentBlock, subagentKit } from './blocks/ai-subagent.ts'
import { testResultsBlock, testResultsKit } from './blocks/ai-test-results.ts'
import { terminalBlock, terminalKit } from './blocks/ai-terminal.ts'
import { chainOfThoughtBlock, chainOfThoughtKit } from './blocks/ai-chain-of-thought.ts'
import { queueBlock, queueKit } from './blocks/ai-queue.ts'
import { taskBlock, taskKit } from './blocks/ai-task.ts'
import { planBlock, planKit } from './blocks/ai-plan.ts'
import { confirmationBlock, confirmationKit } from './blocks/ai-confirmation.ts'
import { reasoningBlock, reasoningKit } from './blocks/ai-reasoning.ts'
import { sourcesBlock, sourcesKit } from './blocks/ai-sources.ts'
import { suggestionBlock, suggestionKit } from './blocks/ai-suggestion.ts'
import { toolBlock, toolKit } from './blocks/ai-tool.ts'
import { fileTreeBlock, fileTreeKit } from './blocks/ai-file-tree.ts'
import { contextBlock, contextKit } from './blocks/ai-context.ts'
import { inlineCitationBlock, inlineCitationKit } from './blocks/ai-inline-citation.ts'
import { typography, typographyKit } from './blocks/typography.ts'
import { ISLANDS } from './islands/index.ts'
import type { StyleName } from './styles/index.ts'
import { palette } from './palette.ts'
import { looks } from './looks.ts'

type Allow = NonNullable<Plugin['allow']>[number]
const allowParts = (rule: Allow['rule'], block: string, ...parts: string[]): Allow[] => parts.map((part) => ({ rule, block, part }))

// Nova's and Rhea's own exceptions, and the New York ones they never read (so that they cannot hide a fault there). Measured per style: SOURCE.md, "Check exceptions".
function styleAllows(style: StyleName, shared: Allow[]): Allow[] {
  if (style === 'new-york') return shared
  const nova = style === 'nova'
  const unread = new Set([
    // New York's blue-500 fill alone is a raw colour
    'raw-colour shadcn.toggle icf',
    // Nova reads these code lines at 4.5:1 or more; in Rhea the user row's clip layer lies where its box did
    ...(nova
      ? ['code', 'label', ...[1, 4, 5, 10, 11, 12].map((n) => `num${n}`)].map((p) => `contrast shadcn.code-block ${p}`).concat('contrast shadcn.ai.chat knum1')
      : ['overlap shadcn.sidebar-07 userbx']),
  ])
  return [
    ...shared.filter((a) => !unread.has(`${a.rule} ${a.block} ${a.part}`)),
    // Base's Avatar draws its 1 px ring as an `after:` layer over the fill (the Edge node), in the avatar, its group and a message
    ...allowParts('overlap', 'shadcn.avatar', 'ring'),
    ...allowParts('overlap', 'shadcn.avatar-group', 'f1', 'f2', 'f3', 'r1', 'r2', 'r3'),
    ...allowParts('overlap', 'shadcn.message', 'fb', 'fb2', 'ring', 'ring2'),
    // the destructive variant is `text-destructive` on `bg-destructive/10` (New York's is white on the solid colour): 3.8:1
    ...allowParts('contrast', 'shadcn.badge', 'label', 'link'),
    ...allowParts('contrast', 'shadcn.button', '$root'),
    ...allowParts('contrast', 'shadcn.button-group', 'b1', 'b2', 'b3'),
    // the alert's action is the xs button, 24 px (New York's alert has none)
    ...allowParts('tap-target', 'shadcn.alert', 'actionbutton'),
    // Rhea's fields are filled (`bg-input/50`): muted-foreground on the fill is 4.1 to 4.2:1
    ...(nova
      ? []
      : [
          ...allowParts('contrast', 'shadcn.input-group', 'addon', 'action'),
          ...allowParts('contrast', 'shadcn.select', 'ph'),
          ...allowParts('contrast', 'shadcn.message-scroller', 'extra'),
          // the two-line rows' clip layer (the rows are rounded) lies over its button, as the fill and the lines do
          ...allowParts('overlap', 'shadcn.sidebar-07', 'teamcl', 'usercl'),
        ]),
  ]
}

/** A tap target of shadcn's own under 24 px: covered at `floor` px of its smaller side and above. */
const tapFloor = (floor: number, block: string, ...parts: string[]): Allow[] => parts.map((part) => ({ rule: 'tap-target', block, part, floor }))

const BLOCKS: BlockDef[] = [accordion, alertBlock, alertDialog, aspectRatioBlock, attachmentBlock, attachmentGroupBlock, avatarBlock, avatarGroupBlock, badge, breadcrumbBlock, bubbleBlock, button, buttonGroup, calendarBlock, cardBlock, carousel, ...chartBlocks(), checkboxBlock, collapsible, combobox, command, dialog, drawer, sheet, emptyBlock, fieldBlock, fieldLayout, fieldSeparator, fieldText, formBlock, inputBlock, inputGroupBlock, itemBlock, itemGroupBlock, labelBlock, kbd, markerBlock, menubar, messageBlock, separator, skeletonBlock, spinnerBlock, progress, radioGroupBlock, nativeSelectBlock, scrollAreaBlock, scrollFadeBlock, shimmerBlock, selectBlock, navigationMenu, paginationBlock, sliderBlock, switchBlock, sonner, table, dataTableBlock, messageScrollerBlock, textareaBlock, toast, typography, tabs, toggle, toggleGroup, traceBlock, codeBlockBlock, questionnaireBlock, dropdownMenuBlock, contextMenuBlock, resizableBlock, inputOtpBlock, hoverCardBlock, popoverBlock, tooltipBlock, ...SCREEN_BLOCKS, sidebarBlock, sidebar01Kit('new-york'), sidebar02Kit('new-york'), sidebar03Kit('new-york'), sidebar04Kit('new-york'), sidebar05Kit('new-york'), sidebar06Kit('new-york'), sidebar07Kit('new-york'), sidebar08Kit('new-york'), sidebar14Kit('new-york'), sidebar13Kit('new-york'), sidebar10Kit('new-york'), sidebar09Kit('new-york'), sidebar11Kit('new-york'), sidebar16Kit('new-york'), checkpointBlock, confirmationBlock, reasoningBlock, sourcesBlock, suggestionBlock, toolBlock, fileTreeBlock, contextBlock, inlineCitationBlock, planBlock, taskBlock, queueBlock, chainOfThoughtBlock, terminalBlock, stackTraceBlock, testResultsBlock, subagentBlock, modelSelectorBlock, promptInputBlock, chatBlock]

/** A block in a style: the converted blocks are built from the style's table, the others are New York's. This is the one list of converted blocks: converting a block adds a line here (STYLES.md). */
const inStyle = (style: StyleName): Record<string, BlockDef> =>
  style === 'new-york'
    ? {}
    : {
        'shadcn.accordion': accordionKit(style),
        'shadcn.alert': alertKit(style),
        'shadcn.aspect-ratio': aspectRatioKit(style),
        'shadcn.scroll-area': scrollAreaKit(style),
        'shadcn.scroll-fade': scrollFadeKit(style),
        'shadcn.shimmer': shimmerKit(style),
        'shadcn.avatar': avatarKit(style).avatar,
        'shadcn.avatar-group': avatarKit(style).group,
        'shadcn.attachment': attachmentKit(style).block,
        'shadcn.attachment-group': attachmentGroupKit(style),
        'shadcn.bubble': bubbleKit(style).block,
        'shadcn.badge': badgeKit(style),
        'shadcn.breadcrumb': breadcrumbKit(style),
        'shadcn.button': buttonKit(style).block,
        'shadcn.button-group': buttonGroupKit(style).block,
        'shadcn.card': cardKit(style),
        'shadcn.combobox': comboboxKit(style),
        'shadcn.command': commandKit(style),
        'shadcn.drawer': drawerKit(style),
        'shadcn.sheet': sheetKit(style),
        'shadcn.collapsible': collapsibleKit(style),
        'shadcn.empty': emptyKit(style),
        'shadcn.carousel': carouselKit(style),
        'shadcn.checkbox': checkboxKit(style),
        'shadcn.sonner': sonnerKit(style),
        'shadcn.toast': toastKit(style),
        'shadcn.field': fieldKit(style).block,
        'shadcn.alert-dialog': alertDialogKit(style),
        'shadcn.dialog': dialogKit(style),
        'shadcn.field-layout': fieldLayoutKit(style),
        'shadcn.form': formKit(style),
        'shadcn.field-separator': fieldSeparatorKit(style),
        'shadcn.field-text': fieldTextKit(style),
        'shadcn.input': inputKit(style),
        'shadcn.item': itemKit(style).block,
        'shadcn.item-group': itemGroupKit(style).block,
        'shadcn.input-group': inputGroupKit(style),
        'shadcn.kbd': kbdKit(style),
        'shadcn.calendar': calendarKit(style),
        'shadcn.label': labelKit(style),
        ...Object.fromEntries(Object.entries(SCREEN_KITS).map(([id, kit]) => [`shadcn.${id}`, kit(style)])),
        'shadcn.menubar': menubarKit(style),
        'shadcn.marker': markerKit(style),
        'shadcn.message': messageKit(style),
        'shadcn.native-select': nativeSelectKit(style),
        'shadcn.select': selectKit(style),
        'shadcn.navigation-menu': navigationMenuKit(style),
        'shadcn.dropdown-menu': dropdownMenuKit(style),
        'shadcn.context-menu': contextMenuKit(style),
        'shadcn.resizable': resizableKit(style),
        'shadcn.input-otp': inputOtpKit(style),
        'shadcn.hover-card': hoverCardKit(style),
        'shadcn.popover': popoverKit(style),
        'shadcn.tooltip': tooltipKit(style),
        'shadcn.progress': progressKit(style),
        'shadcn.pagination': paginationKit(style).block,
        'shadcn.radio-group': radioGroupKit(style),
        'shadcn.separator': separatorKit(style),
        'shadcn.sidebar': sidebarKit(style),
        'shadcn.sidebar-01': sidebar01Kit(style),
        'shadcn.sidebar-02': sidebar02Kit(style),
        'shadcn.sidebar-03': sidebar03Kit(style),
        'shadcn.sidebar-04': sidebar04Kit(style),
        'shadcn.sidebar-05': sidebar05Kit(style),
        'shadcn.sidebar-06': sidebar06Kit(style),
        'shadcn.sidebar-07': sidebar07Kit(style),
        'shadcn.sidebar-08': sidebar08Kit(style),
        'shadcn.sidebar-14': sidebar14Kit(style),
        'shadcn.sidebar-13': sidebar13Kit(style),
        'shadcn.sidebar-10': sidebar10Kit(style),
        'shadcn.sidebar-09': sidebar09Kit(style),
        'shadcn.sidebar-11': sidebar11Kit(style),
        'shadcn.sidebar-16': sidebar16Kit(style),
        'shadcn.skeleton': skeletonKit(style),
        'shadcn.slider': sliderKit(style),
        'shadcn.spinner': spinnerKit(style),
        'shadcn.switch': switchKit(style),
        'shadcn.table': tableKit(style),
        'shadcn.data-table': dataTableKit(style),
        'shadcn.message-scroller': messageScrollerKit(style),
        'shadcn.trace': traceKit(style),
        'shadcn.code-block': codeBlockKit(style),
        'shadcn.questionnaire': questionnaireKit(style),
        'shadcn.typography': typographyKit(style),
        'shadcn.textarea': textareaKit(style),
        'shadcn.tabs': tabsKit(style),
        'shadcn.toggle': toggleKit(style).block,
        'shadcn.toggle-group': toggleGroupKit(style),
      }

/** The AI elements (shadcn.ai.*) in a style: compositions of converted blocks (trace, marker, item, button, code-block), so they take the style from those kits and have no table or reference page of their own per style. Not CONVERTED, and not NOT_YET: they differ per style. */
const composedIn = (style: StyleName): Record<string, BlockDef> => ({
  'shadcn.ai.checkpoint': checkpointKit(style),
  'shadcn.ai.confirmation': confirmationKit(style),
  'shadcn.ai.reasoning': reasoningKit(style),
  'shadcn.ai.sources': sourcesKit(style),
  'shadcn.ai.suggestion': suggestionKit(style),
  'shadcn.ai.tool': toolKit(style),
  'shadcn.ai.file-tree': fileTreeKit(style),
  'shadcn.ai.context': contextKit(style),
  'shadcn.ai.inline-citation': inlineCitationKit(style),
  'shadcn.ai.plan': planKit(style),
  'shadcn.ai.task': taskKit(style),
  'shadcn.ai.queue': queueKit(style),
  'shadcn.ai.chain-of-thought': chainOfThoughtKit(style),
  'shadcn.ai.terminal': terminalKit(style),
  'shadcn.ai.stack-trace': stackTraceKit(style),
  'shadcn.ai.test-results': testResultsKit(style),
  'shadcn.ai.subagent': subagentKit(style),
  'shadcn.ai.model-selector': modelSelectorKit(style),
  'shadcn.ai.prompt-input': promptInputKit(style),
  'shadcn.ai.chat': chatKit(style),
})
/** The ids of `composedIn`. */
export const COMPOSED: readonly string[] = Object.keys(composedIn('nova'))

/** The blocks converted to style tables (src/styles/): each is built per style, and has a reference page, an exact spec and a digest in every style but New York (`__tests__/styles.spec.ts` checks the files). */
export const CONVERTED: readonly string[] = Object.keys(inStyle('nova'))
/** The blocks still the New York ones in every style, so the fan-out can see what is left. */
export const NOT_YET: readonly string[] = BLOCKS.map((b) => b.id).filter((id) => !CONVERTED.includes(id) && !COMPOSED.includes(id))

/** The Culm UI kit in one shadcn style: components as blocks, and the modules (`islands/`) the blocks that need a script draw. A site registers one style; block ids stay `shadcn.<name>`.
 * `trust: 'in-page'`: listing the package in `plugins` trusts those modules to run in the page. A page with no island block loads none of them. */
export function makePlugin(style: StyleName = 'new-york'): Plugin {
  const own = { ...inStyle(style), ...composedIn(style) }
  return {
    name: '@culmjs/ui-shadcn',
    version: 1,
    api: [2],
    runs: ['load', 'edit', 'build'],
    trust: 'in-page',
    islands: ISLANDS,
    settingFns: { ...toggleSettingFns(style), ...badgeSettingFns(style), ...groupSettingFns(style), ...screenSettingFns(), ...sidebarSettingFns(style), ...chartSettingFns(), ...selectSettingFns(style), ...commandSettingFns(style), ...dataTableSettingFns(), ...calendarSettingFns(style), ...scrollFadeSettingFns(), ...shimmerSettingFns() },
    styles: palette,
    measure: chartRtlMeasure,
    looks,
    allow: styleAllows(style, [
      { rule: 'tap-target', block: 'shadcn.button', part: '$root' },
      // the calendar's days, month buttons and presets are shadcn's own sizes (28 to 38 px). The parts are the ones its looks draw: a second month has no previous button and at most four weeks
      ...allowParts('tap-target', 'shadcn.calendar', 'm0prev', 'm0next', 'm1next', ...[6, 4].flatMap((weeks, m) => Array.from({ length: weeks * 7 }, (_, i) => `m${m}w${Math.floor(i / 7)}d${i % 7}`)), 'pre0', 'pre1', 'pre2', 'pre3', 'pre4'),
      // the price lies over the lower part of its day on purpose; it is not marked `front`, which costs custom days about 800 B of css and takes it over the page's ceiling
      ...allowParts('overlap', 'shadcn.calendar', ...Array.from({ length: 35 }, (_, i) => i).slice(1, 32).flatMap((i) => [`m0w${Math.floor(i / 7)}d${i % 7}`, `m0w${Math.floor(i / 7)}p${i % 7}`])),
      // the date field a form posts lies behind the month on purpose (core refuses a hidden one)
      ...allowParts('overlap', 'shadcn.calendar', 'date', 'isl'),
      // the month buttons lie over the ends of the heading, as shadcn's nav does
      ...allowParts('overlap', 'shadcn.calendar', 'm0prevb', 'm0nextb', 'm1nextb', 'm0nav', 'm1nav'),
      // shadcn's own targets under 24 px, each covered down to its exact size and no lower (`floor`, core's least is 16), so a smaller one is still reported: the badge as a link (22 px in New York, 20 in Nova and Rhea), the marker's and the breadcrumb's links, the trace's rows and link, the AI elements' rows and "Forgot your password?" (a text-sm line, 20 px), and the data table's ticks (16 px)
      ...tapFloor(style === 'new-york' ? 22 : 20, 'shadcn.badge', 'link'),
      ...tapFloor(20, 'shadcn.marker', 'link'),
      ...tapFloor(20, 'shadcn.breadcrumb', 'l1a', 'l2a'),
      ...tapFloor(16, 'shadcn.data-table', 'boxall', 'box1', 'box2', 'box3', 'box4', 'box5'),
      ...tapFloor(20, 'shadcn.trace', 'trigger', 'link'),
      ...['01', '02', '03', '04'].flatMap((n) => tapFloor(20, `shadcn.login-${n}`, 'forgot')),
      ...['reasoning', 'sources', 'tool'].flatMap((b) => tapFloor(20, `shadcn.ai.${b}`, 'trigger')),
      ...tapFloor(20, 'shadcn.ai.chain-of-thought', 'k7', 'k8', 'r1trigger', 'r3trigger', 'r5trigger', 'r9trigger'),
      ...tapFloor(20, 'shadcn.ai.chat', 'r1trigger', 'r3trigger'),
      ...tapFloor(20, 'shadcn.ai.plan', 'r1trigger'),
      ...tapFloor(20, 'shadcn.ai.queue', 'r1trigger', 'r3trigger', 'r6trigger', 'r8trigger', 'r10trigger'),
      ...tapFloor(20, 'shadcn.ai.stack-trace', 'k4', 'k5', 'k6', 'k7', 'r1trigger', 'r3trigger', 'r6trigger', 'r8trigger'),
      ...tapFloor(20, 'shadcn.ai.subagent', 'r1trigger', 'r3trigger', 'r5trigger', 'r7trigger'),
      ...tapFloor(20, 'shadcn.ai.task', 'r1trigger', 'r6trigger'),
      ...tapFloor(20, 'shadcn.ai.terminal', 'r1trigger', 'r2trigger', 'r3trigger', 'r5trigger'),
      ...tapFloor(20, 'shadcn.ai.test-results', 'r1trigger', 'r3trigger', 'r8trigger', 'r11trigger', 'r14trigger', 'r17trigger'),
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
      ...allowParts('tap-target', 'shadcn.message-scroller', 'reload', 'plus', 'send', 'act', 'jump', 'preset', 'rail', 'role2', 'pos1', 'pos2', 'role1on', 'pos3on'),
      ...allowParts('contrast', 'shadcn.message-scroller', 'pos1', 'pos2'),
      // previous-context's slider: the filled part and the thumb lie on the rail
      ...allowParts('overlap', 'shadcn.message-scroller', 'rail', 'thumb'),
      { rule: 'stretched-button', block: 'shadcn.message-scroller', part: 'act' },
      ...allowParts('tap-target', 'shadcn.data-table', 'colsbtn', 'sort', 'more1', 'more2', 'more3', 'more4', 'more5', 'prev', 'next'),
      ...allowParts('tap-target', 'shadcn.shimmer', 'replay'),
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
      // the screens (login-01 to signup-05): the submit and the provider buttons are shadcn's default size (36 px); the logo link is a 24 px mark
      ...allowParts('tap-target', 'shadcn.login-01', 'submit', 'provider'),
      ...allowParts('tap-target', 'shadcn.login-02', 'submit', 'github', 'logo'),
      ...allowParts('tap-target', 'shadcn.login-03', 'submit', 'apple', 'google', 'logo'),
      ...allowParts('tap-target', 'shadcn.login-04', 'submit', 'apple', 'google', 'meta'),
      ...allowParts('tap-target', 'shadcn.login-05', 'submit', 'apple', 'google', 'logo'),
      ...allowParts('tap-target', 'shadcn.signup-01', 'submit', 'provider'),
      ...allowParts('tap-target', 'shadcn.signup-02', 'submit', 'github', 'logo'),
      ...allowParts('tap-target', 'shadcn.signup-03', 'submit', 'logo'),
      ...allowParts('tap-target', 'shadcn.signup-04', 'submit', 'apple', 'google', 'meta'),
      ...allowParts('tap-target', 'shadcn.signup-05', 'submit', 'apple', 'google', 'logo'),
      // the terms line is muted-foreground on the page's bg-muted (4.3:1, shadcn's own colours)
      ...['login-03', 'login-04', 'signup-03', 'signup-04'].flatMap((b) => allowParts('contrast', `shadcn.${b}`, 'terms')),
      // the horizontal and responsive Field's button is shadcn's default (36 px)
      { rule: 'tap-target', block: 'shadcn.field-layout', part: 'action' },
      // the input group's button is 24 px tall (h-6): shadcn's own size, at the 24 px floor of an exception
      { rule: 'tap-target', block: 'shadcn.input-group', part: 'action' },
      // a tab is 29 px tall (the list's h-9 less its 3 px padding and 1 px). The toggle (32, 36 and 40 px tall) and the group's items (24 to 42 px wide, 36 px tall) are shadcn's own sizes too. The toggle's and the group's entries, and the tabs' in the icons look, hold on the blocks as inserted (a setting written by a function, like the toggle's size, makes a block not as inserted: gap edited-allows)
      ...allowParts('tap-target', 'shadcn.tabs', 't1', 't2', 't3'),
      { rule: 'tap-target', block: 'shadcn.toggle', part: '$root' },
      ...allowParts('tap-target', 'shadcn.toggle-group', 'i1', 'i2', 'i3'),
      // the dialog's trigger is shadcn's outline button, 36 px. The closed dialog's other buttons (Cancel, Save changes, Close, Continue: 36 px) are not drawn, so check never reads them and they have no entry
      { rule: 'tap-target', block: 'shadcn.dialog', part: 'trigger' },
      // the sheet's trigger is the outline button, 36 px (the footer's buttons are in the closed sheet, never read)
      { rule: 'tap-target', block: 'shadcn.sheet', part: 'trigger' },
      // the drawer's trigger is the outline button, 36 px (the stepper's 32 px buttons and the footer's are in the closed drawer, never read)
      { rule: 'tap-target', block: 'shadcn.drawer', part: 'trigger' },
      // New York's close X is 16 px (Nova's and Rhea's is the 28 or 32 px ghost button). Check reads the page closed, so it never sees it
      ...(style === 'new-york' ? [...tapFloor(16, 'shadcn.dialog', 'close'), ...tapFloor(16, 'shadcn.sheet', 'close')] : []),
      // the drawer demo's bar chart is painted #000000 in both schemes: shadcn's own `hsl(var(--foreground))` is invalid over the v4 oklch variables, so its page draws it black (the drawer's exact spec compares both schemes)
      { rule: 'raw-colour', block: 'shadcn.drawer', part: 'chart' },
      // the menubar's triggers are shadcn's own: py-1 around text-sm in new-york (28 px), py-[2px] in nova and rhea (24 px, at the 24 px floor)
      { rule: 'tap-target', block: 'shadcn.menubar', part: 'filetrigger' },
      { rule: 'tap-target', block: 'shadcn.menubar', part: 'edittrigger' },
      // the navigation menu's trigger and link are h-9, 36 px
      { rule: 'tap-target', block: 'shadcn.navigation-menu', part: 'trigger' },
      { rule: 'tap-target', block: 'shadcn.navigation-menu', part: 'docs' },
      // sidebar-13's "Open Dialog" is shadcn's small button, 32 px
      { rule: 'tap-target', block: 'shadcn.sidebar-13', part: 'open' },
      // the sidebar screens 09, 10, 11 and 16: the phone trigger (28 px, sidebar-16's 32 px), sidebar-10's 28 px header actions, the rail's strip centred on the edge, sidebar-11's guide lines drawn out to their branch, sidebar-16's icon inside its search field
      ...['09', '10', '11', '16'].map((n) => ({ rule: 'tap-target' as const, block: `shadcn.sidebar-${n}`, part: 'mtrig' })),
      ...allowParts('tap-target', 'shadcn.sidebar-10', 'astar', 'amore'),
      ...['09', '10', '11'].map((n) => ({ rule: 'overflow' as const, block: `shadcn.sidebar-${n}`, part: 'rail' })),
      ...allowParts('overflow', 'shadcn.sidebar-11', 't9r1', 't10r1', 't10r2', 't11r1', 't11r2', 't12r1', 't13r1'),
      ...allowParts('overlap', 'shadcn.sidebar-16', 'search', 'sicon'),
      // the alert dialog's trigger is the outline button, 36 px
      { rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'trigger' },
      // Task 11: the other rules culm check measured on every composition of every block (packages/base/gate/reference/SOURCE.md, "Check exceptions"). A part under the contrast floor (3:1) has no entry: the disabled input group's addon and button (gap contrast-disabled-addon)
      // text: contrast of 3:1 to 4.5:1, shadcn's own colours (muted-foreground on its fills, destructive/80 and /90, the 50% opacity of a disabled control)
      ...allowParts('contrast', 'shadcn.attachment', 'description'),
      ...allowParts('contrast', 'shadcn.avatar', 'initials', 'plateinitials'),
      // the user's initials in sidebar-07's footer button: muted-foreground on muted, shadcn's own avatar colours (4.3:1); the phone sheet's copy is hidden and not read
      ...['shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-09'].flatMap((b) => allowParts('contrast', b, 'userbx')),
      ...allowParts('contrast', 'shadcn.avatar-group', 'a1t', 'a2t', 'a3t', 'countt'),
      ...allowParts('contrast', 'shadcn.bubble', 'content', 'content2', 'content3', 'link'),
      ...['field', 'label', 'native-select'].flatMap((b) => allowParts('contrast', `shadcn.${b}`, '$root')),
      // the pressed toggle's text, muted-foreground on its pill, is 3.6:1
      { rule: 'contrast', block: 'shadcn.toggle', part: '$root' },
      // New York's filled icon is Tailwind's blue-500 as a hex (docs: `fill-blue-500 stroke-blue-500`), the same in light and dark: the palette has no blue token
      { rule: 'raw-colour', block: 'shadcn.toggle', part: 'icf' },
      ...allowParts('contrast', 'shadcn.item', 'description'),
      ...allowParts('contrast', 'shadcn.item-group', 'i1description', 'i2description', 'i3description'),
      ...allowParts('contrast', 'shadcn.kbd', 'label', 'label2', 'label3'),
      ...allowParts('contrast', 'shadcn.message', 'content', 'content2', 'initials', 'initials2'),
      // the bubble's reactions are the emoji shadcn's reaction buttons hold
      ...allowParts('emoji-icon', 'shadcn.bubble', 'r1', 'r2'),
      // the vertical looks' indicator (shadcn's `after:-right-1`, a 2 px bar) is 3 px past its tab, where it is invisible too; the line look's, 5 px below the tab, is inside the tab's 29 px and its list's padding
      ...allowParts('overflow', 'shadcn.tabs', 'ul1', 'ul2', 'ul3'),
      // a list's bullet is a 5 px dot placed 17 px left of its item, in the list's padding (shadcn's `ul` is `ml-6 list-disc`)
      ...allowParts('overflow', 'shadcn.typography', 'i1d', 'i2d', 'i3d'),
      // carousel (W2 n4): shadcn's Previous and Next sit outside the carousel (-left-12, -right-12), so on a phone the wrapper of Next reaches past the screen, as shadcn's does; the buttons are icon-sm (32 px)
      ...allowParts('overflow', 'shadcn.carousel', 'nxw', 'pvoff'),
      // the sidebar's rail is a 16 px strip centred on the sidebar's edge (`-right-4 -translate-x-1/2`), so 8 px of it is past the sidebar, as shadcn's is; sidebar-01's search icon sits over the input's left padding (`absolute left-2`)
      ...['shadcn.sidebar', 'shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-14'].flatMap((b) => allowParts('overflow', b, 'rail')),
      ...['shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-05'].flatMap((b) => allowParts('overlap', b, 'search', 'sicon')),
      // the two-line rows: a clear button lies over the box, the icon and both lines on purpose (an open one drops under them to show its fill, which core's `behind` cannot do)
      ...['01', '02'].flatMap((n) => allowParts('overlap', `shadcn.sidebar-${n}`, 'verb', 'verbx', 'vercv', 'verlg', 'vert1', 'vert2')),
      ...allowParts('overlap', 'shadcn.sidebar-07', 'teamb', 'teambx', 'teamcv', 'teamlg', 'teamt1', 'teamt2'),
      ...['03', '04', '05', '06', '08', '16'].flatMap((n) => allowParts('overlap', `shadcn.sidebar-${n}`, 'docb', 'docbx', 'doclg', 'doct1', 'doct2')),
      ...['07', '08', '16'].flatMap((n) => allowParts('overlap', `shadcn.sidebar-${n}`, 'userb', 'userbx', 'usercv', 'usert1', 'usert2')),
      // the switch's clipped box is 3 px wider all round, clear, so that its focus ring is whole
      ...allowParts('overflow', 'shadcn.sidebar-09', 'unreads'),
      // the phone's trigger of the sheet is shadcn's size-7 (28 px); the desktop trigger is not drawn on a phone
      ...['shadcn.sidebar', 'shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-14'].flatMap((b) => allowParts('tap-target', b, 'mtrig')),
      // the look `sidebar-none` stays on a phone (shadcn's `collapsible="none"`): its rows are 32 px high, shadcn's own size
      ...allowParts('tap-target', 'shadcn.sidebar', 'g0i0b', 'g0i1b', 'g0i2b', 'g0i3b', 'g0i4b'),
      ...allowParts('off-screen', 'shadcn.carousel', 'nxw'),
      ...allowParts('tap-target', 'shadcn.carousel', 'nx'),
      // toast and sonner (W2 n4): shadcn's close X is icon-sm (32 px), the Undo action and the demo trigger are sm (32 px tall)
      ...allowParts('tap-target', 'shadcn.toast', 'close', 'trigger'),
      ...allowParts('tap-target', 'shadcn.sonner', 'action', 'trigger'),
      // command: the trigger of its dialog looks is shadcn's 36 px button
      ...allowParts('tap-target', 'shadcn.command', 'trigger'),
      ...allowParts('tap-target', 'shadcn.combobox', 'trigger', 'clear'),
      ...allowParts('contrast', 'shadcn.combobox', 'ph'),
      // the placeholder at half the foreground (nova, rhea), shadcn's own colour: 3.6:1
      ...(style === 'new-york' ? [] : allowParts('contrast', 'shadcn.command', 'ph')),
      // popover, hover-card, tooltip and dropdown-menu (W2 n2): the demo triggers are 36 px outline buttons (shadcn's own size). Their panels are anchored popover layers, closed as inserted, so check does not read them.
      ...allowParts('tap-target', 'shadcn.popover', 'trigger'),
      ...allowParts('tap-target', 'shadcn.hover-card', 'trigger'),
      ...allowParts('tap-target', 'shadcn.tooltip', 'trigger'),
      ...allowParts('tap-target', 'shadcn.dropdown-menu', 'trigger'),
      ...allowParts('tap-target', 'shadcn.context-menu', 'more'), // the no-script "Actions" button, 36 px like the menu triggers
      // input OTP: the field lies over the slots, which are unseen until the script fills them
      ...allowParts('overlap', 'shadcn.input-otp', 'code', 'row'),
      // the form look's buttons are shadcn's own xs (24 px) and default (32 to 36 px)
      ...allowParts('tap-target', 'shadcn.input-otp', 'resend', 'verify'),
      // resizable's grip is wider than its 1 px handle, as shadcn's
      ...allowParts('overflow', 'shadcn.resizable', 'h1g'),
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
      // n5: trace, code-block and questionnaire. Contrast: the code block's text and line numbers are muted-foreground and its highlighted fill (3.6 to 4.3:1, shadcn's own colours); the trace's title and description are under 3:1 when pending (opacity-60) and have no entry (gap contrast-pending-step); 
      ...allowParts('contrast', 'shadcn.code-block', 'code', 'label', 'mark2', 'mark3', ...Array.from({ length: 12 }, (_, i) => `num${i + 1}`)),
      ...allowParts('tap-target', 'shadcn.code-block', 'copy'),
      // the code block's floating actions lie over its content; the trace's trigger and link, and the questionnaire's choice button, are transparent hit areas over their row (shadcn's `absolute inset-0` button and link), so they overlap what they cover and the choice is as wide as its parent
      ...allowParts('overlap', 'shadcn.code-block', 'actions', 'content'),
      ...allowParts('overlap', 'shadcn.trace', 'chevron', 'icon', 'line', 'link', 'title', 'trigger'),
      // the checked layer's fill is muted and check reads it though it is invisible until picked: the description on it is shadcn's own pair (4.3:1)
      ...[1, 2, 3].flatMap((k) => allowParts('contrast', 'shadcn.questionnaire', `c1${k}d2`)),
      ...[1, 2, 3].flatMap((k) => allowParts('overlap', 'shadcn.questionnaire', `c1${k}b`, `c1${k}i`, `c1${k}l`, `c1${k}o`)), // o: the checked layer lies over the indicator
      ...[1, 2, 3].flatMap((k) => allowParts('stretched-button', 'shadcn.questionnaire', `c1${k}b`)),
      // shadcn's Select: a trigger of 28 to 36 px, under the 44 px tap target, and its button lies over the value's words (the whole trigger opens)
      ...allowParts('tap-target', 'shadcn.select', 'btn'),
      ...allowParts('overlap', 'shadcn.select', 'btn', 'val', 'chevron'),
      // the AI elements (pilot): shadcn's Restore is the xs button (24 px), Deny and Approve the sm button (32 px) and each suggestion the sm button (32 px), all under the 44 px tap target (shadcn's own sizes); a row's transparent trigger and its chevron lie over the row's line (shadcn's `absolute inset-0` trigger)
      ...allowParts('tap-target', 'shadcn.ai.checkpoint', 'restore'),
      ...allowParts('tap-target', 'shadcn.ai.confirmation', 'deny', 'approve'),
      ...allowParts('tap-target', 'shadcn.ai.suggestion', 's1', 's2', 's3', 's4', 's5', 's6'),
      ...['reasoning', 'tool', 'sources'].flatMap((b) => allowParts('overlap', `shadcn.ai.${b}`, 'chevron', 'line', 'trigger')),
      // the AI elements after the pilot (rows of ai-rows.ts): the same overlaps as shadcn.trace's (a row's transparent trigger, its chevron and its line; a link's icon, title and arrow under its transparent link) and the stack frames' mono text on its muted fill (shadcn's own colours)
      ...allowParts('contrast', 'shadcn.ai.stack-trace', 'f70', 'f71', 'f72', 'f73', 'f90', 'f91', 'f92', 'f93'),
      ...allowParts('overlap', 'shadcn.ai.chain-of-thought', 'k7', 'k8', 'l7a', 'l7i', 'l7t', 'l8a', 'l8i', 'l8t', 'r1chevron', 'r1line', 'r1trigger', 'r3chevron', 'r3line', 'r3trigger', 'r5chevron', 'r5line', 'r5trigger', 'r9chevron', 'r9line', 'r9trigger'),
      // the later AI elements (file tree, context, citation, the two composer forms, chat, test results, subagent): shadcn's own sizes, under the 44 px tap target (tree rows of 28 px, 32 in New York; buttons of 24 to 32 px), its full-width tree rows, the transparent trigger over a row and its muted line number
      ...allowParts('tap-target', 'shadcn.ai.file-tree', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'),
      ...allowParts('tap-target', 'shadcn.ai.context', 'trigger'),
      ...allowParts('tap-target', 'shadcn.ai.inline-citation', 'trigger'),
      ...allowParts('stretched-button', 'shadcn.ai.file-tree', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'),
      ...allowParts('overlap', 'shadcn.ai.test-results', 'r1line', 'r1trigger', 'r1chevron', 'r3line', 'r3trigger', 'r3chevron', 'r8line', 'r8trigger', 'r8chevron', 'r11line', 'r11trigger', 'r11chevron', 'r14line', 'r14trigger', 'r14chevron', 'r17line', 'r17trigger', 'r17chevron'),
      ...allowParts('overlap', 'shadcn.ai.subagent', 'r1line', 'r1trigger', 'r1chevron', 'r3line', 'r3trigger', 'r3chevron', 'r5line', 'r5trigger', 'r5chevron', 'r7line', 'r7trigger', 'r7chevron'),
      ...allowParts('contrast', 'shadcn.ai.chat', 'kcode1'),
      ...allowParts('contrast', 'shadcn.ai.chat', 'knum1'),
      ...allowParts('tap-target', 'shadcn.ai.model-selector', 'attach', 'modeltrigger', 'efforttrigger', 'send'),
      ...allowParts('tap-target', 'shadcn.ai.prompt-input', 'attach', 'modeltrigger', 'efforttrigger', 'send'),
      // the composer's addon lies over the bottom of its text area, which carries the box and the ring (ai-prompt.ts ringTextarea)
      ...['chat', 'prompt-input', 'model-selector'].flatMap((b) => allowParts('overlap', `shadcn.ai.${b}`, 'message', 'addon')),
      ...allowParts('tap-target', 'shadcn.ai.chat', 'reset', 'context', 'send', 'kcopy', 'xqcopy', 'xedit', 'xcopy', 'xgood', 'xbad', 'xretry'),
      ...allowParts('overlap', 'shadcn.ai.chat', 'r1line', 'r1trigger', 'r1chevron', 'r3line', 'r3trigger', 'r3chevron'),
      ...allowParts('overlap', 'shadcn.ai.plan', 'r1chevron', 'r1line', 'r1trigger'),
      ...allowParts('overlap', 'shadcn.ai.queue', 'r10chevron', 'r10line', 'r10trigger', 'r1chevron', 'r1line', 'r1trigger', 'r3chevron', 'r3line', 'r3trigger', 'r6chevron', 'r6line', 'r6trigger', 'r8chevron', 'r8line', 'r8trigger'),
      ...allowParts('overlap', 'shadcn.ai.stack-trace', 'k4', 'k5', 'k6', 'k7', 'l4i', 'l4t', 'l5i', 'l5t', 'l6i', 'l6t', 'l7i', 'l7t', 'r1chevron', 'r1line', 'r1trigger', 'r3chevron', 'r3line', 'r3trigger', 'r6chevron', 'r6line', 'r6trigger', 'r8chevron', 'r8line', 'r8trigger'),
      ...allowParts('overlap', 'shadcn.ai.task', 'r1chevron', 'r1line', 'r1trigger', 'r6chevron', 'r6line', 'r6trigger'),
      ...allowParts('overlap', 'shadcn.ai.terminal', 'r1chevron', 'r1line', 'r1trigger', 'r2chevron', 'r2line', 'r2trigger', 'r3chevron', 'r3line', 'r3trigger', 'r5chevron', 'r5line', 'r5trigger'),
      ...chartAllows(),
    ]),
    blocks: BLOCKS.map((b) => own[b.id] ?? b),
  }
}

/** The default is New York. */
const plugin: Plugin = makePlugin()

export default plugin

export { COLOURS } from './tokens.ts'
export { DESTRUCTIVE_TINT } from './palette.ts'
export { THEME_PICKER } from './looks.ts'
