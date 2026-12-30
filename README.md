# @culmjs/ui

A UI kit for Culm: ready blocks and themes, modelled on shadcn/ui and rebuilt as Culm trees. Every block is plain data (no React, no functions), so a site, a surface or an agent can insert it and the core validates it.

> **Not ready to use yet.** This version is not on npm and works with Culm `0.0.1-beta.6` only. A larger kit for the newest Culm is being made, so please open an issue before you write a block for this one.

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

| Block | Where it goes |
| --- | --- |
| `ui.button` | site and surface |
| `ui.card` | site and surface |
| `ui.dialog` | site only (a surface refuses it with rule `surface.overlay`) |
| `ui.form` | site and surface, when the profile lists the `form` and `field` kinds and the block in `profile.blocks` |
| `ui.field` | site and surface, when the profile lists the `form` and `field` kinds and the block in `profile.blocks` |
| `ui.select` | site only (a surface refuses it with rule `surface.control`) |
| `ui.checkbox` | site only (a surface refuses it with rule `surface.control`) |
| `ui.radio-group` | site only (a surface refuses it with rule `surface.control`) |

The default button's hover is the ink colour at 90% opacity. A button is as wide as its content by default; edit its `style.base.width` to `fill` for a full-width button.

Forms:

- Every field, select, checkbox and radio group goes inside a `ui.form` (core refuses one elsewhere). A form posts to its own page, and the deploy host takes the POST.
- Posted names: a checkbox or radio group needs a posted name no other field in the form uses. Text fields and a select may share one, and each posts its own value.
- An inserted `ui.form` can't be removed from a site until its node-level `required` is set to false (rule `required`). Inserted field blocks (`ui.field`, `ui.checkbox`, ...) are also kept on a site until `setRequired false` on that field.

## Themes

`themes` is five looks on system fonts (`ui-neutral`, `ui-blue`, `ui-green`, `ui-rose`, `ui-orange`), each passing the core's `checkLook` in light and dark. A site takes one in one batch:

```ts
import { themes } from '@culmjs/ui'

const ops = [{ op: 'setLook', look: themes[1] }]
```

The site's own colour styles are left untouched. Undo with `restore` to the revision before the batch.

## Licence

[MIT](LICENSE)
