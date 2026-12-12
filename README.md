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

| Block | Where it goes |
| --- | --- |
| `ui.button` | site and surface |
| `ui.card` | site and surface |
| `ui.dialog` | site only (a surface refuses it with rule `surface.overlay`) |

The default button's hover is the ink colour at 90% opacity.

## Themes

`themes` is five looks on system fonts (`ui-neutral`, `ui-blue`, `ui-green`, `ui-rose`, `ui-orange`), each passing the core's `checkLook` in light and dark. A site takes one in one batch:

```ts
import { themes } from '@culmjs/ui'

const ops = [{ op: 'setLook', look: themes[1] }]
```

The site's own colour styles are left untouched. Undo with `restore` to the revision before the batch.
