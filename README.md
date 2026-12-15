# @culmjs/ui

A UI kit for Culm: ready blocks and looks, modelled on shadcn/ui and rebuilt as Culm trees. Every block is plain data (no React, no functions), so a site, a surface or an agent can insert it and the core validates it.

## Install

```
npm i @culmjs/ui
```

Add the plug-in to `culm.json`:

```json
{ "plugins": ["@culmjs/ui"] }
```

Agents use `culm mcp --full` for now.

## Blocks

A surface takes a block when its profile lists the kinds the block needs and the block itself in `profile.blocks`. "Site only" means a surface refuses it.

| Block | Looks | Where it goes, and the kinds a surface profile needs |
| --- | --- | --- |
| `shadcn.button` | | site and surface: `button` |
| `shadcn.card` | `plain`, `with-footer`, `with-action` | site and surface: `column`, `text`, plus `button` for `with-action` |
| `shadcn.dialog` | | site only (rule `surface.overlay`) |
| `shadcn.form` | `contact`, `signup`, `with-error` (contact with a failed email and its FieldError). **Not exact yet**, see below | site and surface: `form`, `field`, `button`, plus `row` for `signup` and `column`, `text` for `with-error`. Exact under `centreMaxWidth` |
| `shadcn.field` | `text`, `email`, `message`; settings `label`, `placeholder`, `required`, `posts`, `disabled`, `invalid`. **Not exact yet**, see below | site and surface: `form` and `field`. A `min`, `max` or `step` on it makes it site only (rule `surface.control`). Exact under `centreMaxWidth` |
| `shadcn.native-select` | `default`; settings `label`, `placeholder`, `required`, `posts`, `size` (`default`, `sm`), `disabled`, `invalid`. **Not exact yet**, see below | site only (rule `surface.control`). Exact under `centreMaxWidth` |
| `shadcn.field-layout` | `set`, `group`, `content`, `errors`, `vertical`, `horizontal`, `responsive` (FieldSet, FieldGroup, FieldContent, FieldError list, Field orientations). **Responsive not exact in a narrow group**, see below | site and surface: `column`, `text`, `row`, `list`, `box`, `button` |
| `shadcn.field-text` | `legend`, `legend-label`, `title`, `description`, `description-above-control`, `description-after-legend`, `error`; setting `text` (FieldLegend, FieldTitle, FieldDescription, FieldError) | site and surface: `column`, `text` |
| `shadcn.field-separator` | `line`, `with-content`; setting `text` (FieldSeparator) | site and surface: `column`, `box` (`grid`, `text` for `with-content`) |
| `shadcn.checkbox` | `default`; settings `label`, `required`, `posts`, `disabled`, `invalid`. **Not exact yet**, see below | site only (rule `surface.control`) |
| `shadcn.radio-group` | `default`; settings `label`, `required`, `posts`, `disabled`, `invalid`. **Not exact yet**, see below | site only (rule `surface.control`) |
| `shadcn.badge` | `default`, `link`; variants `default`, `secondary`, `destructive`, `outline`, `ghost`, `link` | site and surface: `column`, `row`, `text`, plus `button` for `link`. **Not exact yet**, see below |
| `shadcn.input` | `default`; settings `type` (`text`, `email`, `password`, `search`, `number`, `date`), `label`, `placeholder`, `required`, `posts`, `disabled`, `invalid`. **Not exact yet**, see below | site and surface: `form` and `field`. A `min`, `max` or `step` on it makes it site only (rule `surface.control`). Exact under `centreMaxWidth` (every `culm init` site has it) |
| `shadcn.textarea` | `default`; settings `label`, `placeholder`, `required`, `disabled`, `invalid`. **Not exact yet**, see below | site and surface: `form` and `field`. At least 64 px tall (core's three rows make it 90). Exact under `centreMaxWidth` |
| `shadcn.input-group` | `start` (text, then input), `end` (input, then button), `icon`, `block-start` and `block-end` (text over or under the input), `textarea`; settings `placeholder`, `required`, `posts`, `addon`, `action`, `disabled`, `invalid`. **Not exact yet**, see below | site and surface: `form`, `field`, `row`, `text`, `button`, plus `column` for the block looks and `icon` for `icon`. Exact under `centreMaxWidth` |
| `shadcn.label` | `default`; settings `text`, `disabled` | site and surface: `text` |
| `shadcn.kbd` | `key`, `group` (a `KbdGroup` of three keys) | site and surface: `row`, `text` |
| `shadcn.marker` | `default`, `with-icon`, `separator`, `border`, `link` | site and surface: `row`, `text`, plus `icon` for `with-icon`, `grid` for `separator`, `button` for `link`. `link` is **not exact yet** (tap-floor), see below |
| `shadcn.separator` | `default`; setting `orientation` (`horizontal`, `vertical`) | site and surface: `box`. A vertical one needs a parent with a height |
| `shadcn.skeleton` | `line`, `circle`, `card`; settings `width`, `height` (px). **Not exact yet**, see below | site and surface: `box` |
| `shadcn.spinner` | `default`, `muted`. **Not exact yet**, see below | site and surface: `shape` |
| `shadcn.aspect-ratio` | `16-9`, `1-1`; settings `ratio`, `src`, `alt`. Matches shadcn v4 in every cell | site and surface: `box`, `image` |
| `shadcn.avatar` | `image`, `fallback`; settings `size` (`default` 32 px, `sm`, `lg`), `badge`, `initials`, `src`, `alt`. Matches shadcn v4 in every cell. No load-error swap: radix switches to the fallback when the image fails to load; a Culm avatar draws either the picture or the initials, as its look and settings say | site and surface: `box`, `image` for `image`; `row`, `text` for `fallback` |
| `shadcn.avatar-group` | `default` (three avatars and a `+3` count); setting `size`. Matches shadcn v4 in every cell | site and surface: `row`, `text` |
| `shadcn.empty` | `default` (the bare icon), `icon` (the icon in a muted 40 px square); settings `title`, `description`, `icon`, `actionLabel`, `actionLink`, `showAction`. Matches shadcn v4 in every cell at 1280, 834 and 390 px; **not exact yet** between 601 and 767 px (empty-md-breakpoint) | site and surface: `column`, `row`, `icon`, `text`, `button` |
| `shadcn.item` | `default` (a bare icon), `icon` (the icon in a bordered 32 px square), `image` (a picture in a 40 px square); settings `variant` (`default`, `outline`, `muted`), `size` (`default`, `sm`), `title`, `description`, `icon`, `src`, `alt`, `actionLabel`, `actionLink`, `showAction`, `linked`, `linkTo`, `linkLabel`. Matches shadcn v4 in every cell; the link form (`linked`) matches at rest and hovered and is **not exact yet** on focus-visible (item-link-focus). Settings `showHeader`, `showFooter`, `headerStart`, `headerEnd`, `footerStart`, `footerEnd` draw shadcn's ItemHeader and ItemFooter, `descriptionShown` hide draws an item without a description; all exact | site and surface: `row`, `column`, `icon`, `text`, `button` (plus `box` and `image` for `image`) |
| `shadcn.item-group` | `default` (three items), `separated` (the same with an ItemSeparator between each two); settings `variant`, `size` for all three. Matches shadcn v4 in every cell | site and surface: `column`, `row`, `box`, `icon`, `text`, `button` |
| `shadcn.typography` | `h1`, `h2`, `h3`, `h4`, `p`, `blockquote`, `list`, `code` (inline code), `p-with-code` (a paragraph with inline code: three spans), `lead`, `large`, `small`, `muted`, `table`; settings `text` (a single-text look), `spaced` (a paragraph after another: 24 px above). Every look matches shadcn v4 in every cell. Core has no `blockquote` or `small` element: they are a paragraph and a span with shadcn's classes; the list draws its discs as boxes. `typography-demo` (the parts in one article) is not built | site and surface: `box`, `text`, plus `list`, `table`, `table-row`, `table-cell` for those looks |
| `shadcn.alert` | `default`, `with-icon`; variants `default`, `destructive` | site and surface: `column`, `text`, plus `row` and `icon` for `with-icon` |
| `shadcn.button-group` | | site and surface: `row`, `button` |
| `shadcn.accordion` | `faq` | site and surface: `column`, `details`, `text` |
| `shadcn.switch` | `default`; settings `label`, `required`, `posts`, `disabled`, `invalid`. **Not exact yet**, see below | site only (rule `surface.control`) |
| `shadcn.table` | `simple` (header row and three rows of four cells), `full` (adds a total row and a caption); settings `header`, `scroll`, `selected`. Matches shadcn v4 in every cell, the second row hovered. Core's table is one tbody: the total is a last row and the caption a text under the table | site and surface: `column`, `table`, `table-row`, `table-cell`, `text`. Rows x columns: in a surface (160 elements, shared with other nodes) 2 + rows x (1 + 2 x cols) is at most 156; a site's cap is 2,000 nodes |
| `shadcn.progress` | `default` (shadcn's Progress: an 8 px pill, value 0 to 100), `static` (a label and "N%" over the bar), `reading` (a sticky bar that follows page scroll) | `default`: site and surface (`box`). `static`: site and surface (`column`, `row`, `text`, `box`). `reading` is site only (rule `surface.trigger`). `default` matches shadcn v4 in every cell (0, 33 and 100: at 33 one partial pixel column, 8 px over, inside the gate). `static` and `reading` are Culm's own, with no shadcn counterpart |

`shadcn.checkbox` is **not exact yet**: it is core's native tick box, so the browser paints the box, its edge, its corners and its check mark, not shadcn's `rounded-[4px]` box with a lucide check (native-appearance: no `appearance` decl, the control takes only `accent-color`, and a field has no child to draw the indicator in); every cell of all six compositions (unchecked, checked, disabled, `aria-invalid`, checked and `aria-invalid`, checked and disabled) is 76 to 460 px over. The box is `1.25em` of its row, so a 16 px box makes the words 12.8 px, and the gap between them is core's `.6em`. A block cannot start checked (checked-attribute), disabled draws the opacity only (disabled-attribute), and the browser's outline shows over the ring (outline-none).

There is no `shadcn.slider`: core's field has no `range` input type, so a slider cannot be drawn (gap range-input); the reference is `slider.html` in the gate's references.

`shadcn.switch` is **not exact yet**, and is core's checkbox, not a switch: core has no switch input type and no appearance decl, so it draws as the browser's 16 px tick box where shadcn's is a 32 x 18.4 px track with a 16 px thumb (24 x 14 at `sm`, which it has no size for). All six compositions (unchecked, checked, disabled, `aria-invalid`, `sm`, `sm` checked) are over the gate in every cell. It shares the checkbox's other gaps (checked-attribute, disabled-attribute, outline-none).

`shadcn.radio-group` is **not exact yet**, for the checkbox's reasons: it is core's native radio group, so the browser paints each circle, its edge and its dot (native-appearance), and every cell of its five compositions (unchecked, checked, disabled, `aria-invalid`, checked and `aria-invalid`) is 89 to 412 px over. Core also fixes the gap between its options at 6 px where shadcn's group is `gap-3` (a group of two is 38 px tall, shadcn's 44). A block cannot choose an option (checked-attribute), disabled draws the opacity only (disabled-attribute), and the browser's outline shows over the ring (outline-none).

`shadcn.input` is **not exact yet**: its box and fill (a clear `TRANSPARENT` fill, as shadcn's `bg-transparent`) match shadcn v4 at rest, on hover and on focus-visible in every cell, but four things in beta.9 differ. dark-after-state (the invalid control's dark focus ring is the light one), field-font-floor and placeholder-colour (the control is at least 16 px with the browser's placeholder colour, where shadcn is 14 px from 768 px in `muted-foreground`: placeholder text, the number spin buttons and the empty date differ) and disabled-attribute (`disabled` and `invalid` draw the look only: the control stays editable). It also shows the browser's focus outline (outline-none). Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps. Without `centreMaxWidth` core keeps its own 44 px control and puts the size on the label, which grows to hold it: nothing overlaps (centre-sizing).

`shadcn.textarea` is **not exact yet**, for the same reasons as `shadcn.input` (dark-after-state, field-font-floor, placeholder-colour, disabled-attribute, outline-none) and one more: shadcn's textarea is 64 px empty and grows with its text (`field-sizing-content`), core writes `rows="3"` and has no such decl, so it is 90 px tall at its 24 px line (textarea-rows). Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.form` is **not exact yet**: shadcn's form.tsx is react-hook-form's context and has no markup of its own, so the form is core's `form` kind: the kit's fields (`shadcn.field`'s control and label) and a `shadcn.button` submit. The submit matches shadcn's default button in every cell on a `centreMaxWidth` page, and the fields are as exact as `shadcn.field`; the browser's focus outline still shows over the submit's ring (outline-none), and the 12 px gap between the fields and the signup row are the kit's own layout, with no shadcn counterpart. The `with-error` look's failed email and its error (a paragraph: core has no `role="alert"`) match shadcn's invalid Field and FieldError, with the field's gaps: the label gap (field-label-gap) and the dark focus ring (dark-after-state). Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

Every control here is sized exactly only under `site.centreMaxWidth` (every `culm init` site has it): without it core sizes the label, not the control, and the control keeps its 44 px height; the label grows to hold it and nothing overlaps (centre-sizing, `SOURCE.md`, Gaps). A button in `shadcn.input-group` is a submit button, as every link-less button in a form is (input-group-submit).

`shadcn.empty` is **not exact yet** between 601 and 767 px: shadcn's Empty is `p-6` until 768 px and `md:p-12` from it, and core's width layers end at 600 px (`phone`) and 1024 px (`tablet`), so its padding is 24 px to 600 px and 48 px above: 24 px too much on each side at 700 px (empty-md-breakpoint). The gate's widths 1280, 834 and 390 px are exact. Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.item` is **not exact yet** in the link form's focus ring: shadcn's link form is the Item as an `a` and rings the item itself; core's containers take no link, so `linked` lays a transparent link over the item (the hover fill is on the item, 0 px over) and the link draws the `border-ring` and 3 px ring over the item's own border, whose antialiased corners show through: 58 px over in light and 52 in dark at every width (the gate allows 10; item-link-focus). The other compositions, the variants, sizes and media, are exact. With the link on the action is hidden. Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.native-select` is **not exact yet**: the box matches shadcn v4 at rest, on hover and on focus-visible (default and `sm`), but it keeps the browser arrow where shadcn draws its lucide chevron (select-chevron: a node has no `appearance` decl and a field draws no icon), and the dark-after-state (dark hover fill `input/50`, the dark invalid ring), field-font-floor (the selected text is 16 px, shadcn's is 14), disabled-attribute and outline-none gaps of `shadcn.input` apply. Its options are a flat list: there is no `optgroup` (select-optgroup). Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.field` is **not exact yet**: its control and label match shadcn v4's Field and FieldLabel (rest, disabled, invalid) with the label gap at 4 px, but core fixes the gap between a field's label and its control at 4 px where Field is `gap-3` (12 px): field-label-gap, so the whole field is 8 px shorter. The parts FieldSet, FieldLegend, FieldGroup, FieldDescription, FieldError, FieldSeparator, FieldContent, FieldTitle and the three orientations are `shadcn.field-layout`, `shadcn.field-text` and `shadcn.field-separator`, exact in every cell (0 px over), with no `<fieldset>`, `<legend>` or `role="alert"` (core has none: a FieldSet is a column, a legend and an error are paragraphs). The control has the gaps of `shadcn.input` (dark-after-state, disabled-attribute, outline-none). Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.field-layout` responsive is **not exact yet** in a narrow group: shadcn's responsive Field turns from a column to a row when its FieldGroup is 448 px wide (a container query); core has only the viewport, so it is a row from 601 px and a column on a phone. That is the same at a full-width group at 1280, 834 and 390 px (0 px over), and 44,084 px over for a group of 400 px on a wide page (container-query). Each look's css is 115 to 1,610 B (the horizontal and responsive Field hold a `shadcn.button`, about 1,100 of it); one page holding every block is over core's 16,000 B ceiling (22,703 B, page-css-ceiling).

`shadcn.input-group` is **not exact yet**: every rest and hover cell of the `start`, `end` and `icon` looks matches shadcn v4 in light and in dark (the group with its dark fill, the addon, the input and the ghost button), as do `block-start` and `block-end` at 390 px (from 768 px shadcn's input is 14 px text, so the group is a pixel shorter: field-font-floor) and the `textarea` look in light. The group does not ring when its input has focus (group-focus: core cannot style a parent by its child's focus), a click on the addon does not focus the input (addon-focus), the `end` button submits the form (input-group-submit), the textarea shows the browser's resize grip (textarea-resize) and is 90 px tall (textarea-rows), and dark-after-state, has-child-layout, disabled-attribute and outline-none apply. Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.spinner` is **not exact yet**: its glyph, size and colour match shadcn v4 on the first frame in every cell (5 to 6 pixels over from butt caps, inside the gate), but it does not turn (`animate-spin`): core has no keyframes, so it is drawn still and the quarter-turn frame is over the gate (gap animate-spin).

`shadcn.skeleton` is **not exact yet**: its shape, size and colour match shadcn v4 on the first frame in every cell, but it does not pulse (`animate-pulse`): core has no keyframes, so it is drawn still at opacity 1 and the mid-cycle frame is over the gate (gap animate-pulse).

`shadcn.marker`'s `link` look is **not exact yet**: every cell matches shadcn v4 (rest and hover), but the marker as an `<a>` is 20 px tall, under the 24 px core lets a plug-in allow (gap tap-floor), so `culm check` reports it on a page that holds one. The other four looks are exact. Its link's focus-visible cell is also not exact (gap marker-focus-outline: the same `ring/50` outline, 1472 to 7556 px over by width).

`shadcn.badge` is **not exact yet**: it matches shadcn v4 in every measured cell (span and link, six variants) except three gaps in beta.9: badge-focus-outline (shadcn's link badge keeps a `ring/50` browser focus outline, which a node cannot colour; as rendered the focus-visible cells are 346 to 348 px over in light and 491 to 646 in dark, and the cells that match are measured with the outline removed from both pages), dark-after-state (the destructive link badge shows no hover change in dark and keeps the light focus ring) and tap-floor (the link badge is 22 px tall, under the 24 px core lets a plug-in allow, so `culm check` reports it). Its label is `label` on the `default` look and `linkLabel` and `link` on the `link` look. Measurements: `packages/base/gate/reference/SOURCE.md`, Gaps.

`shadcn.button` is **not exact yet**: it matches shadcn v4 in every measured cell except three gaps in beta.9: dark-after-state (outline and ghost show no hover change in dark; destructive's dark focus ring is the light one), outline-none (the browser's focus outline is drawn over the ring) and has-[>svg] (a button holding an icon and a label keeps `px-4`). Measurements and the core change each needs: `packages/base/gate/reference/SOURCE.md`, Gaps. A button is as wide as its content by default; edit its `style.base.width` to `fill` for a full-width button.

Limits and tips:

- **No roles.** Core has no `role` or `aria-*` prop. `shadcn.alert` is an `<aside>` with no alert role, so a screen reader does not announce it. `shadcn.progress` has no accessible value (shadcn's `role="progressbar"` is not drawn), so `static` prints the percent as text next to the bar and `reading` has none.
- **Table cells** are edited with `setText` on `<id>.rNcNt` (block id `<id>`, row N, column N; N counts from 0, and r0 is the header row), and a row is added with `add` on `<id>.tbl`.
- **Button group:** the end buttons are 10 px round whatever the look's corners. Each button has its own link setting (`{ url }`, `{ page }` or `{ email }`, never a bare string), defaulting to the home page. To give a button an action in a surface, first clear its link with `setProps {link: null}`, or the surface refuses `setAction` (rule `surface.buttonAction`). The same goes for the button of `shadcn.card`'s `with-action` look.
- **Accordion:** give each accordion on a page its own `group`. An empty group lets several open at once.

Forms:

- Every field, select, checkbox and radio group goes inside a `shadcn.form` (core refuses one elsewhere). A form posts to its own page, and the deploy host takes the POST.
- Posted names: a checkbox or radio group needs a posted name no other field in the form uses. Text fields and a select may share one, and each posts its own value.
- An inserted `shadcn.form` can't be removed from a site until its node-level `required` is set to false (rule `required`). Inserted field blocks (`shadcn.field`, `shadcn.checkbox`, ...) are also kept on a site until `setRequired false` on that field.
