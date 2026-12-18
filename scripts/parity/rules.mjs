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
  'button-group': ['shadcn.button-group'],
  card: ['shadcn.card'],
  checkbox: ['shadcn.checkbox'],
  collapsible: ['shadcn.collapsible'],
  dialog: ['shadcn.dialog'],
  empty: ['shadcn.empty'],
  field: ['shadcn.field', 'shadcn.field-layout', 'shadcn.field-text', 'shadcn.field-separator'],
  form: ['shadcn.form'],
  input: ['shadcn.input'],
  'input-group': ['shadcn.input-group'],
  item: ['shadcn.item', 'shadcn.item-group'],
  kbd: ['shadcn.kbd'],
  label: ['shadcn.label'],
  marker: ['shadcn.marker'],
  message: ['shadcn.message'],
  'native-select': ['shadcn.native-select'],
  pagination: ['shadcn.pagination'],
  progress: ['shadcn.progress'],
  'radio-group': ['shadcn.radio-group'],
  separator: ['shadcn.separator'],
  skeleton: ['shadcn.skeleton'],
  spinner: ['shadcn.spinner'],
  switch: ['shadcn.switch'],
  table: ['shadcn.table'],
  textarea: ['shadcn.textarea'],
  typography: ['shadcn.typography'],
}

// One line per judgement. have(kitId, look, settings, note?) / partial(kitId, why).
const have = (kitId, look, settings, note) => ({ status: 'have', kitId, look, settings, note: note ?? null })
const partial = (kitId, note) => ({ status: 'partial', kitId, note })

const FORM = 'a control goes inside a form (core refuses one outside it)'
const NATIVE = "the kit draws the browser's own control (gap native-appearance), not shadcn's drawn one"

export const PREVIEWS = {
  // accordion: the kit has one look, `faq`, three question/answer pairs; `open` and `group` set single or multiple
  'accordion-demo': have('shadcn.accordion', 'faq', 'question1..3 and answer1..3 = the three pairs; open=1; group=a name of its own'),
  'accordion-basic': have('shadcn.accordion', 'faq', 'question1..3 and answer1..3 = the three pairs; open=1; group=a name of its own'),
  'accordion-multiple': have('shadcn.accordion', 'faq', 'question1..3 and answer1..3 = the three pairs; open=1; group="" (an empty group lets several stay open)'),
  'accordion-disabled': partial('shadcn.accordion', 'the second item is disabled: the kit has no per-item disabled setting (native details)'),
  'accordion-borders': partial('shadcn.accordion', 'the items sit in a rounded border with px-4: the kit has no bordered form'),
  'accordion-card': partial('shadcn.accordion', 'the accordion is inside a Card: the kit card has no content slot for a block'),

  // alert
  'alert-destructive': have('shadcn.alert', 'with-icon', 'variant=destructive; icon=alert-circle; title; description'),
  'alert-demo': partial('shadcn.alert', 'two alerts (look with-icon, icon=info for one); the other draws lucide circle-check, which core\'s icon table does not hold (nearest: check)'),
  'alert-basic': partial('shadcn.alert', 'draws lucide circle-check (CheckCircle2Icon); core\'s icon table has check, not circle-check'),
  'alert-action': partial('shadcn.alert', 'an AlertAction button sits at the alert\'s top right: the kit alert has no action slot'),
  'alert-colors': partial('shadcn.alert', 'custom amber colours by class (border, bg, text) and lucide triangle-alert: neither is a setting'),

  // alert-dialog
  'alert-dialog-demo': have('shadcn.alert-dialog', 'default', 'label="Show Dialog"; title; description; cancelLabel="Cancel"; actionLabel="Continue"'),
  'alert-dialog-basic': have('shadcn.alert-dialog', 'default', 'label="Show Dialog"; title; description; cancelLabel="Cancel"; actionLabel="Continue"'),
  'alert-dialog-small': have('shadcn.alert-dialog', 'default', 'size=sm; label="Show Dialog"; title; description; cancelLabel="Don\'t allow"; actionLabel="Allow"'),
  'alert-dialog-media': partial('shadcn.alert-dialog', 'media=show works, but the icon is lucide circle-fading-plus, which core\'s icon table does not hold'),
  'alert-dialog-small-media': partial('shadcn.alert-dialog', 'media=show with size=sm works, but the icon is lucide bluetooth, which core\'s icon table does not hold'),
  'alert-dialog-destructive': partial('shadcn.alert-dialog', 'a destructive-tinted media square with lucide trash-2 (not in the icon table), a link inside the description, destructive trigger and action'),

  // aspect-ratio
  'aspect-ratio-demo': have('shadcn.aspect-ratio', '16-9', 'src=https://avatar.vercel.sh/shadcn1; alt=Photo'),
  'aspect-ratio-square': have('shadcn.aspect-ratio', '1-1', 'src=https://avatar.vercel.sh/shadcn1; alt=Photo', 'the 12rem width is the page container\'s'),
  'aspect-ratio-portrait': have('shadcn.aspect-ratio', '16-9', 'ratio=0.5625 (9/16, inside the 0.25 to 4 range); src=https://avatar.vercel.sh/shadcn1; alt=Photo', 'the 10rem width is the page container\'s'),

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
  'breadcrumb-dropdown': partial('shadcn.breadcrumb', 'a DropdownMenu opens from the middle crumb: no dropdown-menu block'),
  'breadcrumb-demo': partial('shadcn.breadcrumb', 'the ellipsis is a DropdownMenu trigger button: no dropdown-menu block'),

  // bubble
  'bubble-alignment': have('shadcn.bubble', 'default', 'two blocks: variant=muted align=start; variant=default align=end; text per bubble'),
  'bubble-group-demo': partial('shadcn.bubble', 'look group draws three bubbles; this preview draws five in two alignments with reactions'),
  'bubble-demo': partial('shadcn.bubble', 'five bubbles in two groups with reactions: the group look is fixed at three bubbles'),
  'bubble-variants': partial('shadcn.bubble', 'seven variants exist as the variant setting, but the preview adds reactions and a markdown bubble'),
  'bubble-link-button': partial('shadcn.bubble', 'look link makes one bubble a button; the preview mixes four bubbles with two button bubbles in one group'),
  'bubble-reactions': partial('shadcn.bubble', 'look confirm draws a reaction button; the preview has four bubbles with different reaction sets and sides'),
  'bubble-collapsible': partial('shadcn.bubble', 'a Collapsible inside a bubble: no nesting of shadcn.collapsible in shadcn.bubble'),
  'bubble-tooltip': partial('shadcn.bubble', 'a Tooltip on a reaction button: no tooltip block'),
  'bubble-popover': partial('shadcn.bubble', 'a Popover on a reaction button: no popover block'),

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
  'checkbox-basic': have('shadcn.checkbox', 'default', 'label="Accept terms and conditions"', `${FORM}; ${NATIVE}`),
  'checkbox-invalid': have('shadcn.checkbox', 'default', 'label="Accept terms and conditions"; invalid=true', `${FORM}; ${NATIVE}`),
  'checkbox-disabled': have('shadcn.checkbox', 'default', 'label="Enable notifications"; disabled=true', `${FORM}; ${NATIVE}`),
  'checkbox-description': partial('shadcn.checkbox', 'a description under the label: the kit checkbox has label only (shadcn.field-text description beside it is an unmeasured composition)'),

  // collapsible
  'collapsible-demo': partial('shadcn.collapsible', 'the kit draws the old demo (a heading, a chevrons button, an always-visible first item and two more); this preview has a heading, a bordered Status row and two bordered two-line panels'),

  // dialog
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


  // input-group: the kit looks hold one addon each (start, end, icon, block-start, block-end)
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
  'kbd-demo': partial('shadcn.kbd', 'a group of four modifier symbols and a Ctrl + B group with a "+" between: the kit group is three keys'),
  'kbd-group': partial('shadcn.kbd', 'look group draws three keys; the preview has two keys ("Ctrl + B", "Ctrl + K") inline in a sentence'),

  // label
  'label-demo': have('shadcn.checkbox', 'default', 'label="Accept terms and conditions"', `the Label page's preview is a checkbox with its label; ${FORM}; ${NATIVE}`),

  // marker
  'marker-variants': have('shadcn.marker', 'default', 'three blocks: look default label="A default marker for inline notes."; look separator label="A separator marker"; look border label="A border marker for row boundaries."'),
  'marker-separator': have('shadcn.marker', 'separator', 'three blocks: label="Today", "Worked for 42s", "Conversation compacted"'),
  'marker-demo': partial('shadcn.marker', 'a Spinner marker and a shimmering "Thinking..." marker: the kit has no spinner or shimmer in a marker; lucide git-branch is not in the icon table'),
  'marker-status': partial('shadcn.marker', 'a Spinner as the marker icon and shimmering text: not settings'),
  'marker-shimmer': partial('shadcn.marker', 'a shimmering label (a moving gradient): the kit marker has no shimmer'),
  'marker-border': partial('shadcn.marker', 'look border exists, but lucide git-branch and file-text are not in the icon table'),
  'marker-icon': partial('shadcn.marker', 'look with-icon exists, but lucide git-branch and book-open-check are not in the icon table'),
  'marker-link-button': partial('shadcn.marker', 'look link exists for the first marker; the second is a button with lucide rotate-ccw (not in the icon table)'),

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
  'progress-label': partial('shadcn.progress', 'look static draws a label and N% over the bar (label="Upload progress", valueText="66%", value=66), but static is Culm\'s own look, not measured against a Field label row'),

  // radio-group
  'radio-group-demo': partial('shadcn.radio-group', 'the "Comfortable" radio starts checked: the kit has no checked state (gap checked-attribute)'),
  'radio-group-disabled': partial('shadcn.radio-group', 'the second radio starts checked and the group is disabled by item: no checked state (gap checked-attribute)'),

  // separator: text and rows around the block are page-level core kinds
  'separator-demo': have('shadcn.separator', 'default', 'orientation=horizontal between two page text blocks (a title with a muted line, and a paragraph)', 'the text around the separator is core text, not a kit block'),
  'separator-vertical': have('shadcn.separator', 'default', 'orientation=vertical twice, in a row 20 px tall with three page text blocks "Blog", "Docs", "Source"', 'the parent row needs its own height (the guide says so)'),
  'separator-list': have('shadcn.separator', 'default', 'orientation=horizontal twice, between three rows of page text (item and value)', 'the rows are core text'),
  'separator-menu': partial('shadcn.separator', 'vertical separators between three two-line text groups, the third hidden below md: the responsive hiding is not verified against core\'s breakpoints'),

  // skeleton: the kit's sizes are px numbers; w-full, flex-1 and fractions are not
  'skeleton-demo': have('shadcn.skeleton', 'circle', 'three blocks: look circle (48 x 48); look line width=250 height=16; look line width=200 height=16', 'the pulsing looks are site only (motion); look still is the surface-safe form'),
  'skeleton-avatar': have('shadcn.skeleton', 'circle', 'three blocks: look circle width=40 height=40; look line width=150 height=16; look line width=100 height=16', 'the pulsing looks are site only (motion)'),
  'skeleton-text': partial('shadcn.skeleton', 'lines of w-full and w-3/4: the width setting is a px number, not a percentage'),
  'skeleton-form': partial('shadcn.skeleton', 'w-full bars: the width setting is a px number, not a percentage'),
  'skeleton-table': partial('shadcn.skeleton', 'a flex-1 bar and two fixed bars per row, five rows: flex-1 is not a setting'),
  'skeleton-card': partial('shadcn.skeleton', 'skeletons inside a Card header and content: no nesting of shadcn.skeleton in shadcn.card'),

  // spinner: one size (16 px) only
  'spinner-size': partial('shadcn.spinner', 'four sizes (size-3, 4, 6, 8): the kit spinner is 16 px only'),
  'spinner-custom': partial('shadcn.spinner', 'a custom icon (lucide loader) in place of the ring: the kit draws loader-circle only'),
  'spinner-demo': partial('shadcn.spinner', 'a spinner as an Item\'s media: no nesting of shadcn.spinner in shadcn.item'),

  // switch: core has no switch; the kit draws a tick box
  'switch-demo': partial('shadcn.switch', 'the kit switch is a browser tick box, not shadcn\'s track and thumb (core has no switch); label="Airplane Mode" exists'),
  'switch-disabled': partial('shadcn.switch', 'disabled=true exists, but the kit draws a tick box, not a track and thumb'),
  'switch-sizes': partial('shadcn.switch', 'the kit has no sm size and draws a tick box'),

  // table
  'table-demo': partial('shadcn.table', 'look full draws header, three rows, a total row and a caption; this preview has seven invoice rows: four rows must be added on <id>.tbl and every cell set'),
  'table-footer': partial('shadcn.table', 'look full draws header, three rows, a total row and a caption; this preview has seven invoice rows: four rows must be added on <id>.tbl and every cell set'),

  // textarea
  'textarea-demo': have('shadcn.textarea', 'default', 'placeholder="Type your message here."', FORM),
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
}

// Kit-only blocks and looks: no shadcn page or name of their own, with the shadcn name each should map to or be renamed to
export const KIT_ONLY = [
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
