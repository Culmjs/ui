// Hand-kept inputs of build-map.mjs: which kit block stands for which shadcn component, and the previews judged one by one.
// Every other preview of a component the kit covers is classified by code (build-map.mjs, `autoClassify`), never left blank.

// ui component (the name in `npx shadcn@latest add <name>`, and in a preview's `@/styles/*/ui/<name>` import) -> the kit blocks that draw it.
export const KIT_FOR = {
  accordion: ['shadcn.accordion'],
  alert: ['shadcn.alert'],
  'alert-dialog': ['shadcn.alert-dialog'],
  'aspect-ratio': ['shadcn.aspect-ratio'],
  attachment: ['shadcn.attachment', 'shadcn.attachment-group'],
  avatar: ['shadcn.avatar', 'shadcn.avatar-group'],
  badge: ['shadcn.badge'],
  breadcrumb: ['shadcn.breadcrumb'],
  bubble: ['shadcn.bubble'],
  button: ['shadcn.button'],
  carousel: ['shadcn.carousel'],
  'button-group': ['shadcn.button-group'],
  card: ['shadcn.card'],
  checkbox: ['shadcn.checkbox'],
  collapsible: ['shadcn.collapsible'],
  dialog: ['shadcn.dialog'],
  drawer: ['shadcn.drawer'],
  'dropdown-menu': ['shadcn.dropdown-menu'],
  empty: ['shadcn.empty'],
  field: ['shadcn.field', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator'],
  form: ['shadcn.form'],
  'hover-card': ['shadcn.hover-card'],
  input: ['shadcn.input'],
  'input-group': ['shadcn.input-group'],
  item: ['shadcn.item', 'shadcn.item-group'],
  kbd: ['shadcn.kbd'],
  label: ['shadcn.label'],
  marker: ['shadcn.marker'],
  menubar: ['shadcn.menubar'],
  message: ['shadcn.message'],
  'native-select': ['shadcn.native-select'],
  'navigation-menu': ['shadcn.navigation-menu'],
  pagination: ['shadcn.pagination'],
  popover: ['shadcn.popover'],
  progress: ['shadcn.progress'],
  'radio-group': ['shadcn.radio-group'],
  separator: ['shadcn.separator'],
  skeleton: ['shadcn.skeleton'],
  sonner: ['shadcn.sonner'],
  spinner: ['shadcn.spinner'],
  slider: ['shadcn.slider'],
  switch: ['shadcn.switch'],
  table: ['shadcn.table'],
  tabs: ['shadcn.tabs'],
  textarea: ['shadcn.textarea'],
  questionnaire: ['shadcn.questionnaire'],
  trace: ['shadcn.trace'],
  'code-block': ['shadcn.code-block'],
  toggle: ['shadcn.toggle'],
  'toggle-group': ['shadcn.toggle-group'],
  tooltip: ['shadcn.tooltip'],
  toast: ['shadcn.toast'],
  typography: ['shadcn.typography'],
}

// The AI Elements built so far (the pilot of six): the page's slug to its block. An AI Element is a composition of kit blocks and has no file in shadcn (the docs name the parts it is built from), so each block is that composition in one piece; its id is `shadcn.ai.<slug>` (own id space: `message` there is not the kit's message).
export const AI_KIT_FOR = {
  checkpoint: ['shadcn.ai.checkpoint'],
  confirmation: ['shadcn.ai.confirmation'],
  reasoning: ['shadcn.ai.reasoning'],
  sources: ['shadcn.ai.sources'],
  suggestion: ['shadcn.ai.suggestion'],
  tool: ['shadcn.ai.tool'],
  plan: ['shadcn.ai.plan'],
  task: ['shadcn.ai.task'],
  queue: ['shadcn.ai.queue'],
  'chain-of-thought': ['shadcn.ai.chain-of-thought'],
  terminal: ['shadcn.ai.terminal'],
  'stack-trace': ['shadcn.ai.stack-trace'],
  'file-tree': ['shadcn.ai.file-tree'],
  message: ['shadcn.message'],
  context: ['shadcn.ai.context'],
  'inline-citation': ['shadcn.ai.inline-citation'],
  'test-results': ['shadcn.ai.test-results'],
  subagent: ['shadcn.ai.subagent'],
}

// One line per judgement. have(kitId, look, settings, note?) / partial(kitId, why).
const have = (kitId, look, settings, note) => ({ status: 'have', kitId, look, settings, note: note ?? null })
const partial = (kitId, note) => ({ status: 'partial', kitId, note })

const FORM = 'a control goes inside a form (core refuses one outside it)'
// an example that is several kit blocks side by side: the blocks keep their own settings, scripts/parity-have.mts holds the arrangement (container gaps are the kit's own shadcn.field-layout values, new-york)
const ARRANGED = 'an arrangement of kit blocks (scripts/parity-have.mts); container gaps are the kit\'s field-layout values (Field 12, FieldGroup 28, FieldSet 24)'
const TICK = "the kit draws shadcn's own control (core 1.5 draws a tick box from its style: appearance none, a border, a fill, a check, dot or sliding thumb)"

const THREAD = 'the docs preview is a whole thread (shadcn.message and shadcn.bubble blocks around it, which the gallery arranges as a frame); the element itself is one block, drawn'
const LIVE = 'the demo streams; the kit draws the finished or the paused state as a look (the page is static)'

export const PREVIEWS = {
  // popover, hover-card, tooltip, dropdown-menu (wave 2, lane n2): anchored popover layers (the hover card and the tooltip open on hover), so every example is judged against what the layer is, closed as the docs previews show them
  'popover-basic': have('shadcn.popover', 'default', 'label="Open Popover"; title="Dimensions"; description="Set the dimensions for the layer."; closed (the preview is closed)'),
  'popover-demo': partial('shadcn.popover', 'four Label and Input rows in the content (a width, a max width and two heights): the kit popover holds a header only (gap popover-field-row)'),
  'popover-alignments': partial('shadcn.popover', 'three popovers with small triggers and one line of text in a 160 px content: the kit popover has a fixed 288 px content with a title and a description, no text-only form (looks start, center and end exist as top/bottom-start/center/end)'),
  'popover-form': partial('shadcn.popover', 'a form (fields, inputs) in the content: the kit popover holds a header only (gap popover-field-row)'),
  'popover-rtl': partial('shadcn.popover', 'right-to-left text and placement: the kit has no direction setting'),
  'hover-card-demo': partial('shadcn.hover-card', 'the card matches in words (label, title, description, joined) but not in numbers: the example has gap 0.5 and w-64 in nova (the kit card has a 4 px gap), and a delay of 10 ms and 100 ms that the kit has no setting for (gap hover-card-delay)'),
  'hover-card-sides': partial('shadcn.hover-card', 'four cards on the four sides (looks left-center, top-center, default, right-center) with a title and a sentence: the kit card always draws its "Joined" line too (gap hover-card-joined)'),
  'hover-card-rtl': partial('shadcn.hover-card', 'right-to-left text and placement: the kit has no direction setting'),
  'tooltip-demo': have('shadcn.tooltip', 'default', 'label="Hover"; text="Add to library"; closed (the preview is closed)'),
  'tooltip-sides': have('shadcn.tooltip', 'default', 'four blocks: looks left, default (top), bottom and right, label "Left", "Top", "Bottom", "Right"; text="Add to library"', 'scripts/parity-have.mts holds the arrangement (a row, 8 px apart)'),
  'tooltip-keyboard': partial('shadcn.tooltip', 'a Kbd inside the tooltip text: the kit tooltip holds one line of text (gap tooltip-kbd)'),
  'tooltip-disabled': partial('shadcn.tooltip', 'a tooltip on a disabled button wrapped in a span: the kit trigger is its own button, with no disabled setting beside the tooltip'),
  'tooltip-rtl': partial('shadcn.tooltip', 'right-to-left text and placement: the kit has no direction setting'),
  'dropdown-menu-demo': partial('shadcn.dropdown-menu', 'the preview is a 160 px menu of Profile, Billing, Settings (with shortcuts), Team, a submenu and more; the kit default look is the new-york demo (224 px, Keyboard shortcuts, New Team, GitHub, Support, API, Log out): the rows and the width differ'),
  'dropdown-menu-basic': partial('shadcn.dropdown-menu', 'the preview is Profile, Billing, Settings, a separator, GitHub, Support and a disabled API; the kit has these rows inside its default look with more beside them (no setting removes rows)'),
  'dropdown-menu-submenu': partial('shadcn.dropdown-menu', 'the submenu rows differ from the default look\'s one (Email, Message, More...) and its place is not read against a reference (gap dropdown-menu-sub-place)'),
  'dropdown-menu-shortcuts': partial('shadcn.dropdown-menu', 'Profile, Billing, Settings, Log out with shortcuts: the default look has these among other rows (no setting removes rows)'),
  'dropdown-menu-icons': partial('shadcn.dropdown-menu', 'every item has a leading icon: the kit menu items hold text and a shortcut only (gap dropdown-menu-item-icon)'),
  'dropdown-menu-checkboxes': partial('shadcn.dropdown-menu', 'look checkboxes draws the same three rows (Status Bar on, Activity Bar disabled, Panel) in a 224 px menu with a separator under the label; the preview is 160 px with no separator'),
  'dropdown-menu-checkboxes-icons': partial('shadcn.dropdown-menu', 'check items with leading icons: the kit menu items hold text only (gap dropdown-menu-item-icon)'),
  'dropdown-menu-radio-group': partial('shadcn.dropdown-menu', 'look radio draws the same three rows (Bottom on) in a 224 px menu with a separator under the label; the preview is 128 px with no separator'),
  'dropdown-menu-radio-icons': partial('shadcn.dropdown-menu', 'radio items with leading icons: the kit menu items hold text only (gap dropdown-menu-item-icon)'),
  'dropdown-menu-destructive': partial('shadcn.dropdown-menu', 'a destructive item with leading icons (Edit, Share, Delete): the kit has no destructive item or item icons (gap dropdown-menu-item-icon)'),
  'dropdown-menu-avatar': partial('shadcn.dropdown-menu', 'an avatar as the trigger and an account menu with icons: the kit trigger is an outline button'),
  'dropdown-menu-complex': partial('shadcn.dropdown-menu', 'a large menu with icons, submenus with check and radio items and a destructive item: the kit menu has none of those parts together'),
  'dropdown-menu-rtl': partial('shadcn.dropdown-menu', 'right-to-left text and placement: the kit has no direction setting'),

  // accordion: the kit has one look, `faq`, three question/answer pairs; `open` and `group` set single or multiple
  'accordion-demo': have('shadcn.accordion', 'faq', 'question1..3 and answer1..3 = the three pairs; open=1; group=a name of its own'),
  'accordion-basic': have('shadcn.accordion', 'faq', 'question1..3 and answer1..3 = the three pairs; open=1; group=a name of its own'),
  'accordion-multiple': have('shadcn.accordion', 'faq', 'question1..3 and answer1..3 = the three pairs; open=1; group="" (an empty group lets several stay open)'),
  'accordion-disabled': partial('shadcn.accordion', 'the second item is disabled: the kit has no per-item disabled setting (native details)'),
  'accordion-borders': partial('shadcn.accordion', 'the items sit in a rounded border with px-4: the kit has no bordered form'),
  'accordion-card': partial('shadcn.accordion', 'the accordion is inside a Card: the kit card has no content slot for a block'),
  // carousel (n4): four looks draw the docs' four examples; the slide is a state the buttons step (500 ms out), no drag and no script
  'carousel-demo': have('shadcn.carousel', 'default', 'slide1..5 = the five numbers'),
  'carousel-size': have('shadcn.carousel', 'size', 'slide1..5 = the five numbers; three slides in view (the lg basis-1/3)'),
  'carousel-spacing': have('shadcn.carousel', 'spacing', 'slide1..5 = the five numbers; three slides in view, 4 px apart'),
  'carousel-orientation': have('shadcn.carousel', 'vertical', 'slide1..5 = the five numbers; two slides in view in a 200 px column'),
  'carousel-api': partial('shadcn.carousel', 'a "Slide 1 of 5" line under the carousel that the carousel api (setApi, api.on("select")) keeps up to date: the kit draws the carousel, but a text that follows its state needs a script'),
  'carousel-plugin': partial('shadcn.carousel', 'the autoplay plugin moves the strip every 2 s and stops on mouse enter: the kit has no timer'),
  // sonner and toast (n4): one toast the page shows: a trigger button and a manual popover in the corner; the toast slides in from the bottom edge
  'sonner-demo': have('shadcn.sonner', 'default', 'label="Show Toast", title="Event has been created", description="Sunday, December 03, 2023 at 9:00 AM", actionLabel="Undo"'),
  'sonner-description': have('shadcn.sonner', 'default', 'label="Show Toast", title="Event has been created", description="Monday, January 3rd at 6:00pm", showAction="" (no Undo)'),
  'sonner-types': partial('shadcn.sonner', 'six buttons: Default, Success, Info, Warning, Error and Promise. The kit draws the first five (type=success, info, warning, error, none; one sonner each); Promise shows a loading toast that turns into a success toast two seconds later, and the kit has no timer'),
  'sonner-position': have('shadcn.sonner', 'default', 'six sonners, one per place (position=top-left, top-center, top-right, bottom-left, bottom-center, bottom-right), each with its label and the title only'),
  'toast-demo': have('shadcn.toast', 'default', 'label="Show Toast", title="Event created", description="Sunday, December 3 at 9:00 AM"'),
  'toast-types': have('shadcn.toast', 'default', 'one toast per type (type=success, info, warning, error, loading), each with its own label and title'),
  'toast-promise': partial('shadcn.toast', 'toast.promise moves one toast from loading to success two seconds later: the kit draws the loading toast and the success toast, and has no timer to move from one to the other'),

  // alert
  'alert-destructive': have('shadcn.alert', 'with-icon', 'variant=destructive; icon=alert-circle; title; description'),
  'alert-demo': partial('shadcn.alert', 'two alerts (look with-icon, icon=info for one); the other draws lucide circle-check, which core\'s icon table does not hold (nearest: check)'),
  'alert-basic': partial('shadcn.alert', 'draws lucide circle-check (CheckCircle2Icon); core\'s icon table has check, not circle-check'),
  'alert-action': have('shadcn.alert', 'with-icon', 'variant=default; icon=alert-circle; title; description; showAction=show; actionLabel="Undo"', `Nova and Rhea only: the AlertAction (Base's alert-example.tsx: a Button size xs in an absolute div at the top right, the alert's right padding 72); New York's alert has none, so its page and a New York site do not show the action`),
  'alert-colors': partial('shadcn.alert', 'custom amber colours by class (border, bg, text) and lucide triangle-alert: neither is a setting'),

  // alert-dialog
  'alert-dialog-demo': have('shadcn.alert-dialog', 'default', 'label="Show Dialog"; title; description; cancelLabel="Cancel"; actionLabel="Continue"'),
  'alert-dialog-basic': have('shadcn.alert-dialog', 'default', 'label="Show Dialog"; title; description; cancelLabel="Cancel"; actionLabel="Continue"'),
  'alert-dialog-small': have('shadcn.alert-dialog', 'default', 'size=sm; label="Show Dialog"; title; description; cancelLabel="Don\'t allow"; actionLabel="Allow"'),
  'alert-dialog-media': partial('shadcn.alert-dialog', 'media=show works, but the icon is lucide circle-fading-plus, which core\'s icon table does not hold'),
  'alert-dialog-small-media': partial('shadcn.alert-dialog', 'media=show with size=sm works, but the icon is lucide bluetooth, which core\'s icon table does not hold'),
  'alert-dialog-destructive': partial('shadcn.alert-dialog', 'a destructive-tinted media square with lucide trash-2 (not in the icon table), a link inside the description, destructive trigger and action'),

  // aspect-ratio
  'aspect-ratio-demo': have('shadcn.aspect-ratio', '16-9', 'src=a sample photo; alt=Photo'),
  'aspect-ratio-square': have('shadcn.aspect-ratio', '1-1', 'src=a sample photo; alt=Photo', 'the 12rem width is the page container\'s'),
  'aspect-ratio-portrait': have('shadcn.aspect-ratio', '16-9', 'ratio=0.5625 (9/16, inside the 0.25 to 4 range); src=a sample photo; alt=Photo', 'the 10rem width is the page container\'s'),

  // attachment
  'attachment-sizes': have('shadcn.attachment', 'default', 'three blocks: size=default, size=sm, size=xs; title and description per card; descriptionShown="" on the xs one'),
  'attachment-states': partial('shadcn.attachment', 'five states exist as the state setting (idle, uploading, processing, error, done); the error card\'s retry action uses lucide refresh-cw and the cards\' per-state media icons are not settings; not verified card by card'),
  'attachment-demo': partial('shadcn.attachment-group', 'a group of three image cards plus an uploading card and a file card: the kit group has fixed looks (group: 3 cards of 256 px, gallery: 5 pictures of 120 px)'),
  'attachment-image': partial('shadcn.attachment-group', 'three vertical image cards with a trigger link each: the kit gallery look draws five pictures of 120 px, not three'),
  'attachment-group': partial('shadcn.attachment-group', 'look group draws three fixed cards; this preview\'s cards and their icons differ and are not settings'),
  'attachment-trigger': partial('shadcn.attachment', 'the trigger opens a Dialog holding a preview: needs shadcn.dialog around an attachment (no nesting), lucide file-search is not in the icon table'),

  // avatar: every preview uses the docs' grayscale class on the picture, a custom badge colour or a missing glyph
  'avatar-basic': partial('shadcn.avatar', 'look image draws the picture, but the preview puts the docs-only grayscale class on it: the kit draws colour'),
  'avatar-badge': partial('shadcn.avatar', 'badge=show draws a dot; the preview colours it green (bg-green-600): the kit badge colour is not a setting'),
  'avatar-badge-icon': partial('shadcn.avatar', 'the badge holds a plus icon: the kit badge is a plain dot'),
  'avatar-group': partial('shadcn.avatar-group', 'the kit group draws three initials avatars with a ring; the preview draws three pictures'),
  'avatar-group-count': partial('shadcn.avatar-group', 'the kit group draws initials and a +3 count; the preview draws pictures with the count'),
  'avatar-group-count-icon': partial('shadcn.avatar-group', 'the count holds a plus icon and the avatars are pictures: the kit group draws initials and "+3"'),
  'avatar-size': partial('shadcn.avatar', 'size=sm, default, lg exist (three blocks, look image), but the preview puts a grayscale class on the row'),
  'avatar-demo': partial('shadcn.avatar', 'five avatars: a plain one, a badge, a group and a group count; the picture group is not a kit look'),

  // badge
  'badge-demo': have('shadcn.badge', 'default', 'four blocks: variant=default, secondary, destructive, outline; label="Badge", "Secondary", "Destructive", "Outline"'),
  'badge-variants': have('shadcn.badge', 'default', 'five blocks: variant=default, secondary, destructive, outline, ghost; label="Default", "Secondary", "Destructive", "Outline", "Ghost"'),
  'badge-icon': partial('shadcn.badge', 'the icon setting exists (variant=secondary and outline), but lucide badge-check and bookmark are not in core\'s icon table'),
  'badge-link': partial('shadcn.badge', 'look link exists (linkLabel, link), but lucide arrow-up-right is not in core\'s icon table (arrow-right and external are)'),
  'badge-colors': partial('shadcn.badge', 'five custom colours by class (blue, green, sky, purple, red): the kit badge takes only its six variants'),
  'badge-spinner': partial('shadcn.badge', 'a Spinner sits inside the badge: the kit badge holds one named icon, not a spinner block'),

  // breadcrumb
  'breadcrumb-basic': have('shadcn.breadcrumb', 'default', 'label1="Home"; link1={url:"/"}; label2="Components"; link2={url:"/docs/components"}; page="Breadcrumb"; separator=chevron-right'),
  'breadcrumb-link': have('shadcn.breadcrumb', 'default', 'label1="Home"; link1={url:"/"}; label2="Components"; link2={url:"/docs/components"}; page="Breadcrumb"', 'the preview wraps the links in next/link; the block draws a plain link'),
  'breadcrumb-ellipsis': have('shadcn.breadcrumb', 'ellipsis', 'label1="Home"; link1={url:"/"}; label2="Components"; link2={url:"/docs/components"}; page="Breadcrumb"'),
  'breadcrumb-separator': partial('shadcn.breadcrumb', 'the separator setting takes an icon name, but lucide dot is not in core\'s icon table'),
  'breadcrumb-dropdown': partial('shadcn.breadcrumb', 'a DropdownMenu opens from the middle crumb: shadcn.dropdown-menu exists, but a breadcrumb cannot hold another block'),
  'breadcrumb-demo': partial('shadcn.breadcrumb', 'the ellipsis is a DropdownMenu trigger button: shadcn.dropdown-menu exists, but a breadcrumb cannot hold another block'),

  // bubble
  'bubble-alignment': have('shadcn.bubble', 'default', 'two blocks: variant=muted align=start; variant=default align=end; text per bubble'),
  'bubble-group-demo': partial('shadcn.bubble', 'arranged as a column of look default, look group (align=end, reaction "👀" at the start) and look default, it matches except that an align=start bubble sits centred in a site with centreMaxWidth, where shadcn puts it at the left: the block writes no slot align for start'),
  'bubble-demo': partial('shadcn.bubble', 'five bubbles in two groups with reactions: the group look is fixed at three bubbles'),
  'bubble-variants': partial('shadcn.bubble', 'seven variants exist as the variant setting, but the preview adds reactions and a markdown bubble'),
  'bubble-link-button': partial('shadcn.bubble', 'look link makes one bubble a button; the preview mixes four bubbles with two button bubbles in one group'),
  'bubble-reactions': partial('shadcn.bubble', 'look confirm draws a reaction button; the preview has four bubbles with different reaction sets and sides'),
  'bubble-collapsible': partial('shadcn.bubble', 'a Collapsible inside a bubble: no nesting of shadcn.collapsible in shadcn.bubble'),
  'bubble-tooltip': partial('shadcn.bubble', 'a Tooltip on a reaction button: shadcn.tooltip exists, but a bubble cannot hold another block'),
  'bubble-popover': partial('shadcn.bubble', 'a Popover on a reaction button: shadcn.popover exists, but a bubble cannot hold another block'),

  // button
  'button-default': have('shadcn.button', 'default', 'variant=default; label="Button"'),
  'button-outline': have('shadcn.button', 'default', 'variant=outline; label="Outline"'),
  'button-secondary': have('shadcn.button', 'default', 'variant=secondary; label="Secondary"'),
  'button-ghost': have('shadcn.button', 'default', 'variant=ghost; label="Ghost"'),
  'button-destructive': have('shadcn.button', 'default', 'variant=destructive; label="Destructive"'),
  'button-link': have('shadcn.button', 'default', 'variant=link; label="Link"'),
  'button-aschild': have('shadcn.button', 'default', 'label="Login"; link={url:"/login"} (a link makes it an <a>)'),
  'button-demo': partial('shadcn.button', 'two blocks (variant=outline label "Button"; variant=outline size=icon), but lucide arrow-up is not in core\'s icon table (an icon size draws a star until icon is set)'),
  'button-size': partial('shadcn.button', 'all eight sizes exist as the size setting (xs, sm, default, lg, icon-xs, icon-sm, icon, icon-lg), but the arrow-up-right icon is not in core\'s icon table'),
  'button-icon': partial('shadcn.button', 'size=icon variant=outline exists, but lucide circle-fading-arrow-up is not in core\'s icon table'),
  'button-with-icon': partial('shadcn.button', 'variant=outline size=sm label="New Branch" exists, but tabler git-branch is not in core\'s icon table'),
  'button-rounded': partial('shadcn.button', 'a rounded-full icon button: radius is not a setting (the kit button is rounded-md, 8 px) and arrow-up is not in the icon table'),
  'button-spinner': partial('shadcn.button', 'a Spinner inside the button: the kit button holds one named icon, not a spinner block'),

  // button-group
  'button-group-orientation': partial('shadcn.button-group', 'look vertical exists with three labelled buttons; the preview has two icon-only outline buttons (plus, minus)'),
  'button-group-separator': partial('shadcn.button-group', 'look separated exists (variant=secondary) with three buttons; the preview has two, and the kit has no setting for the count'),
  'button-group-split': partial('shadcn.button-group', 'look separated exists, but the second button is an icon button (size=icon): the group sets one variant and no sizes'),
  'button-group-size': partial('shadcn.button-group', 'the group has no size setting (sm, default, lg and icon sizes are shadcn\'s)'),

  // card: every preview holds inputs, a toggle group, an image or a Badge in the card; the kit card is title, description, one footer button and a header action
  'card-small': partial('shadcn.card', 'a Card size=sm with content text and a footer button: the kit card has no size and no content text'),
  'card-edge-to-edge': partial('shadcn.card', 'long content between header and footer: the kit card has no content slot'),
  'card-image': partial('shadcn.card', 'an image, a Badge and a footer button: the kit card has no image or badge slot'),

  // checkbox
  'checkbox-basic': have('shadcn.checkbox', 'default', 'label="Accept terms and conditions"', `${FORM}; ${TICK}`),
  'checkbox-invalid': have('shadcn.checkbox', 'default', 'label="Accept terms and conditions"; invalid=true', `${FORM}; ${TICK}`),
  'checkbox-disabled': have('shadcn.checkbox', 'default', 'label="Enable notifications"; disabled=true', `${FORM}; ${TICK}`),
  'checkbox-description': partial('shadcn.checkbox', 'a description under the label: the kit checkbox has label only (shadcn.field-text description beside it is an unmeasured composition)'),

  // tabs: three tabs and their panels (the kit holds exactly three), looks default, line, vertical, vertical-line and icons; the panel text is the setting text1..3, empty here where the example draws only the list
  'tabs-demo': partial('shadcn.tabs', 'four tabs (Overview, Analytics, Reports, Settings), each panel a Card with a title, a description and a line of text: the kit has three tabs and a panel holds one line of text, and a card cannot be nested in it'),
  'tabs-line': have('shadcn.tabs', 'line', 'label1..3 = Overview, Analytics, Reports; text1..3 empty (the example draws the list only)'),
  'tabs-vertical': have('shadcn.tabs', 'vertical', 'label1..3 = Account, Password, Notifications; text1..3 empty (the example draws the list only)'),
  'tabs-disabled': have('shadcn.tabs', 'disabled', 'the disabled look draws Home and a disabled tab (half opaque, no click, no focus) as a row with a text, with the first panel; the tab has no role or aria-disabled (gap tabs-attribute-names)'),
  'tabs-icons': have('shadcn.tabs', 'icons', 'the icons look draws the two tabs, Preview with an app-window icon and Code with a code icon; label1 = Preview, label2 = Code'),

  // toggle
  'toggle-demo': have('shadcn.toggle', 'default', 'variant=outline; size=sm; icon=bookmark; label=Bookmark; fill=true (the icon fills with the pressed text colour: Nova and Rhea\'s fill-accent-foreground; New York\'s docs fill it blue-500, drawn as the hex #2b7fff with a transparent pressed pill)'),
  'toggle-outline': have('shadcn.toggle', 'default', 'variant=outline; icon=italic label=Italic, and icon=bold label=Bold (two toggles side by side)', 'arrangement: scripts/parity-have.mts'),
  'toggle-text': have('shadcn.toggle', 'default', 'icon=italic; label=Italic'),
  'toggle-sizes': have('shadcn.toggle', 'default', 'variant=outline; icon=none; size=sm, default and lg with label Small, Default and Large (three toggles)', 'arrangement: scripts/parity-have.mts'),
  'toggle-disabled': have('shadcn.toggle', 'default', 'icon=none; label=Disabled; disabled=true; and the same with variant=outline (two toggles)', 'arrangement: scripts/parity-have.mts'),

  // toggle-group: three items; each holds an icon or a label
  'toggle-group-demo': have('shadcn.toggle-group', 'multiple', 'variant=outline; the three icons (bold, italic, underline)'),
  'toggle-group-outline': partial('shadcn.toggle-group', 'an outline group of two items, All (on) and Missed: the kit group has three items; the example also starts with All on, and the kit group starts all off'),
  'toggle-group-sizes': partial('shadcn.toggle-group', 'two outline groups of four items (Top, Bottom, Left, Right), the first size sm, with Top on: the kit group has three items and starts all off'),
  'toggle-group-spacing': partial('shadcn.toggle-group', 'an outline sm group of four items, Top on, with spacing 2: the kit has the spaced look with three items and starts all off'),
  'toggle-group-vertical': have('shadcn.toggle-group', 'vertical', 'variant=outline; size=sm; the three icons (Base\'s orientation="vertical"; New York\'s toggle-group has no orientation, so New York draws the same column with no page to match)'),
  'toggle-group-disabled': have('shadcn.toggle-group', 'disabled', 'the three icons (bold, italic, underline), disabled'),
  'toggle-group-font-weight-selector': partial('shadcn.toggle-group', "four 64 px squares in a Field, each holding two lines (Aa in its own weight at 24 px, and the weight's name at 12 px), a label above and a description with code below: the kit's weights look has three outline large items, two apart, each in its own weight with the words Aa; a button holds one line in one size, so the two lines, the 64 px square and the Field are not drawn (gap toggle-group-font-weight-selector)"),

  // collapsible
  'collapsible-demo': partial('shadcn.collapsible', 'the kit draws the old demo (a heading, a chevrons button, an always-visible first item and two more); this preview has a heading, a bordered Status row and two bordered two-line panels'),

  // dialog
  // drawer
  // the site shows this example in Rhea (Base UI), where the demo is "Pick a delivery time": a secondary trigger, radio cards (Standard, Express, Pickup) and Submit and Cancel in a panel that opens from the right on a desktop. Move Goal is the Radix demo (Nova and New York), which the kit draws exactly. The radio cards are arranged from shadcn.radio-group and the buttons from shadcn.button, but the kit drawer holds Move Goal only (no slot for other content: gap drawer-content) and a layer cannot be pinned to the right (gap drawer-side-pins)
  'drawer-demo': partial('shadcn.drawer', 'Rhea (Base UI) shows "Pick a delivery time" (a secondary trigger, radio cards, a panel from the right on a desktop); the kit draws Move Goal, the Radix demo of Nova and New York, from the bottom edge, in all three styles (gaps drawer-content, drawer-side-pins). The delivery content is radio cards and buttons the kit already has, so only the drawer slot and the side are missing'),
  'drawer-sides': partial('shadcn.drawer', 'four buttons opening a drawer from top, right, bottom and left: direction=bottom or top; core pins a layer to the top or bottom edge only (gap drawer-side-pins)'),
  'drawer-swipe-handle': partial('shadcn.drawer', 'a drawer with a swipe handle (Base UI): the kit draws vaul\'s handle where the style has one and has no swipe (gap drawer-swipe)'),
  'drawer-nested': partial('shadcn.drawer', 'a drawer opened from inside a drawer: no nesting of one shadcn.drawer in another, and no swipe (gap drawer-swipe)'),
  'drawer-non-modal': partial('shadcn.drawer', 'a non-modal drawer that leaves the page usable: the kit drawer is a modal dialog (gap drawer-non-modal)'),
  'drawer-snap-points': partial('shadcn.drawer', 'a drawer that rests at several heights by dragging: the kit drawer has one height and no drag (gap drawer-swipe)'),
  'drawer-dialog': partial('shadcn.drawer', 'a dialog on a desktop and a drawer on a phone, from one trigger: the kit has the two as separate blocks (shadcn.dialog, shadcn.drawer) and no media-query switch of the block'),
  'drawer-scrollable-content': partial('shadcn.drawer', 'a drawer holding a long scrolling body: the kit drawer holds the Move Goal content (gap drawer-content)'),
  'drawer-rtl': partial('shadcn.drawer', 'a drawer in a right-to-left page: the kit has no direction setting (gap rtl)'),

  // menubar and navigation-menu: the kit draws the docs' Basic menubar (File with a disabled item and a separator, Edit) and the With Viewport navigation menu cut to Getting started and Documentation
  'menubar-demo': partial('shadcn.menubar', 'the docs demo has File, Edit, View and Profiles with submenus (Share, Find), checkbox and radio items: the kit draws File and Edit with plain items, shortcuts, a disabled item and a separator (gap menubar-item-kinds)'),
  'menubar-checkbox': partial('shadcn.menubar', 'View and Format menus of checkbox items: the kit has no checkbox item (gap menubar-item-kinds)'),
  'menubar-radio': partial('shadcn.menubar', 'Profiles and Theme menus of radio items: the kit has no radio item (gap menubar-item-kinds)'),
  'menubar-submenu': partial('shadcn.menubar', 'File and Edit menus with submenus: the kit has no submenu (gap menubar-item-kinds)'),
  'menubar-icons': partial('shadcn.menubar', 'menu items with icons: the kit item is a label and a shortcut (gap menubar-item-kinds)'),
  'menubar-rtl': partial('shadcn.menubar', 'a menubar in a right-to-left page: the kit has no direction setting (gap rtl)'),
  'navigation-menu-demo': partial('shadcn.navigation-menu', 'the docs demo has Home, Components and List panels beside a Docs link, with panels that slide between items: the kit draws one panel (Getting started, three links) and a Documentation link, opened by a click (gap navigation-menu-panels)'),
  'navigation-menu-rtl': partial('shadcn.navigation-menu', 'a navigation menu in a right-to-left page: the kit has no direction setting (gap rtl)'),
  'dialog-demo': partial('shadcn.dialog', 'fields=show draws Name and Username, but not their values "Pedro Duarte" and "@peduarte" (gap dialog-field-value); label="Open Dialog", title="Edit profile", saveLabel="Save changes" all exist'),
  'dialog-close-button': partial('shadcn.dialog', 'a Share dialog with one Link field holding a value and a Close button: fields draws two empty fields; footerClose=show draws the Close button'),
  'dialog-no-close-button': partial('shadcn.dialog', 'showClose="" hides the X, but the kit footer always draws Cancel and Save; this preview has no footer'),
  'dialog-sticky-footer': partial('shadcn.dialog', 'a scrolling body with a sticky footer holding one Close button: the kit footer is Cancel and Save'),
  'dialog-scrollable-content': partial('shadcn.dialog', 'a long scrolling body inside the dialog: the kit dialog has no body text'),

  // empty
  'empty-demo': partial('shadcn.empty', 'two actions (Create Project, Import Project) and a link button: the kit empty has one action; tabler folder-code is not in the icon table'),
  'empty-outline': partial('shadcn.empty', 'a dashed outline form and tabler cloud icon: the kit has no outline form'),
  'empty-background': partial('shadcn.empty', 'a gradient background and tabler bell icon: the kit has no background form'),
  'empty-avatar': partial('shadcn.empty', 'an Avatar as the media: the kit media is an icon'),
  'empty-avatar-group': partial('shadcn.empty', 'an avatar group as the media: the kit media is an icon'),
  'empty-input-group': partial('shadcn.empty', 'an input group with a kbd inside the empty: no nesting of shadcn.input-group in shadcn.empty'),

  // input: the kit input is one control; a Field wrapper adds a label, a description or a layout
  'input-basic': have('shadcn.input', 'default', 'placeholder="Enter text"', FORM),
  'input-demo': have('shadcn.input', 'default', 'a column of shadcn.input (label="API Key"; type=password; placeholder="sk-...") and shadcn.field-text look description', ARRANGED),
  'input-field': have('shadcn.input', 'default', 'a column of shadcn.input (label="Username"; placeholder="Enter your username") and shadcn.field-text look description', ARRANGED),
  'input-disabled': have('shadcn.input', 'default', 'a column of shadcn.input (label="Email"; type=email; placeholder="Email"; disabled=true) and shadcn.field-text look description', ARRANGED),
  'input-invalid': have('shadcn.input', 'default', 'a column of shadcn.input (label="Invalid Input"; placeholder="Error"; invalid=true) and shadcn.field-text look description', ARRANGED),
  'input-fieldgroup': have('shadcn.input', 'default', 'a column (28 px): shadcn.input Name; a column of shadcn.input Email and a shadcn.field-text description; a row of two shadcn.button (outline "Reset", default "Submit")', ARRANGED),
  'input-inline': have('shadcn.input', 'default', 'a row of shadcn.input (type=search; placeholder="Search...", grows) and shadcn.button label="Search"', ARRANGED),
  'input-required': have('shadcn.input', 'default', 'a column of a row (shadcn.field-text look title "Required Field", a destructive "*" as page text), shadcn.input (placeholder="This field is required"; required=true) and shadcn.field-text look description', ARRANGED),
  'input-badge': have('shadcn.input', 'default', 'a column of a row (shadcn.field-text look title "Webhook URL" growing, shadcn.badge variant=secondary label="Beta" at the end) and shadcn.input (placeholder="https://api.example.com/webhook")', ARRANGED),
  'field-input': have('shadcn.input', 'default', 'a column (320 px at most) of two Fields in a FieldGroup (28 px): shadcn.input (label="Username"; placeholder="Max Leiter") under a description; shadcn.field-text title "Password", description-above-control, shadcn.input (type=password; placeholder="••••••••")', ARRANGED),
  'field-fieldset': have('shadcn.input', 'default', 'a FieldSet column (384 px at most, 24 px): shadcn.field-text legend, description-after-legend, then a FieldGroup of shadcn.input "Street Address" and a row (16 px) of two shadcn.input, "City" and "Postal Code"', ARRANGED),
  'input-grid': have('shadcn.input', 'default', 'a row (28 px, 384 px at most) of two shadcn.input that share the width: labels "First Name" and "Last Name"', ARRANGED),


  // input-group: the kit looks hold one addon each (start, end, icon, block-start, block-end)
  'input-group-inline-start': have('shadcn.input-group', 'icon', 'a column of shadcn.field-text title "Input", shadcn.input-group look icon (placeholder="Search...") and a description', ARRANGED),
  'input-group-demo': partial('shadcn.input-group', 'a search icon at the start and "12 results" text at the end of one group: the kit looks hold one addon each'),
  'input-group-icon': partial('shadcn.input-group', 'four groups with icon addons at both ends; look icon draws one, and lucide credit-card is not in core\'s icon table'),
  'input-group-text': partial('shadcn.input-group', 'four groups with text addons at the start, the end and below a textarea: the kit looks hold one addon each'),
  'input-group-textarea': partial('shadcn.input-group', 'a textarea with a header (file name, tabler icon, buttons) and a footer (Line 1, Column 1, Run button) at once: the kit looks hold one block addon'),
  'input-group-custom': partial('shadcn.input-group', 'an auto-growing TextareaAutosize with a block-end Submit button: look textarea has fixed rows (gap textarea-rows)'),

  // item
  'item-variant': partial('shadcn.item', 'three items (variant default, outline, muted) with lucide inbox as media (look icon): inbox is not in core\'s icon table'),
  'item-size': partial('shadcn.item', 'three sizes default, sm and xs: the kit item has default and sm only; inbox is not in the icon table'),
  'item-image': partial('shadcn.item', 'an ItemGroup of items with image media: the kit item-group draws three icon items; look image draws one item'),
  'item-header': partial('shadcn.item', 'an image in ItemHeader above the content: the kit header slots (showHeader, headerStart, headerEnd) hold text, not an image'),
  'item-link': partial('shadcn.item', 'two linked items (linked=link) whose action is a bare icon (chevron-right, external); the kit action is a button with a label'),

  // kbd
  'kbd-demo': have('shadcn.kbd', 'key', 'a column (16 px, centred) of two rows (4 px): four shadcn.kbd look key (label="⌘", "⇧", "⌥", "⌃"); then look key "Ctrl", page text "+", look key "B"', ARRANGED),
  'kbd-group': have('shadcn.kbd', 'key', 'a centred column holding a row (4 px) of page text "Use", two shadcn.kbd look key (label="Ctrl + B", "Ctrl + K") and page text "to open the command palette"', 'the sentence is laid out as a row, so it does not wrap inside a narrow frame as a paragraph does'),

  // label
  'label-demo': have('shadcn.checkbox', 'default', 'label="Accept terms and conditions"', `the Label page's preview is a checkbox with its label; ${FORM}; ${TICK}`),

  // marker
  'marker-variants': have('shadcn.marker', 'default', 'three blocks: look default label="A default marker for inline notes."; look separator label="A separator marker"; look border label="A border marker for row boundaries."'),
  'marker-separator': have('shadcn.marker', 'separator', 'three blocks: label="Today", "Worked for 42s", "Conversation compacted"'),
  'marker-demo': partial('shadcn.marker', 'a Spinner marker and a shimmering "Thinking..." marker: the kit has no spinner or shimmer in a marker; lucide git-branch is not in the icon table'),
  'marker-status': partial('shadcn.marker', 'a Spinner as the marker icon and shimmering text: not settings'),
  'marker-shimmer': partial('shadcn.marker', 'a shimmering label (a moving gradient): the kit marker has no shimmer'),
  'marker-border': partial('shadcn.marker', 'look border exists, but lucide git-branch and file-text are not in the icon table'),
  'marker-icon': partial('shadcn.marker', 'look with-icon exists, but lucide git-branch and book-open-check are not in the icon table'),
  'marker-link-button': partial('shadcn.marker', 'look link exists for the first marker; the second is a button with lucide rotate-ccw (not in the icon table)'),

  // message
  'message-header-footer': partial('shadcn.message', 'two messages (look header-footer: muted with header "Olivia"; align=end with footer "Read Yesterday") match, except that the start message\'s bubble sits centred in its column on a centreMaxWidth site, where shadcn puts it at the left: bubble align=start writes nothing (bubble.ts:142)'),

  // native-select
  'native-select-demo': have('shadcn.native-select', 'default', 'placeholder="Select status"; options on props.options: todo "Todo", in-progress "In Progress", done "Done", cancelled "Cancelled"', `${FORM}; the kit draws the browser arrow, not shadcn's chevron (gap select-chevron)`),
  'native-select-disabled': have('shadcn.native-select', 'default', 'disabled=true; placeholder="Disabled"; options apple, banana, blueberry', FORM),
  'native-select-invalid': have('shadcn.native-select', 'default', 'invalid=true; placeholder="Error state"; options apple, banana, blueberry', FORM),
  'native-select-groups': partial('shadcn.native-select', 'three optgroups: the kit options are one flat list (gap select-optgroup)'),

  // pagination
  'pagination-demo': have('shadcn.pagination', 'default', 'label1="1"; label2="2"; label3="3"; active=2; link1..3, previousLink, nextLink = "#"'),
  'pagination-simple': partial('shadcn.pagination', 'five numbered links: the kit numbers look has three (1, 2, 3)'),

  // progress
  'progress-demo': have('shadcn.progress', 'default', 'value=66 (the look grows from 13 on load as the docs demo does); the 60% width is the page container\'s'),
  'progress-label': have('shadcn.progress', 'static', 'label="Upload progress", valueText="66%", value=66', `the Nova and Rhea static look is Base's ProgressLabel and ProgressValue, measured in exact-progress.<style> (gap progress-tabular-nums: the value's digits are not tabular)`),

  // radio-group
  'radio-group-demo': have('shadcn.radio-group', 'default', 'label=""; value=two; the options are Default, Comfortable and Compact', `${FORM}; ${TICK}`),
  'radio-group-disabled': have('shadcn.radio-group', 'default', 'label=""; value=two; disabled=true; the options are Default, Comfortable and Compact', `${FORM}; ${TICK}`),

  // separator: text and rows around the block are page-level core kinds
  'separator-demo': have('shadcn.separator', 'default', 'orientation=horizontal between two page text blocks (a title with a muted line, and a paragraph)', 'the text around the separator is core text, not a kit block'),
  'separator-vertical': have('shadcn.separator', 'default', 'orientation=vertical twice, in a row 20 px tall with three page text blocks "Blog", "Docs", "Source"', 'the parent row needs its own height (the guide says so)'),
  'separator-list': have('shadcn.separator', 'default', 'orientation=horizontal twice, between three rows of page text (item and value)', 'the rows are core text'),
  'separator-menu': partial('shadcn.separator', 'vertical separators between three two-line text groups, the third hidden below md: the responsive hiding is not verified against core\'s breakpoints'),

  // skeleton: the kit's sizes are px numbers; w-full, flex-1 and fractions are not
  'skeleton-demo': have('shadcn.skeleton', 'circle', 'three blocks: look circle (48 x 48); look line width=250 height=16; look line width=200 height=16', 'the pulsing looks are site only (motion); look still is the surface-safe form'),
  'skeleton-avatar': have('shadcn.skeleton', 'circle', 'three blocks: look circle width=40 height=40; look line width=150 height=16; look line width=100 height=16', 'the pulsing looks are site only (motion)'),
  'skeleton-text': have('shadcn.skeleton', 'line', 'a column (8 px, 320 px at most) of three look line, height=16: two at the full width of the column and one at 75%', 'the widths w-full and w-3/4 are the arrangement\'s (the block\'s own width setting is a px number)'),
  'skeleton-form': have('shadcn.skeleton', 'line', 'a column (28 px, 320 px at most): two columns (12 px) of a look line 80 or 96 px wide, height=16, over a bar of height=32 at the full width; then a bar 96 x 32', 'the width w-full is the arrangement\'s (the block\'s own width setting is a px number)'),
  'skeleton-table': have('shadcn.skeleton', 'line', 'a column (8 px, 384 px at most) of five rows (16 px): a look line height=16 that grows, then widths 96 and 80', 'flex-1 is the arrangement\'s (the block\'s own width setting is a px number)'),
  'skeleton-card': partial('shadcn.skeleton', 'skeletons inside a Card header and content: no nesting of shadcn.skeleton in shadcn.card'),

  // slider: core 1.7 draws a range input as a track and one thumb; shadcn's has a filled range, one or more thumbs and a vertical form
  'slider-demo': have('shadcn.slider', 'default', 'value=50; min=0; max=100; step=1; the track draws no filled range (gap range-input) and the label is the block\'s own'),
  'slider-range': partial('shadcn.slider', 'two thumbs, 25 and 50, with the range between them filled: a range input has one thumb and draws no filled range (gap range-input)'),
  'slider-multiple': partial('shadcn.slider', 'three thumbs at 10, 20 and 70: a range input has one thumb (gap range-input)'),
  'slider-vertical': partial('shadcn.slider', 'two vertical sliders, 40 high: core draws a range input horizontally only (gap range-input)'),
  'slider-controlled': partial('shadcn.slider', 'two thumbs from 0.3 to 0.7 in steps of 0.1 and the value read out beside the label: one thumb, and the readout is page script (gap range-input)'),
  'slider-disabled': have('shadcn.slider', 'default', 'value=50; max=100; step=1; disabled=true; the track draws no filled range (gap range-input)'),

  // spinner: one size (16 px) only
  'spinner-basic': have('shadcn.spinner', 'default', 'the default look, centred', 'the preview is on the changelog page only'),
  'spinner-size': partial('shadcn.spinner', 'four sizes (size-3, 4, 6, 8): the kit spinner is 16 px only'),
  'spinner-custom': partial('shadcn.spinner', 'a custom icon (lucide loader) in place of the ring: the kit draws loader-circle only'),
  'spinner-demo': partial('shadcn.spinner', 'a spinner as an Item\'s media: no nesting of shadcn.spinner in shadcn.item'),

  // switch: core's tick box takes a switch input (core 1.5): a track and a sliding thumb
  'switch-demo': have('shadcn.switch', 'default', 'label="Airplane Mode"', `${FORM}; ${TICK}`),
  'switch-disabled': have('shadcn.switch', 'default', 'label="Airplane Mode"; disabled=true', `${FORM}; ${TICK}`),
  'switch-sizes': have('shadcn.switch', 'default', 'two switches side by side: size=default and size=sm', `${FORM}; ${TICK}`),

  // table
  'table-demo': partial('shadcn.table', 'look full draws header, three rows, a total row and a caption; this preview has seven invoice rows: four rows must be added on <id>.tbl and every cell set'),
  'table-footer': partial('shadcn.table', 'look full draws header, three rows, a total row and a caption; this preview has seven invoice rows: four rows must be added on <id>.tbl and every cell set'),

  // AI Elements (the pilot): each preview is a thread or a script of states around the element; the element is one block with looks for its states
  'checkpoint-demo': partial('shadcn.ai.checkpoint', `${THREAD} (look checkpoint; label="Button renamed"); the Restore button does nothing as inserted`),
  'confirmation-demo': partial('shadcn.ai.confirmation', `${LIVE}: the asking state is look confirmation (title="Run rm -rf dist?"; description="The command runs in this project."); answering swaps it for a shadcn.ai.tool line by hand`),
  'suggestion-demo': partial('shadcn.ai.suggestion', 'the row is look row (suggestion to suggestion6); the preview also holds a prompt input (shadcn.input-group in a form: not composed here)'),
  'reasoning-demo': partial('shadcn.ai.reasoning', `${LIVE}: thought (open it with a click; text = the demo's two paragraphs) and thinking (open, the title shimmers)`),
  'reasoning-duration': have('shadcn.ai.reasoning', 'duration', 'title="Thought"; duration="12s"', 'the check icon is a filled outline of lucide\'s circle-check (core has no such icon)'),
  'tool-demo': partial('shadcn.ai.tool', `${THREAD}: three rows (ran, ran, failed), each one shadcn.ai.tool block; shadcn gives them one Trace with a gap of 8`),
  'tool-states': partial('shadcn.ai.tool', 'four rows of one Trace: ran, failed, denied and running are four blocks (looks ran, failed, denied, running); shadcn gives them one Trace with a gap of 8'),
  'tool-sheet': partial('shadcn.ai.tool', 'a trace line opens a Sheet: the kit has no sheet'),
  'tool-approval': partial('shadcn.ai.tool', `${LIVE}: the question is shadcn.ai.confirmation, the answered row is shadcn.ai.tool`),
  'sources-demo': partial('shadcn.ai.sources', `${THREAD} (look sources; open it with a click; the arrow is a filled outline of lucide's arrow-up-right)`),

  // AI Elements after the pilot (plan, task, queue, chain of thought, terminal, stack trace): a preview that is the element alone is have, a thread around it is partial
  'plan-demo': partial('shadcn.ai.plan', `${THREAD} (look done)`),
  'plan-description': have('shadcn.ai.plan', 'in-progress', 'title="Plan: add dark mode"; description="1 of 4 done"; text = the note; title2 to title5 = the steps', 'the steps\' icons are filled outlines of lucide\'s circle-check and circle (core has neither)'),
  'task-demo': partial('shadcn.ai.task', `${THREAD} (look task; open it with a click, or look open)`),
  'queue-demo': partial('shadcn.ai.queue', `${THREAD} (look completed)`),
  'queue-descriptions': have('shadcn.ai.queue', 'backlog', 'title="3 to do"; title2 to title4 = the items; text, text2 = the notes; title5 = "2 completed"'),
  'chain-of-thought-demo': partial('shadcn.ai.chain-of-thought', `${THREAD} (look collapsed; look open shows every step)`),
  'terminal-demo': partial('shadcn.ai.terminal', `${THREAD} (look runs; the output streams in shadcn)`),
  'terminal-error': have('shadcn.ai.terminal', 'failed', 'title="Ran pnpm install"; title2="pnpm lint exited with code 1"; code = the output', 'the output is not wrapped (gap code-block-wrap)'),
  'message-pattern': have('shadcn.message', 'default', 'two messages: align=end, avatar hidden, variant=muted, text="How do I add a settings dialog?"; then look actions, avatar hidden, text="Install Dialog, then open it from the gear button."', 'a frame of shadcn.message; the copy button swaps to a check and the tooltips are script and layers (the footer draws copy, thumbs-up and thumbs-down, shadcn.ai.message draws copy)'),
  'inline-citation-demo': partial('shadcn.ai.inline-citation', 'the preview is running text with chips inside it; the kit draws the chip and its card (look citation: label, title, description, source, sourceLink), not the flow (gap ai-inline-flow: core has no button inside a line of text)'),
  'context-demo': have('shadcn.ai.context', 'context', 'label="8% context"; title; usage; value=8', 'the card opens on hover (an anchored popover)'),
  'test-results-demo': partial('shadcn.ai.test-results', `${THREAD} (look run)`),
  'test-results-suites': have('shadcn.ai.test-results', 'suites', 'title to title9 = the words in order; code, code2 = the messages', 'every row is a button that opens on click or Enter; the run arrives as the tests finish in shadcn (looks)'),
  'subagent-demo': partial('shadcn.ai.subagent', `${THREAD} (look run)`),
  'subagent-running': have('shadcn.ai.subagent', 'running', 'title, title2, title3 = the words', 'a spinner and a shimmering title (css loops); the calls arrive as the agent works in shadcn (looks)'),
  'subagent-details': have('shadcn.ai.subagent', 'details', 'title, description, badge, badge2, text, text2, title2, title3', 'the badges are the model and the tool'),
  'file-tree-demo': have('shadcn.ai.file-tree', 'open', 'name to name7 = the words; selected = the file in view', 'a tree of three levels (a deeper one is more rows of the same shape)'),
  'stack-trace-demo': partial('shadcn.ai.stack-trace', `${THREAD} (look reset)`),
  'stack-trace-frames': have('shadcn.ai.stack-trace', 'invoice', 'text = the message; link and link2 = the frames\' addresses', 'the frames are links to the home page as inserted'),

  // trace: the kit's trace has the five looks of the docs' first examples (line, with-description, collapsible, group, link) and a `status` setting; the other examples compose other AI Elements the kit does not have
  'trace-static': have('shadcn.trace', 'line', 'title="Searched for minimumReleaseAge"; icon=search'),
  'trace-status': have('shadcn.trace', 'line', 'four lines in a column (gap 8): status=none (title="Searched for minimumReleaseAge"), status=running (title="Running pnpm build", icon=terminal), status=error (title="Failed to run pnpm lint", icon=terminal), status=pending (title="Run pnpm test", icon=terminal)', ARRANGED),
  'trace-description': have('shadcn.trace', 'with-description', 'title="Edited trace.tsx"; description="+12 -3"; icon=file'),
  'trace-collapsible': have('shadcn.trace', 'collapsible', 'summary="Ran node --version"; detail="v24.18.0"; icon=terminal'),
  'trace-open': partial('shadcn.trace', 'defaultOpen / open: the kit row starts closed (the state\'s initial is off) and has no setting that starts it open'),
  'trace-link': have('shadcn.trace', 'link', 'summary="Install Astro"; link=https://docs.astro.build', 'the arrow is an icon after the title; the "(opens in a new tab)" sr-only text and target=_blank are not written (a button link opens in the same tab)'),
  'trace-group': have('shadcn.trace', 'group', 'title="Searched for minimumReleaseAge"; title2="Read package.json"; title3="Ran pnpm install"'),
  'trace-demo': partial('shadcn.trace', 'the docs demo composes a whole turn (lines, a collapsible and other AI Elements); the kit has trace lines and the collapsible row, not the other parts'),
  'trace-dialog': partial('shadcn.trace', 'a trace line opens a Dialog: no nesting of shadcn.trace in shadcn.dialog'),
  'trace-sheet': partial('shadcn.trace', 'a trace line opens a Sheet: the kit has no sheet'),
  'trace-sources': partial('shadcn.trace', 'a trace of sources composed with other AI Elements the kit does not have'),
  'trace-steps': partial('shadcn.trace', 'a chain of thought composed with a component the kit does not have'),
  'trace-commit': partial('shadcn.trace', 'a commit trace composed with a component the kit does not have'),
  'trace-turn': partial('shadcn.trace', 'a whole agent turn composed with chat components the kit does not have'),
  'trace-thinking': partial('shadcn.trace', 'a reasoning trace that streams: the kit has no streaming text'),
  'trace-tool-calls': partial('shadcn.trace', 'a tool call composed with a component the kit does not have'),

  // code-block: the kit draws the examples with plain text in one colour (shadcn highlights with shiki, the app's), and its copy button puts the code on the clipboard without the check icon
  'code-block-basic': have('shadcn.code-block', 'default', 'code = the build output of the example'),
  'code-block-header': have('shadcn.code-block', 'header', 'title="Terminal"; icon=terminal; code = the install output of the example'),
  'code-block-floating-actions': have('shadcn.code-block', 'actions', 'code = the build output of the example', 'the actions are always shown: shadcn reveals them on hover and focus-within'),
  'code-block-line-numbers': have('shadcn.code-block', 'line-numbers', 'line1..line3 = the first lines of the source of the example'),
  'code-block-highlighted-lines': have('shadcn.code-block', 'highlighted', 'line1..line3 = the first lines of the source of the example'),
  'code-block-diff': have('shadcn.code-block', 'diff', 'title="components/greeting.tsx"'),
  'code-block-size': have('shadcn.code-block', 'small', 'title="Terminal"; icon=terminal; code = the install output of the example'),
  'code-block-destructive': have('shadcn.code-block', 'destructive', 'title="Error"; code = the error output of the example'),
  'code-block-demo': partial('shadcn.code-block', 'the docs demo is syntax-highlighted code with actions: the kit draws the same box with plain text (no highlighter)'),
  'code-block-actions': partial('shadcn.code-block', 'several actions in the header (copy and others): the kit header holds one copy button'),
  'code-block-start-line': partial('shadcn.code-block', 'startLine: the kit numbers from 1'),
  'code-block-wrap': partial('shadcn.code-block', 'wrap: a core code text is a pre and never wraps'),
  'code-block-height': partial('shadcn.code-block', 'max-h with scroll-fade-y: the kit content grows with its lines'),
  'code-block-show-more': partial('shadcn.code-block', 'a show-more control around the block: the kit has none'),
  'code-block-show-more-scroll': partial('shadcn.code-block', 'a show-more control around the block: the kit has none'),
  'code-block-trace': partial('shadcn.code-block', 'a code block inside a trace row: no nesting of shadcn.code-block in shadcn.trace'),
  'code-block-tabs': partial('shadcn.code-block', 'code blocks in tabs: no nesting of shadcn.code-block in tabs'),
  'code-block-chat': partial('shadcn.code-block', 'a code block inside a chat message: no nesting in shadcn.message'),
  'code-block-typeset': partial('shadcn.code-block', 'the typeset (prose) variant of a code block: the kit has none'),
  'code-block-rtl': partial('shadcn.code-block', 'RTL preview: core sets direction per site language, not per block'),
  'code-block-highlighting': partial('shadcn.code-block', 'syntax highlighting is the app\'s (shiki): the kit draws plain text'),
  'code-block-languages': partial('shadcn.code-block', 'syntax highlighting is the app\'s (shiki): the kit draws plain text'),
  'code-block-ansi': partial('shadcn.code-block', 'ANSI colours in terminal output: the kit draws plain text'),
  'code-block-streaming': partial('shadcn.code-block', 'streaming code: the kit has no streaming text'),
  'code-block-markdown': partial('shadcn.code-block', 'a code block inside rendered markdown: the kit has no markdown renderer for it'),

  // questionnaire: the kit has two looks, `steps` and `animated`, the three questions of the docs example (single, multiple, single) with Previous, Next and Submit
  'questionnaire-demo': partial('shadcn.questionnaire', 'the docs demo has a freeform input and answer shortcuts: the kit flow has choices, Previous, Next and Submit only'),
  'questionnaire-multiple': partial('shadcn.questionnaire', 'a multiple-selection question on its own: the kit holds it as the second step of its flow'),
  'questionnaire-freeform': partial('shadcn.questionnaire', 'a freeform input among the choices: the kit has none'),
  'questionnaire-skip': partial('shadcn.questionnaire', 'a Skip button for an optional question: the kit has none'),
  'questionnaire-shortcuts': partial('shadcn.questionnaire', 'answer shortcuts (letters or numbers) on the choices: the kit has none'),
  'questionnaire-validation': partial('shadcn.questionnaire', 'custom validation and the error text: the kit has none'),
  'questionnaire-controlled': partial('shadcn.questionnaire', 'controlled navigation (an outside state drives the item): the kit steps by its own state'),
  'questionnaire-resume': partial('shadcn.questionnaire', 'defaults that resume a half-answered flow: the kit starts empty'),
  'questionnaire-conditional': partial('shadcn.questionnaire', 'conditional items that appear after an answer: the kit has a fixed flow'),
  'questionnaire-navigation-state': partial('shadcn.questionnaire', 'the navigation state read out beside the questionnaire: the kit has no readout'),
  'questionnaire-progress': partial('shadcn.questionnaire', 'a custom progress text: the kit draws "Question N of 3"'),
  'questionnaire-animated': have('shadcn.questionnaire', 'animated', undefined, 'the new question fades in and rises 8 px over 300 ms, entry only (core\'s ease-out, the closest curve); the default look `steps` switches at once, as shadcn\'s default does'),
  'questionnaire-card': partial('shadcn.questionnaire', 'the questionnaire inside a Card: the kit card has no content slot for a block'),
  'questionnaire-dialog': partial('shadcn.questionnaire', 'the questionnaire inside a Dialog: no nesting of shadcn.questionnaire in shadcn.dialog'),

  // textarea
  'textarea-demo': have('shadcn.textarea', 'default', 'placeholder="Type your message here."', FORM),
  'textarea-field': have('shadcn.textarea', 'default', 'a column of shadcn.field-text looks title ("Message") and description-above-control, and shadcn.textarea (placeholder="Type your message here.")', ARRANGED),
  'textarea-invalid': partial('shadcn.textarea', 'a Field with data-invalid: the textarea draws invalid (red border), but its label stays dark where shadcn turns the FieldLabel destructive; the kit textarea\'s invalid setting does not colour its label (shadcn.field does)'),
  'textarea-button': have('shadcn.textarea', 'default', 'a column (8 px, items stretch) of shadcn.textarea and shadcn.button label="Send message" at the full width of the column', ARRANGED),
  'textarea-disabled': have('shadcn.textarea', 'default', 'label="Message"; placeholder="Type your message here."; disabled=true', FORM),

  // typography: the kit has a look per part
  'typography-h1': have('shadcn.typography', 'h1', 'text'),
  'typography-h2': have('shadcn.typography', 'h2', 'text="The People of the Kingdom"'),
  'typography-h3': have('shadcn.typography', 'h3', 'text="The Joke Tax"'),
  'typography-h4': have('shadcn.typography', 'h4', 'text="People stopped telling jokes"'),
  'typography-p': have('shadcn.typography', 'p', 'text'),
  'typography-blockquote': have('shadcn.typography', 'blockquote', 'text', 'no blockquote element in core: a paragraph stands in'),
  'typography-table': have('shadcn.typography', 'table', 'cells edited on their own text nodes'),
  'typography-list': have('shadcn.typography', 'list', 'items edited on their own text nodes'),
  'typography-inline-code': have('shadcn.typography', 'code', 'text="@radix-ui/react-alert-dialog"', 'the kit look is called `code`; shadcn\'s example is "Inline code"'),
  'typography-lead': have('shadcn.typography', 'lead', 'text'),
  'typography-large': have('shadcn.typography', 'large', 'text="Are you absolutely sure?"'),
  'typography-small': have('shadcn.typography', 'small', 'text="Email address"'),
  'typography-muted': have('shadcn.typography', 'muted', 'text="Enter your email address."'),
  'typography-demo': partial('shadcn.typography', 'a whole article of h1, p, h2, blockquote, table, list and code; the paragraph holds a link ("a brilliant plan"): the kit paragraph holds spans of code, not links'),

  // arrangements the kit cannot draw yet: each reason names the block setting or the missing block that stops it (the work list of the block lanes)
  'button-group-input': partial('shadcn.button-group', 'the group holds an Input beside an icon-only outline button (search); the kit button-group holds buttons only, so the input cannot join it'),
  'card-demo': partial('shadcn.card', 'the card holds an email field, a password field with a \'Forgot your password?\' link on the label row, and two full-width buttons: the kit card has no content slot, and no width setting on its footer buttons'),
  'checkbox-demo': partial('shadcn.checkbox', 'four rows: the second starts checked (checked=true), two have a description under the label, and the last sits in a bordered choice card'),
  'checkbox-group': partial('shadcn.checkbox', 'four checkboxes under a label legend; the first two start checked (checked=true); the kit draws each box as its own field, not under a legend'),
  'checkbox-table': partial('shadcn.checkbox', 'a checkbox in each header and row cell of a table, the first row selected and checked: the kit table cells hold text only'),
  'collapsible-basic': partial('shadcn.collapsible', 'a Collapsible inside a Card: a full-width ghost trigger with a chevron that turns, and a panel holding text and an extra-small Learn More button; the kit collapsible has one fixed trigger and list and the card has no content slot'),
  'collapsible-settings': partial('shadcn.collapsible', 'a Collapsible of Field and Input settings inside a Card: the kit card has no content slot and the collapsible holds no controls'),
  'field-textarea': partial('shadcn.field', 'the textarea has rows=4 (about 98 px tall) and the kit textarea draws 90 px: it has no rows setting (gap textarea-rows)'),
  'field-checkbox': partial('shadcn.field', 'checkboxes that start checked (checked=true), horizontal Fields with a description beside a checkbox, and a FieldSeparator between the two sets'),
  'field-radio': partial('shadcn.field', 'a radio group whose \'Monthly\' item starts checked (value=): the kit radio group draws one label, not three items'),
  'field-switch': partial('shadcn.field', 'a Switch beside its label inside a Field: the switch is shadcn.switch, the arrangement is field-layout\'s'),
  'field-choice-card': partial('shadcn.field', 'radio items inside bordered label cards, the first checked (value=): no bordered choice card'),
  'field-group': partial('shadcn.field', 'a checkbox that starts checked and disabled (checked=true, disabled=true), a description holding a link, and a FieldSeparator: the kit description holds text only'),
  'field-responsive': partial('shadcn.field', 'a responsive Field: its row (label and description, then an input at its natural width) turns to a column below a container width of 448 px, and the buttons row does the same: the kit input has no width setting and core has no container query (gap container-query)'),
  'input-file': partial('shadcn.input', 'type=file: the kit input type is text, email, password, search, number or date'),
  'input-input-group': partial('shadcn.input', 'an input group with \'https://\' at the start and an info icon at the end: the kit input-group looks hold one addon each'),
  'input-button-group': partial('shadcn.input', 'a button group holding an input and a button: the kit button-group holds buttons only'),
  'input-form': partial('shadcn.input', 'needs select (no kit block) beside shadcn.input; the form is a Card with fields and buttons'),
  'input-group-inline-end': partial('shadcn.input-group', 'the eye-off icon is not in core\'s icon table (eye is); the arrangement is a title, a password group with an end icon, and a description'),
  'input-group-block-start': partial('shadcn.input-group', 'two groups: the first (look block-start, addon \'Full Name\') exists, the second has a header of a file icon, \'script.js\' and a copy icon button, on a monospace textarea: the kit looks hold one block addon of text, and file-code and copy-in-button are not set by any setting'),
  'input-group-block-end': partial('shadcn.input-group', 'two groups: the first (look block-end, addon \'USD\') exists, the second has a footer of \'0/280\' and a Post button under a textarea: the kit looks hold one addon each'),
  'input-group-kbd': partial('shadcn.input-group', 'a search icon at the start and a Kbd at the end of one group: the kit input-group looks hold one addon each, and a kbd is not one'),
  'input-group-spinner': partial('shadcn.input-group', 'a spinner as the end addon of a disabled input and as the footer addon of a disabled textarea: no nesting of shadcn.spinner in shadcn.input-group'),
  'item-demo': partial('shadcn.item', 'an outline item with an action button, and a linked small item with badge-check (not in core\'s icon table) as media and a chevron as its action; the kit action is a labelled button'),
  'item-icon': partial('shadcn.item', 'an outline item with the shield-alert icon as media, which core\'s icon table does not hold'),
  'item-avatar': partial('shadcn.item', 'an avatar (a picture, and a group of three) as the media of an item with a rounded plus icon button: the kit item media is an icon or one picture, not an avatar or a group'),
  'item-group': partial('shadcn.item', 'three outline items in a group, each with a grayscale picture avatar as media and a round ghost plus button: the kit item-group draws three icon items and no avatar media'),
  'kbd-button': partial('shadcn.kbd', 'a Kbd inside an outline button\'s label: no nesting of shadcn.kbd in shadcn.button'),
  'kbd-input-group': partial('shadcn.kbd', 'a search icon at the start and two Kbd at the end of one input group: the kit input-group looks hold one addon each'),
  'message-demo': partial('shadcn.message', 'a thread of messages with avatars, a picture avatar group, bubbles in groups and a marker between: the kit message has no picture avatar or avatar group, and a marker is another block inside the thread'),
  'message-avatar': partial('shadcn.message', 'three messages whose avatars are pictures (/avatars/03.png): the kit message avatar is initials only (setting initials); the third message holds a two-bubble group (look bubbles exists)'),
  'message-group': partial('shadcn.message', 'a MessageGroup of two messages whose first avatar is empty and second is a picture: the kit group look draws two initials avatars and sets text for the first message only'),
  'message-attachment': partial('shadcn.message', 'an image attachment and a PDF attachment inside messages: no nesting of shadcn.attachment in shadcn.message'),
  'message-actions': partial('shadcn.message', 'the first message draws with look actions (copy, thumbs-up, thumbs-down); the second has a destructive \'Failed to send\' text and a retry icon button (refresh-cw, not in core\'s icon table) in its footer, which no setting draws'),
  'radio-group-description': partial('shadcn.radio-group', 'three items each with a description, the second checked (value=): the kit radio group draws one label, not an item each with a description'),
  'radio-group-choice-card': partial('shadcn.radio-group', 'three radio items inside bordered cards with a title and a description, the first checked (value=): no bordered choice card'),
  'radio-group-fieldset': partial('shadcn.radio-group', 'a legend, a description and three items, the first checked (value=): the kit radio group draws one label, not a legend and a description'),
  'radio-group-invalid': partial('shadcn.radio-group', 'three invalid items, the first checked (value=; invalid=true): the kit radio group draws one label, not a legend'),
  'spinner-button': partial('shadcn.spinner', 'a spinner inside each of three disabled buttons: the kit button holds one named icon, not a spinner block'),
  'spinner-badge': partial('shadcn.spinner', 'a spinner inside each of three badges: the kit badge holds one named icon, not a spinner block'),
  'spinner-input-group': partial('shadcn.spinner', 'a spinner as an addon of two disabled input groups, one with a footer and a send button: no nesting of shadcn.spinner in shadcn.input-group'),
  'spinner-empty': partial('shadcn.spinner', 'a spinner as the media of an Empty: the kit empty media is an icon, and no nesting of shadcn.spinner in shadcn.empty'),
  'switch-description': partial('shadcn.switch', 'a Switch beside a title and a description: the kit switch has one label, not a title and a description'),
  'switch-choice-card': partial('shadcn.switch', 'two Switch rows in bordered cards, the second on (checked=true): no bordered choice card'),
  'switch-invalid': partial('shadcn.switch', 'an invalid Switch beside a title and description (invalid=true): the kit switch has one label, not a title and a description'),
  'shimmer-marker': partial('shadcn.shimmer', 'a Marker whose icon is a Spinner and whose label shimmers (a moving gradient), and a separator Marker that shimmers: the kit marker has neither'),
  'shimmer-once': partial('shadcn.shimmer', 'a line of text that shimmers once, and a Replay button that restarts it: a one-shot shimmer is core\'s motion, not a block, and the replay needs script'),
  'form-formisch-demo': partial(null, 'a Card of fields and buttons, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-formisch-input': partial(null, 'a Card with one text field, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-formisch-textarea': partial(null, 'a Card with one textarea, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-formisch-checkbox': partial(null, 'a Card with a group of checkboxes, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the first boxes start checked (checked=true); the page also shows the submitted values in a toast (no toast block)'),
  'form-formisch-radiogroup': partial(null, 'a Card with a radio group, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the first boxes start checked (checked=true); the page also shows the submitted values in a toast (no toast block)'),
  'form-formisch-switch': partial(null, 'a Card with a switch, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the kit switch is the drawn one (shadcn.switch); the page also shows the submitted values in a toast (no toast block)'),
  'form-formisch-array': partial(null, 'a Card with an array of input groups the page adds and removes, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; adding and removing rows needs script; the page also shows the submitted values in a toast (no toast block)'),
  'form-next-demo': partial(null, 'a Card of fields and buttons, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-demo': partial(null, 'a Card of fields and buttons, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-input': partial(null, 'a Card with one text field, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-textarea': partial(null, 'a Card with one textarea, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-checkbox': partial(null, 'a Card with a group of checkboxes, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the first boxes start checked (checked=true); the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-radiogroup': partial(null, 'a Card with a radio group, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the first boxes start checked (checked=true); the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-switch': partial(null, 'a Card with a switch, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the kit switch is the drawn one (shadcn.switch); the page also shows the submitted values in a toast (no toast block)'),
  'form-rhf-array': partial(null, 'a Card with an array of input groups the page adds and removes, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; adding and removing rows needs script; the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-demo': partial(null, 'a Card of fields and buttons, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-input': partial(null, 'a Card with one text field, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-textarea': partial(null, 'a Card with one textarea, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-checkbox': partial(null, 'a Card with a group of checkboxes, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the first boxes start checked (checked=true); the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-radiogroup': partial(null, 'a Card with a radio group, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the first boxes start checked (checked=true); the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-switch': partial(null, 'a Card with a switch, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; the kit switch is the drawn one (shadcn.switch); the page also shows the submitted values in a toast (no toast block)'),
  'form-tanstack-array': partial(null, 'a Card with an array of input groups the page adds and removes, a header, and Reset and Submit buttons in its footer: the kit card has no content slot, so the fields cannot sit inside it; adding and removing rows needs script; the page also shows the submitted values in a toast (no toast block)'),
}

// Kit-only blocks and looks: no shadcn page or name of their own, with the shadcn name each should map to or be renamed to
export const KIT_ONLY = [
  { kitId: 'shadcn.questionnaire', looks: ['steps', 'animated'], why: 'the three questions of the docs example as one flow (single, multiple, single choice), and the same with the entry animation', shadcnNames: { steps: 'questionnaire-demo (without its freeform input and shortcuts)', animated: 'questionnaire-animated' }, rename: 'none' },
  { kitId: 'shadcn.field-layout', looks: ['set', 'group', 'content', 'errors', 'vertical', 'horizontal', 'responsive'], why: 'the containers of shadcn\'s Field: not a page of their own', shadcnNames: { set: 'FieldSet', group: 'FieldGroup', content: 'FieldContent', errors: 'FieldError', vertical: 'Field orientation="vertical"', horizontal: 'Field orientation="horizontal"', responsive: 'Field orientation="responsive"' }, rename: 'none: the parts are on the `field` page (components/field), as exports; keep one block' },
  { kitId: 'shadcn.field-separator', looks: ['line', 'with-content'], why: 'FieldSeparator, an export of the `field` page', shadcnNames: { line: 'FieldSeparator', 'with-content': 'FieldSeparator with children' }, rename: 'none: maps to FieldSeparator on components/field' },
  { kitId: 'shadcn.field-text', looks: ['legend', 'legend-label', 'title', 'description', 'description-above-control', 'description-after-legend', 'error'], why: 'the text parts of a Field', shadcnNames: { legend: 'FieldLegend', 'legend-label': 'FieldLegend variant="label"', title: 'FieldTitle', description: 'FieldDescription', error: 'FieldError' }, rename: 'none: maps to FieldLegend, FieldTitle, FieldDescription, FieldError on components/field' },
  { kitId: 'shadcn.form', looks: ['contact', 'signup', 'with-error'], why: 'new-york-v4/ui/form.tsx (react-hook-form wrapper); the docs pages have no `form` page (meta.json lists "form" without a file) and the forms section covers it', shadcnNames: { contact: 'form (components/form: listed, no page)', signup: 'none', 'with-error': 'none' }, rename: 'name `form` is in the three components/*/meta.json; the looks are Culm\'s own' },
  { kitId: 'shadcn.avatar-group', looks: ['default'], why: 'AvatarGroup and AvatarGroupCount, exports of the `avatar` page', shadcnNames: { default: 'AvatarGroup + AvatarGroupCount (previews avatar-group, avatar-group-count)' }, rename: 'none: keep as the avatar page\'s group' },
  { kitId: 'shadcn.attachment-group', looks: ['group', 'gallery'], why: 'AttachmentGroup, an export of the `attachment` page', shadcnNames: { group: 'AttachmentGroup (preview attachment-group)', gallery: 'AttachmentGroup with image cards (preview attachment-image)' }, rename: 'none: keep as the attachment page\'s group' },
  { kitId: 'shadcn.item-group', looks: ['default', 'separated'], why: 'ItemGroup and ItemSeparator, exports of the `item` page', shadcnNames: { default: 'ItemGroup (preview item-group)', separated: 'ItemGroup + ItemSeparator' }, rename: 'none: keep as the item page\'s group' },
  { kitId: 'shadcn.progress', looks: ['static', 'reading'], why: 'Culm\'s own looks: static is a label and N% over the bar, reading is a sticky scroll-follow bar', shadcnNames: { static: 'nearest: preview progress-label (Field label + 66%)', reading: 'none' }, rename: 'static could be offered as progress-label\'s recipe; reading has no shadcn name and should move to a Culm-named block (for example `culm.reading-progress`)' },
  { kitId: 'shadcn.progress', looks: ['default', 'still'], why: 'default grows on load (the docs demo, preview progress-demo); still has no motion', shadcnNames: { default: 'progress-demo', still: 'Progress at rest' }, rename: 'none' },
  { kitId: 'shadcn.collapsible', looks: ['still'], why: 'the same collapsible without the 150 ms fade (surface-safe)', shadcnNames: { still: 'none: a Culm form of Collapsible' }, rename: 'none: a look, not a name' },
  { kitId: 'shadcn.skeleton', looks: ['still'], why: 'a skeleton line that does not pulse (surface-safe)', shadcnNames: { still: 'none: a Culm form of Skeleton' }, rename: 'none: a look, not a name' },
  { kitId: 'shadcn.spinner', looks: ['still', 'still-muted', 'muted'], why: 'still and still-muted do not spin (surface-safe); muted is the text-muted-foreground colour', shadcnNames: { still: 'none: a Culm form of Spinner', 'still-muted': 'none', muted: 'Spinner with text-muted-foreground (preview spinner-demo)' }, rename: 'none: looks, not names' },
  { kitId: 'shadcn.typography', looks: ['code', 'p-with-code'], why: 'the look `code` is shadcn\'s "Inline code" (preview typography-inline-code)', shadcnNames: { code: 'typography-inline-code', 'p-with-code': 'a paragraph with inline code (part of typography-demo)' }, rename: 'rename look `code` to `inline-code` to match the preview name' },
  { kitId: 'shadcn.avatar', looks: ['image', 'fallback'], why: 'shadcn has one Avatar with AvatarImage and AvatarFallback; the kit splits them in two looks (no load detection)', shadcnNames: { image: 'Avatar with AvatarImage', fallback: 'Avatar with AvatarFallback' }, rename: 'none' },
  { kitId: 'shadcn.alert', looks: ['default', 'with-icon'], why: 'shadcn has one Alert with or without an icon', shadcnNames: { default: 'Alert', 'with-icon': 'Alert with an svg child' }, rename: 'none' },
  { kitId: 'shadcn.card', looks: ['plain', 'with-footer', 'with-action', 'with-card-action'], why: 'compositions of Card, CardFooter and CardAction', shadcnNames: { plain: 'Card', 'with-footer': 'CardFooter', 'with-action': 'CardFooter with a button', 'with-card-action': 'CardAction' }, rename: 'none' },
  { kitId: 'shadcn.button-group', looks: ['default', 'vertical', 'separated', 'vertical-separated', 'text', 'vertical-text'], why: 'ButtonGroup orientations, ButtonGroupSeparator and ButtonGroupText', shadcnNames: { vertical: 'ButtonGroup orientation="vertical" (preview button-group-orientation)', separated: 'ButtonGroupSeparator (preview button-group-separator)', text: 'ButtonGroupText' }, rename: 'none' },
  { kitId: 'shadcn.bubble', looks: ['link', 'group', 'confirm'], why: 'a bubble as a link or button, BubbleGroup, and a reaction button', shadcnNames: { link: 'bubble-link-button', group: 'bubble-group-demo (BubbleGroup)', confirm: 'bubble-reactions (BubbleReactions with a button)' }, rename: 'none' },
  { kitId: 'shadcn.message', looks: ['bubbles', 'header-footer', 'actions', 'group'], why: 'Message compositions', shadcnNames: { bubbles: 'message-avatar', 'header-footer': 'message-header-footer', actions: 'message-actions', group: 'message-group (MessageGroup)' }, rename: 'none' },
  { kitId: 'shadcn.table', looks: ['simple', 'full'], why: 'Table with and without TableFooter and TableCaption', shadcnNames: { simple: 'Table', full: 'table-demo / table-footer' }, rename: 'none' },
  { kitId: 'shadcn.pagination', looks: ['default', 'numbers'], why: 'numbers is the pagination without Previous, Next and ellipsis', shadcnNames: { default: 'pagination-demo', numbers: 'pagination-simple (five links in shadcn, three in the kit)' }, rename: 'none' },
  { kitId: 'shadcn.item', looks: ['default', 'icon', 'image'], why: 'the three ItemMedia variants (default, icon, image)', shadcnNames: { default: 'ItemMedia variant="default"', icon: 'ItemMedia variant="icon"', image: 'ItemMedia variant="image"' }, rename: 'none' },
  { kitId: 'shadcn.empty', looks: ['default', 'icon'], why: 'the two EmptyMedia variants (default, icon)', shadcnNames: { default: 'EmptyMedia variant="default"', icon: 'EmptyMedia variant="icon"' }, rename: 'none' },
  { kitId: '(looks)', looks: ['shadcn-gray', 'shadcn-slate'], why: 'the plug-in ships five Looks; `gray` and `slate` are not base colours of the pinned themes.ts (neutral, stone, zinc, mauve, olive, mist, taupe); they come from the older registry/_legacy-base-colors.ts', shadcnNames: { 'shadcn-gray': 'legacy base colour gray', 'shadcn-slate': 'legacy base colour slate' }, rename: 'keep as legacy colours; the new base colours mauve, olive, mist and taupe are missing' },
]
