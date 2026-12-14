# @culmjs/ui

A UI kit for Culm: ready blocks and themes, modelled on shadcn/ui and rebuilt as Culm trees. Every block is plain data (no React, no functions), so a site, a surface or an agent can insert it and the core validates it.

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
| `shadcn.form` | `contact`, `signup` | site and surface: `form`, `field`, `button`, plus `row` for `signup` |
| `shadcn.field` | `text`, `email`, `message`, `number`, `date` | site and surface: `form` and `field`. A `min`, `max` or `step` on it makes it site only (rule `surface.control`) |
| `shadcn.native-select` | | site only (rule `surface.control`) |
| `shadcn.checkbox` | | site only (rule `surface.control`) |
| `shadcn.radio-group` | | site only (rule `surface.control`) |
| `shadcn.badge` | variants `soft`, `outline`, `danger` | site and surface: `text` |
| `shadcn.alert` | variants `info`, `danger` | site and surface: `column`, `text` |
| `shadcn.button-group` | | site and surface: `row`, `button` |
| `shadcn.accordion` | `faq` | site and surface: `column`, `details`, `text` |
| `shadcn.table` | `simple` | site and surface: `column`, `table`, `table-row`, `table-cell`, `text`. Rows x columns: in a surface (160 elements, shared with other nodes) 2 + rows x (1 + 2 x cols) is at most 156; a site's cap is 2,000 nodes |
| `shadcn.progress` | `static`, `reading` | `static`: site and surface (`column`, `row`, `text`, `box`). `reading` is site only (rule `surface.trigger`) |

The default button's hover is the ink colour at 90% opacity. A button is as wide as its content by default; edit its `style.base.width` to `fill` for a full-width button.

Limits and tips:

- **No roles.** Core has no `role` or `aria-*` prop. `shadcn.alert` is an `<aside>` with no alert role, so a screen reader does not announce it. `shadcn.progress` has no accessible value, so `static` prints the percent as text next to the bar and `reading` has none.
- **Table cells** are edited with `setText` on `<id>.rNcNt` (block id `<id>`, row N, column N; N counts from 0, and r0 is the header row), and a row is added with `add` on `<id>.tbl`.
- **Button group:** the end buttons are 10 px round whatever the look's corners. Each button has its own link setting (`{ url }`, `{ page }` or `{ email }`, never a bare string), defaulting to the home page. To give a button an action in a surface, first clear its link with `setProps {link: null}`, or the surface refuses `setAction` (rule `surface.buttonAction`). The same goes for the button of `shadcn.card`'s `with-action` look.
- **Accordion:** give each accordion on a page its own `group`. An empty group lets several open at once.

Forms:

- Every field, select, checkbox and radio group goes inside a `shadcn.form` (core refuses one elsewhere). A form posts to its own page, and the deploy host takes the POST.
- Posted names: a checkbox or radio group needs a posted name no other field in the form uses. Text fields and a select may share one, and each posts its own value.
- An inserted `shadcn.form` can't be removed from a site until its node-level `required` is set to false (rule `required`). Inserted field blocks (`shadcn.field`, `shadcn.checkbox`, ...) are also kept on a site until `setRequired false` on that field.

## Themes

`themes` is five looks on system fonts (`ui-neutral`, `ui-blue`, `ui-green`, `ui-rose`, `ui-orange`), each passing the core's `checkLook` in light and dark. A site takes one in one batch:

```ts
import { themes } from '@culmjs/ui'

const ops = [{ op: 'setLook', look: themes[1] }]
```

The site's own colour styles are left untouched. Undo with `restore` to the revision before the batch.
