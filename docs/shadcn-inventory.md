# shadcn component inventory

Source: `shadcn-ui/ui` at `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`, directory `apps/v4/registry/new-york-v4/ui/`, plus the typography docs page. Core kinds are those of `@culmjs/core` 0.0.1-beta.9. Written by Task 0 of the shadcn restructure plan.

## How to read the table

- **Tier.** `script-free` means the block is built from core kinds and needs no script. `island` means the React source imports Radix, Base UI or another library for behaviour that no native element gives (popper placement, roving focus, typeahead, a portal, scroll pinning), so it waits for plan 4. The plan's mapping decides the cases where Radix wraps something a native element also gives (checkbox, switch, dialog, accordion and similar): those are `script-free`.
- **States script.** `states-script` means the block holds a state that core's states runtime toggles, a script that a page with the block carries; it is not the motion runtime. The collapsible is the one block.
- **Motion runtime.** `motion-runtime` means the block moves (an infinite animation), which core only does through its JS motion runtime (a tier 2 script, about 8 KB of HTML; `compile/motion.ts:57-62`), and a surface refuses a motion (`validate/surface.ts:280`). The spinner and the skeleton are `motion-runtime`, each with `still` looks that write no motion and are `script-free`. The uploading attachment uses it for its spinner only. The progress bar's `default` look moves once on load (a finite motion on one box): core writes that as a CSS animation, a keyframe rule and no script, so the block stays `script-free`, but a surface refuses the motion too (`surface.motion`) and the `still` look is surface-safe.
- **Gate states / compositions.** The gate's interaction states are rest, hover and focus-visible. Checked, open, disabled and `aria-invalid` are compositions, as in the plan's Tasks 6-10 pattern. For islands the column is the plan-4 expectation, not a commitment.
- **Block ids.** One `shadcn.<component>` block per component. Island ids are reserved names for plan 4.
- `_registry.ts` in the same directory is the shadcn CLI manifest, not a component. It has no row.

## Table

| file | block id(s) | tier | core kinds | gate states / compositions | owner task | note |
|---|---|---|---|---|---|---|
| accordion.tsx | `shadcn.accordion` | script-free | details, column, text, icon | rest, hover, focus-visible on the trigger; closed, open; single, multiple | Task 10 | Radix Accordion. Native `details`; single mode is the shared `name` that `ui.accordion` already uses. Kept by Task 2. |
| alert-dialog.tsx | `shadcn.alert-dialog` | script-free | dialog, column, row, text, button | rest, hover, focus-visible on action and cancel; closed, open | Task 10 | Radix AlertDialog. Core `dialog` kind. Action and cancel are `shadcn.button` shapes (R6). |
| alert.tsx | `shadcn.alert` | script-free | box, grid, icon, text | rest; default, destructive; with icon, without icon | Task 6 | No Radix. Kept by Task 2. |
| aspect-ratio.tsx | `shadcn.aspect-ratio` | script-free | box, image | rest; ratios 16/9 and 1/1 | Task 8 | Radix AspectRatio is a sizing wrapper. Beta.9 has an `aspect` decl, so no script. |
| attachment.tsx | `shadcn.attachment` | script-free (motion-runtime in the `uploading` state: its spinner turns) | box, row, column, text, icon, image, button, free | rest, hover, focus-visible on the trigger; states idle, uploading, processing, error, done; sizes default, sm, xs; orientations horizontal, vertical; group | Task 8 | NEW. `Slot` only, no Radix behaviour. Uses the custom utilities `shimmer`, `scroll-fade-x` and `scrollbar-none` from `packages/shadcn/src/tailwind.css`; the reference build must include them. Uploading and processing shimmer, so capture at t = 0. |
| avatar.tsx | `shadcn.avatar` | script-free | box, image, text | rest; image, fallback initials; sizes default, sm, lg; badge, group | Task 8 | Radix Avatar swaps image for fallback on load error. The block draws one or the other from its settings, with no load detection. |
| badge.tsx | `shadcn.badge` | script-free | box, text, icon | rest, hover (link form), focus-visible (link form); default, secondary, destructive, outline, ghost, link | Task 6 | `Slot` only. Kept by Task 2. The plan lists 4 variants; the source has 6 (`ghost`, `link` added). |
| breadcrumb.tsx | `shadcn.breadcrumb` | script-free | list, row, text, icon | rest, hover, focus-visible on links; separator, ellipsis | Task 9 | `Slot` only. |
| bubble.tsx | `shadcn.bubble` | script-free | column, box, text, button | rest, hover and focus-visible (button or link content); variants default, secondary, muted, tinted, outline, ghost, destructive; align start, end; reactions top, bottom | Task 8 | NEW. `Slot` only. `tinted` uses relative-colour `oklch(from var(--primary) ...)`, which beta.9 core colours cannot express; likely a Gap (R1), to be measured in Task 8. |
| button-group.tsx | `shadcn.button-group` | script-free | row, column, divider, text, button | rest, hover, focus-visible; horizontal, vertical; with separator, with text | Task 9 | `Slot` only. Kept by Task 2. Buttons use the exact `shadcn.button` shape (R6). |
| button.tsx | `shadcn.button` | script-free | button, icon, text | rest, hover, focus-visible; variants default, secondary, outline, ghost, destructive, link; 8 sizes (R5) | Task 4 | `Slot` only. Kept by Task 2. |
| calendar.tsx | `shadcn.calendar` | island | island, grid, button | plan 4 | plan 4 | react-day-picker: roving focus, date keyboard model. |
| card.tsx | `shadcn.card` | script-free | column, box, row, text, button | rest; with footer button; with CardAction | Task 5 | No Radix. Kept by Task 2. |
| carousel.tsx | `shadcn.carousel` | island | island, row, button | plan 4 | plan 4 | embla-carousel-react: drag, snap, scroll state. |
| chart.tsx | `shadcn.chart` | island | island, shape | plan 4 | plan 4 | recharts. |
| checkbox.tsx | `shadcn.checkbox` | script-free | field, row, text, icon | rest, hover, focus-visible; unchecked, checked, disabled, `aria-invalid` | Task 7 | Radix Checkbox, here a native input. Whether beta.9 can style a native checked look is open; Task 7 Step 1 measures it. Kept by Task 2. |
| collapsible.tsx | `shadcn.collapsible` | states-script | column, row, text, button, shape | rest, hover, focus-visible on the trigger; closed, open | Task 10 | Radix Collapsible. A column holding a state and an icon button (not a native `details`): core's states script toggles it, so a page with one carries that script (`compile/page.ts:823`). |
| combobox.tsx | `shadcn.combobox` | island | island, field, list | plan 4 | plan 4 | Base UI Combobox: popper, typeahead, chips. |
| command.tsx | `shadcn.command` | island | island, field, list | plan 4 | plan 4 | cmdk: filtering and arrow-key navigation. |
| context-menu.tsx | `shadcn.context-menu` | island | island, menu | plan 4 | plan 4 | Radix ContextMenu: popper, roving focus, typeahead. |
| dialog.tsx | `shadcn.dialog` | script-free | dialog, column, row, text, button, icon | rest, hover, focus-visible on close; closed, open | Task 10 | Radix Dialog. Core `dialog` kind. Kept by Task 2. |
| direction.tsx | none | no-block | none | none | none | NEW. A React context provider (`Direction.DirectionProvider`, `useDirection`). Nothing to draw. |
| drawer.tsx | `shadcn.drawer` | island | island, dialog | plan 4 | plan 4 | vaul: drag to dismiss, snap points. |
| dropdown-menu.tsx | `shadcn.dropdown-menu` | island | island, menu | plan 4 | plan 4 | Radix DropdownMenu: popper, roving focus, typeahead. |
| empty.tsx | `shadcn.empty` | script-free | column, box, text, icon, button | rest; media default, icon | Task 8 | No Radix. Any button is a `shadcn.button` shape (R6). |
| field.tsx | `shadcn.field` | script-free | column, row, text, field | rest, focus-visible; vertical, horizontal, responsive; with description, with error, `aria-invalid`, disabled; FieldSet, FieldLegend, FieldGroup, FieldSeparator | Task 7 | `"use client"` only for `useMemo` in FieldError. No Radix. Kept by Task 2. |
| form.tsx | `shadcn.form` | script-free | form, column, field, button | rest, hover, focus-visible on submit; with error | Task 7 | Wraps react-hook-form, which is state, not DOM behaviour. The block is core's `form` kind ending in a `shadcn.button` (plan Task 7). Kept by Task 2. |
| hover-card.tsx | `shadcn.hover-card` | island | island, box | plan 4 | plan 4 | Radix HoverCard: popper, portal, hover-intent timing. |
| input-group.tsx | `shadcn.input-group` | script-free | row, field, button, text, icon | rest, hover, focus-visible (group ring); addon inline-start and inline-end, block-start and block-end; disabled, `aria-invalid` | Task 7 | No Radix. One click handler focuses the input when the addon is clicked; the block gets that from a label or leaves it as a noted gap. Task 7 decides. |
| input-otp.tsx | `shadcn.input-otp` | island | island, row, field | plan 4 | plan 4 | `input-otp` library: per-slot caret, paste and focus handling. |
| input.tsx | `shadcn.input` | script-free | field | rest, hover, focus-visible; disabled, `aria-invalid`; types text, number, date | Task 7 | No Radix. The `ui.field` number and date looks become `input` compositions. |
| item.tsx | `shadcn.item` | script-free | row, column, box, text, icon, image, button, divider | rest, hover, focus-visible (link form); variants default, outline, muted; sizes default, sm; media default, icon, image | Task 8 | `Slot` only. Buttons inside use the `shadcn.button` shape (R6). |
| kbd.tsx | `shadcn.kbd` | script-free | text, row | rest; single key, KbdGroup | Task 6 | No Radix. |
| label.tsx | `shadcn.label` | script-free | text | rest; disabled (peer) | Task 7 | Radix Label only adds a `mousedown` text-selection guard; the native `label` element does the rest. |
| marker.tsx | `shadcn.marker` | script-free | row, text, icon, divider | rest, hover (link form); variants default, separator, border | Task 6 | NEW. `Slot` only. A labelled rule (day divider, "New messages"): the same family as `separator`. |
| menubar.tsx | `shadcn.menubar` | island | island, row, menu | plan 4 | plan 4 | Radix Menubar: roving focus across triggers, popper. |
| message-scroller.tsx | `shadcn.message-scroller` | island | island, column, button | plan 4 | plan 4 | NEW. Built on `@shadcn/react/message-scroller` (provider, hooks, scroll anchoring, auto-scroll, scrolled-to-end tracking). No native element does scroll pinning, so it follows the island rule. |
| message.tsx | `shadcn.message` | script-free | row, column, box, text | rest; align start, end; with avatar, header, footer | Task 8 | NEW. Plain `div` layout, no imports beyond `cn`. Pairs with `bubble` and `avatar`. |
| native-select.tsx | `shadcn.native-select` | script-free | field | rest, hover, focus-visible; disabled, `aria-invalid`; with optgroup | Task 7 | A native `select`. Renamed from `ui.select` in Task 2 because `shadcn.select` is the island. Kept by Task 2. |
| navigation-menu.tsx | `shadcn.navigation-menu` | island | island, row, menu | plan 4 | plan 4 | Radix NavigationMenu: viewport, indicator, roving focus. |
| pagination.tsx | `shadcn.pagination` | script-free | row, list, button, text, icon | rest, hover, focus-visible; link, active, previous, next, ellipsis | Task 9 | No Radix. Links use the button `ghost` and `outline` variants (R6). |
| popover.tsx | `shadcn.popover` | island | island, box | plan 4 | plan 4 | Radix Popover: popper, portal, focus management. |
| progress.tsx | `shadcn.progress` | script-free (the `default` look grows on load by a CSS animation and is site only; the `still` look has no motion) | box, shape | rest; values 0, 33, 100 (the final frame: the gate waits out the motion) | Task 8 | Radix Progress sets `role=progressbar` and an indicator transform. Kept by Task 2. The site-only reading bar stays as a second look (plan Task 8). |
| radio-group.tsx | `shadcn.radio-group` | script-free | field, column, row, text | rest, hover, focus-visible; unchecked, checked, disabled, `aria-invalid` | Task 7 | Radix RadioGroup, here native radios. Arrow-key roving between radios is native. Same native-look question as `checkbox`. Kept by Task 2. |
| resizable.tsx | `shadcn.resizable` | island | island, row, box | plan 4 | plan 4 | react-resizable-panels: drag, keyboard resize. |
| scroll-area.tsx | `shadcn.scroll-area` | island | island, box | plan 4 | plan 4 | Radix ScrollArea: custom scrollbars. |
| select.tsx | `shadcn.select` | island | island, field, list | plan 4 | plan 4 | Radix Select: popper, typeahead, portal. |
| separator.tsx | `shadcn.separator` | script-free | divider | rest; horizontal, vertical | Task 6 | Radix Separator only sets `role` and `aria-orientation`; core `divider` does that. |
| sheet.tsx | `shadcn.sheet` | island | island, dialog | plan 4 | plan 4 | Radix Dialog as a side panel: portal, focus trap, slide animation. Island per the spec's list, even though `dialog` is script-free. |
| sidebar.tsx | `shadcn.sidebar` | island | island, column, button | plan 4 | plan 4 | Collapse state, mobile `Sheet`, `Tooltip` and keyboard shortcut. |
| skeleton.tsx | `shadcn.skeleton` | motion-runtime (script-free for the `still` look) | box | rest (animation at t = 0) | Task 6 | No Radix. The pulse animates, so Task 6 adds `pauseAnimations()`. |
| slider.tsx | `shadcn.slider` | script-free | field | rest, hover, focus-visible; values, disabled | Task 7 | Radix Slider, here a native range input. Whether beta.9 can style the range thumb is open; Task 7 Step 1 measures it. |
| sonner.tsx | `shadcn.sonner` | island | island, box | plan 4 | plan 4 | `sonner` and `next-themes`: toast queue, timers, portal. |
| spinner.tsx | `shadcn.spinner` | motion-runtime (script-free for the `still` looks) | shape | rest (animation at t = 0); no sizes | Task 6 | Not a sized block: `spinner.tsx` at the pinned commit has `size-4` plus the caller's `className`, so there is one size (16 px). An SVG with `animate-spin`. Task 6 adds `pauseAnimations()`. |
| switch.tsx | `shadcn.switch` | script-free | field, row | rest, hover, focus-visible; unchecked, checked, disabled, `aria-invalid`; sizes default, sm | Task 7 | Radix Switch, here a native checkbox. Same native-look question as `checkbox`. |
| table.tsx | `shadcn.table` | script-free | table, table-row, table-cell | rest, hover (row); header, body, footer, caption; selected row | Task 8 | `"use client"` but no Radix. Kept by Task 2. |
| tabs.tsx | `shadcn.tabs` | states-script | column, row, text, button, shape | rest, hover, focus-visible on the tabs; default, line, vertical, vertical-line, icons; the selected tab and its panel | Wave 2, lane n1 | Radix Tabs. A column holding the state `tab`, a list of buttons that set it (core writes role, aria-selected and the roving tabindex) and a panel per tab shown by a `when` layer: core's states script, so a page with one carries that script. Arrow-key selection is not core's yet (1.35). |
| textarea.tsx | `shadcn.textarea` | script-free | field | rest, hover, focus-visible; disabled, `aria-invalid` | Task 7 | No Radix. |
| toggle-group.tsx | `shadcn.toggle-group` | states-script | row, button, shape | rest, hover, focus-visible; multiple, single, spaced, disabled; outline and default; sizes default, sm, lg | Wave 2, lane n1 | Radix ToggleGroup. A row of three icon toggles whose states the row holds (an item's trigger may set only a state of its own or of a node above it); single turns the clicked item on and the others off. |
| toggle.tsx | `shadcn.toggle` | states-script | button, shape | rest, hover, focus-visible; off, on, disabled; default and outline; sizes default, sm, lg, icon, icon-sm, icon-lg | Wave 2, lane n1 | Radix Toggle. A button holding the state `pressed` (on/off) that a click toggles, with a lucide icon as a shape and a `when` layer for the pressed look. Core writes aria-expanded for the state, not aria-pressed (gap toggle-pressed). |
| tooltip.tsx | `shadcn.tooltip` | island | island, box | plan 4 | plan 4 | Radix Tooltip: popper, portal, delay. |
| typography (docs page) | `shadcn.typography` | script-free | text, list, table, table-row, table-cell, box | rest; h1, h2, h3, h4, p, blockquote, list, inline code, lead, large, small, muted, table | Task 8 | Not a registry file. The page is `apps/v4/content/docs/components/radix/typography.mdx` (identical pages exist under `aria/` and `base/`). The page holds only `ComponentPreview` tags; the class strings are in `apps/v4/registry/new-york-v4/examples/typography-*.tsx` (14 files). Task 8 takes them from there. The brief's path `content/docs/components/typography.mdx` does not exist at this SHA. |

## Totals

- Rows: 62 (61 files in `ui/`, excluding `_registry.ts`, plus typography).
- Script-free: 34 (30 from R1's list including typography and form (31 before the `collapsible` moved to `states-script`), plus the four new `attachment`, `bubble`, `marker`, `message`; the `attachment` is motion-runtime in its `uploading` state only).
- Motion-runtime: 2 (`skeleton` and `spinner`, which are script-free in their `still` looks).
- States script: 4 (`collapsible`, `tabs`, `toggle`, `toggle-group`).
- Island: 21 (the spec's 23, plus the new `message-scroller`, less `tabs`, `toggle` and `toggle-group`, which are `states-script`).
- No block: 1 (`direction`).
- Check: 34 + 1 + 2 + 21 + 4 = 62.
