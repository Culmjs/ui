# @culmjs/ui-shadcn

Not affiliated with or endorsed by shadcn.

The Culm UI kit: shadcn/ui's components as Culm blocks. Every block is plain data (no React, no functions), so a site, a surface or an agent can insert it and Culm validates it. Class strings, sizes and theme values come from one commit of shadcn-ui/ui (new-york, v4): `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`. Each block is compared with shadcn's own render, pixel by pixel, at 1280, 834 and 390 px, in light and dark, at rest, on hover and on focus-visible.

This is `0.0.1-beta.1`, pinned to `@culmjs/core` `0.0.1-beta.9`.

## Install

```
npm i @culmjs/ui-shadcn
```

List it in `culm.json`:

```json
{ "plugins": ["@culmjs/ui-shadcn"] }
```

Agents use `culm mcp --full` for now.

## Looks

The plug-in ships the five shadcn base colours as Looks: `shadcn-neutral`, `shadcn-stone`, `shadcn-zinc`, `shadcn-gray` and `shadcn-slate`. Each sets all 32 palette colours in light and dark, the 10 px corner radius and `sys:sans` for both fonts. A Look is one `setLook` batch, and `restore` undoes it.

To pick one, read the whole Look with `describe {look: "shadcn-zinc"}` (or `catalogue looks id=shadcn-zinc` in `--full`), and pass that object to `setLook`. On the default profile pass it as the value of a `theme` op: a theme whose `id` is a look a plug-in ships replaces the site's look.

```json
{ "op": "setLook", "look": "<the look object that describe returned>" }
```

A site colour with the same id as a palette colour (`shadcn-primary`) wins over the Look, so a site can change one colour and keep the rest.

## Blocks

Every block is tier `script-free` except where it moves: it is built from Culm's own kinds, and the plug-in is `trust: 'declarative'` and data only. The components that need script (popovers, tabs, menus and the like) are not in this package. Three things use core's motion runtime, a script of about 8 KB of HTML that core writes into the page (core has no CSS-only loop: `repeat: 'loop'` always runs on the timeline host, `document/motion.ts:54-55`, and makes the motion tier 2, `compile/motion.ts:57-62`): the `default` and `muted` looks of `shadcn.spinner` turn, the looks of `shadcn.skeleton` other than `still` pulse, and the spinner of `shadcn.attachment` turns in its `uploading` state. `shadcn.collapsible` is the one block that needs core's states script instead (`compile/page.ts:823`, `scripts/statesHost.ts`): it holds a state that its button toggles. Its fade is a css animation bound to that state, so no motion runtime script comes with it, but a motion is what a surface refuses (below). A page with none of these carries no script. Core's surface profile refuses any node with a motion (rule `surface.motion`, `validate/surface.ts:280`), so those three and the collapsible's `default` look are site only; the `still` looks of the spinner and the skeleton (`still`, `still-muted`) and the collapsible's `still` write no motion, are surface-safe, and a surface takes them (core's surface runs the states, so the collapsible's button works there). See Weight.

A surface takes a block when its profile lists the kinds the block needs and the block itself in `profile.blocks`. "Site only" means a surface refuses it. The last column is the status against shadcn at the pinned commit: "exact" (every measured cell is inside the gate: at most 10 pixels with any channel off by more than 2), or "not exact yet" with the name of each gap. Each gap is explained under Gaps.

| Block | Looks | Where it goes, and the kinds a surface profile needs | Status |
| --- | --- | --- | --- |
| `shadcn.accordion` | `faq` | site and surface: `column`, `details`, `text` | not exact yet: `accordion-chevron`, `accordion-focus-ring`, `accordion-hover-region`, `accordion-open-animation`, `accordion-outline-clip` |
| `shadcn.alert` | `default`, `with-icon` | site and surface: `column`, `text`, plus `row` and `icon` for `with-icon` | exact |
| `shadcn.alert-dialog` | `default` | site only (rules `surface.overlay` and `surface.height`) | not exact yet: `outline-none`, `dark-after-state`, `alert-dialog-sm-breakpoint`, `alert-dialog-cancel-link`, `alert-dialog-sm-variant-padding` (`outline-none` and `dark-after-state` via shadcn.button) |
| `shadcn.aspect-ratio` | `16-9`, `1-1` | site and surface: `box`, `image` | exact |
| `shadcn.attachment` | `default`, `image` | site and surface: `row`, `column`, `box`, `text`, `icon`, `image`, `shape`, `button`. The `uploading` state uses core's motion runtime (script) for its spinner, so a surface refuses that state (rule `surface.motion`) | not exact yet: `animate-shimmer`, `attachment-focus-ring`, `contrast-shimmer`, `outline-none`, `dark-after-state` (`outline-none` and `dark-after-state` via shadcn.button, a ghost button) |
| `shadcn.attachment-group` | `group`, `gallery` | site and surface: `row`, `column`, `box`, `text`, `icon`, `image`, `shape`, `button` | not exact yet: `attachment-group-scroll`, `outline-none`, `dark-after-state` (`outline-none` and `dark-after-state` via shadcn.button, a ghost button) |
| `shadcn.avatar` | `image`, `fallback` | site and surface: `box`, `image`, `row`, `text` for `image` (its initials, shown until it has an address); `box`, `row`, `text` for `fallback` | exact, with one deliberate difference: the badge is shown whole (see the note "Avatar badge") |
| `shadcn.avatar-group` | `default` | site and surface: `row`, `text` | exact |
| `shadcn.badge` | `default`, `link` | site and surface: `column`, `row`, `text`, `icon` (the Icon setting's node, hidden until named), plus `button` for `link` | not exact yet: `badge-focus-outline`, `dark-after-state`, `tap-floor` (the focus and tap gaps are the `link` look's) |
| `shadcn.breadcrumb` | `default`, `ellipsis` | site and surface: `row`, `list`, `button`, `icon`, `text`; `shape` for the ellipsis | not exact yet: `breadcrumb-focus-outline`, `breadcrumb-sm-breakpoint`, `tap-floor` |
| `shadcn.bubble` | `default`, `link`, `group`, `confirm` | site and surface: `column`, `text`, `row`, plus `button` for `link` and `confirm` | not exact yet: `dark-after-state`, `bubble-hover-bases`, `outline-none` (`dark-after-state` and `outline-none` are the `link` look's variants and the `confirm` look's ghost button, via shadcn.button) |
| `shadcn.button` | `default` | site and surface: `button` | not exact yet: `dark-after-state`, `outline-none`, `has-[>svg]` |
| `shadcn.button-group` | `default`, `vertical`, `separated`, `vertical-separated`, `text`, `vertical-text` | site and surface: `row`, `button`; `column`, `box`, `text` for the other looks | not exact yet: `dark-after-state`, `outline-none` (via shadcn.button) |
| `shadcn.card` | `plain`, `with-footer`, `with-action`, `with-card-action` | site and surface: `column`, `text`, plus `button` for `with-action` and `with-card-action`, and `row` for `with-card-action` | not exact yet: `outline-none` (via shadcn.button, the default and link buttons) |
| `shadcn.checkbox` | `default` | site only (rule `surface.control`) | not exact yet: `native-appearance`, `checked-attribute`, `disabled-attribute`, `outline-none` |
| `shadcn.collapsible` | `default`, `still` | `default`: site only (rule `surface.motion`), its content fades in with a css animation and the block holds a state, so core's states runtime (script) toggles it. `still` (no fade): site and surface: `column`, `row`, `text`, `button`, `shape` | not exact yet: `collapsible-chevron-hover`, `dark-after-state`, `outline-none` (`dark-after-state` and `outline-none` via shadcn.button, the ghost trigger) |
| `shadcn.dialog` | `default` | site only (rules `surface.overlay` and `surface.height`) | not exact yet: `outline-none`, `dark-after-state`, `dialog-sm-breakpoint`, `dialog-close-link`, `dialog-field-value`, `dialog-form-save`, `field-label-gap`, `tap-floor` (`outline-none` and `dark-after-state` via shadcn.button) |
| `shadcn.empty` | `default`, `icon` | site and surface: `column`, `row`, `icon`, `text`, `button` | not exact yet: `empty-md-breakpoint`, `outline-none` (`outline-none` via shadcn.button) |
| `shadcn.field` | `text`, `email`, `message` | site and surface: `form` and `field`. A `min`, `max` or `step` on it makes it site only (rule `surface.control`). Exact under `centreMaxWidth` | not exact yet: `centre-sizing`, `field-label-gap`, `dark-after-state`, `disabled-attribute`, `outline-none` |
| `shadcn.field-layout` | `set`, `group`, `content`, `errors`, `vertical`, `horizontal`, `responsive` | site and surface: `column`, `text`, `row`, `list`, `box`, `button` | not exact yet: `container-query`, `outline-none` (`container-query` is the `responsive` look only; `outline-none` via shadcn.button) |
| `shadcn.field-separator` | `line`, `with-content` | site and surface: `column`, `box` (`grid`, `text` for `with-content`) | exact |
| `shadcn.field-text` | `legend`, `legend-label`, `title`, `description`, `description-above-control`, `description-after-legend`, `error` | site and surface: `column`, `text` | exact |
| `shadcn.form` | `contact`, `signup`, `with-error` | site and surface: `form`, `field`, `button`, plus `row` for `signup` and `column`, `text` for `with-error`. Exact under `centreMaxWidth` | not exact yet: `outline-none`, `dark-after-state`, `field-label-gap` (dark-after-state and field-label-gap are the `with-error` look's; `outline-none` is also the submit button's, via shadcn.button) |
| `shadcn.input` | `default` | site and surface: `form` and `field`. A `min`, `max` or `step` on it makes it site only (rule `surface.control`). Exact under `centreMaxWidth` (every `culm init` site has it) | not exact yet: `centre-sizing`, `dark-after-state`, `field-font-floor`, `placeholder-colour`, `color-scheme`, `disabled-attribute`, `outline-none` |
| `shadcn.input-group` | `start`, `end`, `icon`, `block-start`, `block-end`, `textarea` | site and surface: `form`, `field`, `row`, `text`, `button`, plus `column` for the block looks and `icon` for `icon`. Exact under `centreMaxWidth` | not exact yet: `centre-sizing`, `group-focus`, `addon-focus`, `input-group-submit`, `dark-after-state`, `has-child-layout`, `disabled-attribute`, `outline-none`, `textarea-resize`, `textarea-rows`, `field-font-floor`, `contrast-disabled-addon` (`outline-none` and `dark-after-state` are also the addon button's, via shadcn.button) |
| `shadcn.item` | `default`, `icon`, `image` | site and surface: `row`, `column`, `icon`, `text`, `button` (plus `box` and `image` for `image`) | not exact yet: `item-link-focus`, `outline-none` (`item-link-focus` is the link form (`linked`) only; `outline-none` via shadcn.button) |
| `shadcn.item-group` | `default`, `separated` | site and surface: `column`, `row`, `box`, `icon`, `text`, `button` | not exact yet: `outline-none` (via shadcn.button, the items' action) |
| `shadcn.label` | `default` | site and surface: `text` | exact |
| `shadcn.kbd` | `key`, `group` | site and surface: `row`, `text` | exact |
| `shadcn.marker` | `default`, `with-icon`, `separator`, `border`, `link` | site and surface: `row`, `text`, plus `icon` for `with-icon`, `grid` and `box` for `separator`, `button` for `link` | not exact yet: `tap-floor`, `marker-focus-outline` (`link` look only) |
| `shadcn.message` | `default`, `bubbles`, `header-footer`, `actions`, `group` | site and surface: `row`, `column`, `text`, plus `button` and `shape` for `actions` | not exact yet: `message-icon-shape`, `message-icon-hover`, `dark-after-state`, `outline-none` (`dark-after-state` and `outline-none` via shadcn.button, the footer buttons of the `actions` look) |
| `shadcn.separator` | `default` | site and surface: `box`. A vertical one needs a parent with a height | exact |
| `shadcn.skeleton` | `line`, `circle`, `card`, `still` | `line`, `circle`, `card`: site only (rule `surface.motion`), they use core's motion runtime (script). `still` (a line that does not pulse) is surface-safe: site and surface, `box` | exact (the two halves of the pulse are linear: Tailwind's are `cubic-bezier(0.4, 0, 0.6, 1)`, at most 0.06 of opacity apart, inside the gate's noise on the pinned theme) |
| `shadcn.spinner` | `default`, `muted`, `still`, `still-muted` | `default`, `muted`: site only (rule `surface.motion`), they use core's motion runtime (script). `still` and `still-muted` (a ring that does not turn) are surface-safe: site and surface, `shape` | exact |
| `shadcn.progress` | `default`, `static`, `reading` | `default`: site and surface (`box`). `static`: site and surface (`column`, `row`, `text`, `box`). `reading` is site only (rule `surface.trigger`) | exact (`static` and `reading` are Culm's own looks, with no shadcn counterpart) |
| `shadcn.radio-group` | `default` | site only (rule `surface.control`) | not exact yet: `native-appearance`, `checked-attribute`, `disabled-attribute`, `outline-none` |
| `shadcn.native-select` | `default` | site only (rule `surface.control`). Exact under `centreMaxWidth` | not exact yet: `centre-sizing`, `select-chevron`, `select-optgroup`, `dark-after-state`, `native-select dark hover`, `native-select text`, `field-font-floor`, `disabled-attribute`, `outline-none` |
| `shadcn.pagination` | `default`, `numbers` | site and surface: `row`, `list`, `button`; `shape` for the ellipsis and the chevrons | not exact yet: `dark-after-state`, `outline-none`, `pagination-sm-breakpoint`, `pagination-aria-current`, `pagination-chevron-hover` (`dark-after-state` and `outline-none` via shadcn.button) |
| `shadcn.switch` | `default` | site only (rule `surface.control`) | not exact yet: `native-appearance`, `checked-attribute`, `disabled-attribute`, `outline-none` |
| `shadcn.table` | `simple`, `full` | site and surface: `column`, `table`, `table-row`, `table-cell`, `text`. A surface holds 160 elements in all: 2 + rows x (1 + 2 x cols) is at most 156 (a site allows 2,000 nodes) | exact |
| `shadcn.textarea` | `default` | site and surface: `form` and `field`. At least 64 px tall (core's three rows make it 90). Exact under `centreMaxWidth` | not exact yet: `centre-sizing`, `dark-after-state`, `field-font-floor`, `placeholder-colour`, `textarea-rows`, `disabled-attribute`, `outline-none` |
| `shadcn.typography` | `h1`, `h2`, `h3`, `h4`, `p`, `blockquote`, `list`, `code`, `p-with-code`, `lead`, `large`, `small`, `muted`, `table` | site and surface: `box`, `text`, plus `list`, `table`, `table-row`, `table-cell` for those looks | exact |
| `shadcn.slider` | not built | | not exact yet: `range-input` (core has no `range` input type) |

The list is every script-free component of shadcn at the pinned commit except the slider. A status names the gaps that `SOURCE.md` or the block's own gate test records for it. The gate runs in the repository (`packages/base`); its reference pages and measurements are in `packages/base/gate/reference/SOURCE.md`.

## Notes

- **Exact sizes need `centreMaxWidth`.** Every text control is sized exactly only under `site.centreMaxWidth`, which every `culm init` site has (gap `centre-sizing`).
- **`shadcn.alert-dialog`, size `sm`.** The exception to the rule that a block that draws a button uses the exact `shadcn.button` style: Continue has 17 px side padding instead of 16, so that the two footer columns match shadcn's `grid-cols-2` (the outline Cancel has a 1 px border that the default button has not). The rendered button is pixel-exact.
- **The dialog overlay is `#00000071`, not shadcn's 50% black.** Core writes no `::backdrop` rule, so the browser's own 10% backdrop stacks under the overlay, and the sum is 50%. This is a note, not a gap: the overlay shows the same colour as shadcn's.
- **Migration: `shadcn.field` at version 1 dropped the `number` and `date` looks.** Use `shadcn.input` with its `type` setting (`number`, `date`, `email`, `password`, `search`, `text`) for those.
- **Avatar badge: shown whole, a deliberate difference from shadcn (not a gap).** shadcn's avatar clips its badge and the badge's ring to a crescent at the corner; the kit's does not (the owner's ruling). `shadcn.avatar` is an unclipped wrapper holding the clipped circle and the badge, and the gate's `avatar.html` is edited the same way. An image avatar with no address shows its initials (setting `initials`), not an empty plate; setting `src` shows the picture instead.
- **Migration: `shadcn.avatar` at version 1 is a different tree.** Version 2 is an unclipped wrapper holding a clipped circle (`circle`) and the badge, and the image look also holds an initials `plate`; version 1 was the clipped circle itself. `applySetting` has no version check, so a version 1 avatar's settings still apply. What stops is the plug-in's allow entries (`measure/checks.ts:1416`, which asks `isAsInserted`; the tree comparison is `registry/block.ts:340-450`), because the old tree is no longer "as inserted". So, for a version 1 avatar: `culm check` reports its badge overlap and its initials contrast (nothing allows them now); it keeps the clipped badge; and its image look shows no initials when it has no address. Re-insert the block (`shadcn.avatar`, look `image` or `fallback`) and set `size`, `badge`, `initials`, `src` and `alt` again.
- **Migration: `shadcn.collapsible` at version 1 is a different block.** Version 2 is the docs demo (a column with a state and an icon button, not a native `<details>`), and core beta9 has no block migration. A version 1 collapsible is no longer "as inserted" (`isAsInserted` is false when the origin's version is not the block's, `registry/block.ts:343`), so its settings and the plug-in's allow entries no longer reach it. Re-insert the block (`shadcn.collapsible`, look `default` or `still`) and set `title`, `first`, `item1` and `item2` again.
- **Migration: `shadcn.dialog` at version 1 is an older tree.** Version 2 adds the hidden body (a form of two fields between the header and the footer, shown by the new `fields` setting) and a `start` slot align on the content, which keeps its 16 px inset on a `centreMaxWidth` site at phone widths (it was the viewport wide, 16 px off the right edge). Core beta9 has no block migration. `isAsInserted` compares a block with a fresh insertion of its origin and is false when the origin's version is not the block's (`registry/block.ts:343`), and a node the fresh tree has and the old one lacks counts as a difference: that gates only the plug-in's allow entries (`measure/checks.ts:1400-1416`), so a version 1 dialog loses its tap-target allow for the trigger and `culm check` reports it. Its settings still apply where their paths exist (`label`, `title`, `description`, `cancelLabel`, `saveLabel`, `showClose`, `footerClose`, `footerCloseLabel`), but `fields` is accepted and shows nothing (there is no body node), and the content keeps its old width on a phone. Re-insert the block to get both.
- **Migration: `shadcn.alert-dialog` at version 1 is an older tree.** Version 2 adds a `start` slot align on the content (the dialog's layer, shared), which keeps its 16 px inset on a `centreMaxWidth` site at phone widths, and the settings `cancelVariant` and `actionVariant`. Core beta9 has no block migration. A version 1 alert dialog is not "as inserted" (`registry/block.ts:343`), which gates only the plug-in's allow entries (`measure/checks.ts:1400-1416`): its trigger loses the tap-target allow and `culm check` reports it. Its settings still apply where their paths exist, and the two variant settings do (they write the buttons' style paths, which version 1 has too), but the content keeps its old width on a phone. Re-insert the block to get the width fix and the allow entry back.
- **Migration: `shadcn.pagination` has no `previous`, `next`, `previousName` or `nextName` settings.** Previous and Next read as shadcn writes them ("Previous", "Next", and "Go to previous page" and "Go to next page" on a phone). The block id and version stay. A tree saved with other words keeps them, compiles as before, and its settings (`previousLink` and `nextLink` among them) still apply. What it loses is the plug-in's allow entries (the tap-target allows on its number and phone buttons), so `culm check` starts reporting the phone Previous and Next buttons (40 px wide) as too small to tap: core applies an allow only to a tree that is still "as inserted" (`measure/checks.ts:1416`), and `isAsInserted` compares the tree with a fresh insertion (`registry/block.ts:340-450`; the version check is at :343), whose words differ from the saved ones now that no setting writes them. A custom Next word also leaves its chevron where "Next" ends (46.7 px from the start edge), off the word. Re-insert the block to get the exact words back.
- **Migration: `shadcn.message` at version 1 drew Copy, Done (a check) and Remove (a close) in its `actions` footer.** Version 2 draws shadcn's Copy, Like and Dislike (core's copy icon, then lucide thumbs-up and thumbs-down as shapes): `a2` and `a3` are now icon-less buttons holding a shape (`a2s`, `a3s`), and their label settings write the shape's label. A version 1 tree is no longer "as inserted" (`registry/block.ts:343`), so the plug-in's allow entries stop applying to it (`measure/checks.ts:1416`); the other settings still apply, but `a2Label` and `a3Label` write nothing on it (the shape is missing: `registry/actions.ts:83-84`). Core beta9's `updateBlock` op (`ops/blocks.ts:156`) re-inserts the block at version 2 and re-applies the settings it can read; set the two labels again afterwards.
- **No roles.** Core has no `role` or `aria-*` prop. `shadcn.alert` is an `<aside>` with no alert role, a field error is a paragraph, and `shadcn.progress` has no accessible value (`static` prints the percent as text).
- **Table cells** are edited with `setText` on `<id>.rNcNt` (block id `<id>`, row N, column N, counted from 0; r0 is the header row). A row is added with `add` on `<id>.tbl`.
- **Links on buttons.** A button's link is `{ url }`, `{ page }` or `{ email }`, never a bare string, and defaults to the home page. To give a button an action in a surface, clear its link first with `setProps {link: null}`, or the surface refuses `setAction` (rule `surface.buttonAction`).
- **Collapsible:** the trigger is shadcn's ghost icon button (`size-8`) holding lucide's ChevronsUpDown as a shape; it toggles the state `expanded` (core's states runtime, a script, so a page with one carries core's states script), writes `aria-expanded` and answers Enter and Space; closed, the content is `display: none` and out of the accessibility tree. A departure from shadcn, not a gap: the `default` look fades the content in over 150 ms where shadcn's `CollapsibleContent` opens instantly (the owner's rule: what moves is animated); it is a css animation bound to the state, which a surface refuses (`surface.motion`), so the `still` look has none and is the one a surface takes. The settings are `title`, `first` (the item that is always shown), `item1` and `item2` (the two that open).
- **Accordion:** give each accordion on a page its own `group`. An empty group lets several items open at once. `open` (none, 1, 2 or 3) starts that item open.
- **Forms.** Every field, select, checkbox, switch and radio group goes inside a `shadcn.form` (core refuses one elsewhere). A form posts to its own page, and the deploy host takes the POST. A checkbox, switch or radio group needs a posted name no other field in the form uses; text fields and a select left as named may share one, but a name chosen with Posts as must be free in its form. "Posts as" is a static-form setting, and a surface refuses it. An inserted `shadcn.form` cannot be removed from a site until its node-level `required` is set to false.
- **`culm check`.** The plug-in declares an `allow` entry for each measured finding that is shadcn's own design (a 36 px button on a phone, muted text over 3:1, an avatar stack's overlap). The findings no entry can cover are the gaps `tap-floor`, `contrast-shimmer` and `contrast-disabled-addon`.

## Weight

A page's css is capped by core at 16,000 B (`RESOURCE_LIMIT_EXCEEDED`). An empty page is 2,430 B. Each block alone, as the weight test builds it (one page of that block), is 2,491 B (`shadcn.label`) to 11,021 B (`shadcn.dialog`). The heaviest pair of blocks is `shadcn.dialog` with `shadcn.attachment-group`, 15,651 B (97.8% of the ceiling); no pair is over it.

The motion runtime is a script, not css, so the 16,000 B css ceiling does not count it: the css figures above did not move. It counts against core's own script ceilings, `timelineScript` (8,192 B) and `sharedScripts` (21,853 B). The script is 5,121 B on a page that only fades (a skeleton) and 7,655 B once it turns an svg (a spinner, or an attachment that is uploading), one copy to a page however many motions it holds, so a page with a spinner is about 8 KB of HTML larger than the same page drawn still. The sizes are pinned in `__tests__/weight.spec.ts`.

Three pages are over the ceiling, and core refuses to build them: a card, the dialog, the contact form and 15 buttons on one page (21,900 B), one page holding every block (50,492 B), and the folder-site kit page with two cards (23,415 B). Put heavy blocks on separate pages (gap `page-css-ceiling`). The figures are pinned in `__tests__/weight.spec.ts`.

## Gaps

Beta.9 cannot express the cells below. Each block keeps its closest form, and each gap has a `test.todo` named `gap <name>` in the package's browser tests. Pixel counts and the core change each one needs are in `packages/base/gate/reference/SOURCE.md`, Gaps.

- **dark-after-state.** a node writes its `dark` layer after its `hover` and `focus` layers, so a property set in `dark` cannot also change on hover or focus in dark. The dark hover of outline and ghost buttons shows no change, and a destructive control keeps the light focus ring in dark.
- **input aria-invalid, dark, focus-visible.** dark-after-state on an invalid input: the dark focus ring stays the light `destructive/20`.
- **bubble-hover-bases.** the bubble hover colours are fits to the neutral base; on the other four bases a hover is off by a few levels.
- **outline-none.** a node has no `outline` decl, so the browser draws its focus outline over shadcn's ring. The gate compares the ring with the outline removed on both pages.
- **has-[>svg].** a button that holds an icon and a label keeps `px-4`, not shadcn's `px-3`, and its icon is `1em` with its own margin.
- **tap-floor.** the badge link (22 px), the breadcrumb links (20 px), the marker link (20 px) and the dialog close X (16 px) are under the 24 px floor of a `tap-target` allow, so the plug-in declares no entry and `culm check` reports them.
- **badge-focus-outline.** shadcn's link badge keeps a `ring/50` browser outline that a node cannot colour. `marker-focus-outline` is the same gap on the marker link.
- **marker-focus-outline.** the marker link keeps the browser focus outline in its own colour (see badge-focus-outline).
- **breadcrumb-focus-outline.** the breadcrumb links keep the browser outline, as the badge does.
- **breadcrumb-sm-breakpoint.** shadcn changes the crumb gap at 640 px (`sm`); core's width layers are 600 px and 1024 px, so 601 to 639 px has 4 px too much.
- **field-font-floor.** a core field's control is at least 16 px; shadcn's input is 14 px from 768 px.
- **placeholder-colour.** a node has no `::placeholder` decl, so the placeholder draws in the browser's colour.
- **color-scheme.** `.s-scheme-dark` sets `color-scheme: dark`, so the browser's own parts (number spin buttons) draw dark.
- **disabled-attribute.** core has no `disabled` prop on a field: the `disabled` setting draws shadcn's 50% opacity and the control stays editable.
- **textarea-rows.** core writes `rows="3"` and has no `field-sizing`, so an empty textarea is 90 px tall, not shadcn's 64 px.
- **textarea gaps shared with input.** the textarea has the input's dark-after-state, field-font-floor, placeholder-colour and outline-none gaps.
- **select-chevron.** a select keeps the browser's arrow where shadcn draws a 16 px lucide chevron (no `appearance` decl).
- **native-select dark hover.** dark-after-state on the select's fill: `dark:hover:bg-input/50` over `dark:bg-input/30` shows no change.
- **native-select text.** the selected text is 16 px at least; shadcn's select is 14 px at every width.
- **select-optgroup.** core's select options are a flat list: no `<optgroup>`.
- **centre-sizing.** core moves a field's height and padding from the label to the control only under `site.centreMaxWidth` (every `culm init` site has it). Without it the control keeps core's 44 px height; nothing overlaps.
- **field-label-gap.** core fixes the gap between a field's label and its control at 4 px; shadcn's Field is `gap-3` (12 px), so the whole field is 8 px shorter.
- **group-focus.** shadcn rings the input group when its input has focus; a node cannot style a parent by its child's focus.
- **has-child-layout.** shadcn's input group pads by its siblings; core has no style that follows a child, so each look sets the padding itself.
- **textarea-resize.** a node has no `resize` decl, so the textarea of an input group shows the browser's resize grip.
- **addon-focus.** a click on an input group's addon does not focus its input (shadcn runs an `onClick`).
- **input-group-submit.** the `end` look's button is a submit button, as every link-less button in a form is; clicking it posts the form.
- **contrast-disabled-addon.** a disabled input group draws 50% opacity on its addon and button: 1.9:1 in light and 2.6:1 in dark, under the 3:1 floor an allow can cover.
- **animate-shimmer.** core cannot build shadcn's shimmer, a gradient sweep on a text fill: the attachment title is still while uploading or processing.
- **contrast-shimmer.** the attachment title while uploading or processing is a gradient clipped to the letters, which `culm check` reads at 1:1.
- **attachment-group-scroll.** core has no `scrollbar-width`, `scroll-padding`, x overscroll or scroll-driven fade, so an overflowing group shows the browser's scrollbar.
- **attachment-focus-ring.** shadcn rings the card on `focus-within`; a node only has `:focus-visible` on itself, so the ring differs at the corners and a focused action draws no ring around the card.
- **accordion-chevron.** core's wedge, not lucide's glyph; currentColor, not muted-foreground. It turns over in 200 ms.
- **accordion-open-animation.** the answer does not slide open or closed: a native `<details>` shows it at once (only the chevron moves).
- **accordion-focus-ring.** the focused summary cannot be styled, so the 3 px trigger ring is not drawn.
- **accordion-hover-region.** the hover underline is the item's: the pointer on the answer or the padding underlines the summary.
- **accordion-outline-clip.** the focused summary's browser outline is clipped at the item's left and right edges (the item's overflow holds the floated answer); top and bottom are drawn.
- **collapsible-chevron-hover.** the trigger's chevrons are a shape, which has no hover layer and no `currentColor` paint, so on a light hover the button turns accent-foreground and the chevrons keep foreground (40 px over).
- **message-icon-shape.** Like and Dislike are shapes: a shape's stroke has butt caps and miter joins where lucide's are round, so the footer of three is 18 px over at rest (the other message cells are 0).
- **message-icon-hover.** the thumbs are shapes, which have no hover layer and no `currentColor` paint, so on a light hover the button turns the icon accent-foreground in shadcn and ours keeps muted-foreground (116 px over for Like, 118 for Dislike).
- **dialog-sm-breakpoint.** shadcn's `sm` is 640 px and core's phone layer ends at 600 px, so from 545 to 639 px the content is 512 px wide, and from 601 to 639 px the header is left aligned and the footer a row.
- **dialog-close-link.** core refuses a button that has both a command and a link, so Cancel and Save changes have a label and no link, and a click outside does not close the dialog.
- **alert-dialog-sm-variant-padding.** in size sm, Continue's 17 px side padding matches only the default pair (default or destructive Continue beside the outline Cancel); an outline Continue, or any Continue with a border, or a Cancel that is not outline, is a pixel wider or narrower a side, and the footer is over the gate.
- **dialog-field-value.** the demo's inputs hold "Pedro Duarte" and "@peduarte"; a core field has no value prop, so the body's two fields start empty.
- **dialog-form-save.** Save changes closes the dialog and does not submit the body's form (a button with a command cannot also submit): the body is a form of its own only because a field must sit in one. A surface refuses the dialog at `surface.required` first (the hidden body's `required: false`).
- **alert-dialog-sm-breakpoint.** the dialog's breakpoint gap for the alert dialog.
- **alert-dialog-cancel-link.** Cancel has a label and no link; Continue is a link and does not close the dialog itself.
- **table-row-transition.** core's `table-row` takes paint and cursor only, so a row cannot carry shadcn's `transition-colors`: its hover fill changes at once, not over 150 ms.
- **page-css-ceiling.** core refuses a page whose css is over 16,000 B (`RESOURCE_LIMIT_EXCEEDED`). Not a pixel gap; see Weight.
- **native-appearance.** core's checkbox, radio and switch are the browser's native boxes (no `appearance` decl), so the browser paints the box, its edge and its mark; a switch is a tick box, not a track with a thumb.
- **checked-attribute.** core's field has no `checked` prop, so a block cannot start checked.
- **range-input.** core has no `range` input type, so there is no `shadcn.slider`.
- **container-query.** shadcn's responsive Field turns to a row when its group is 448 px wide (a container query); core has only the viewport, so it is a row from 601 px.
- **empty-md-breakpoint.** shadcn's `md:p-12` starts at 768 px and core's layers are 600 px and 1024 px, so `shadcn.empty` is 24 px to 600 px and 48 px above, so from 601 to 767 px its padding is 24 px more on each side than shadcn's.
- **item-link-focus.** core's containers take no link, so the link form lays a transparent link over the item and its focus ring differs at the corners.
- **pagination-sm-breakpoint.** the words of Previous and Next hide below 640 px in shadcn and at 600 px and below here, so 601 to 639 px shows them.
- **pagination-aria-current.** a core button has no `current` prop, so the active link has no `aria-current="page"`.
- **pagination-chevron-hover.** the chevron is a `shape` behind the word and has no hover layer, so on a light hover it keeps its colour.

## License

MIT. shadcn/ui's own MIT notice, the pinned commit and the licence of the Lucide icon paths (ISC, with Feather's MIT portion) are in `THIRD_PARTY_NOTICES`.

Not affiliated with or endorsed by shadcn.
