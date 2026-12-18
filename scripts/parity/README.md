# The parity map

`build-map.mjs` lists every name on shadcn's site (component and AI Element pages, their examples, blocks, charts, themes, styles, fonts, icon libraries, examples on other docs pages) and says what the kit draws of each: `have`, `partial`, `missing` or `not-applicable`.

It writes `packages/shadcn/parity/names.json`: names, statuses and notes, never shadcn's prose. The file is development data and is not in the published package (`files` in `packages/shadcn/package.json` leaves it out). `packages/shadcn/__tests__/parity.spec.ts` checks it against the kit, and `scripts/parity-site.mts` draws the site from it.

## What it reads

Local files only, no network.

- `SHADCN_SRC`: a checkout of `shadcn-ui/ui` at commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5` (the commit in `packages/base/gate/reference/SOURCE.md`). Files missing from a sparse checkout are read from its git objects; git never fetches (`GIT_NO_LAZY_FETCH=1`), so the objects must already be there.
- `SHADCN_APP`: a folder that holds the site's route files, as `apps/v4/app/...`. Where a file is there it is used; otherwise git supplies it.
- The kit itself: `packages/shadcn/src` (the registered blocks), its README and `docs/shadcn-inventory.md`.

With either variable unset the script stops and says so.

## Regenerate

```sh
SHADCN_SRC=/path/to/shadcn-ui-at-c666d3cf SHADCN_APP=/path/to/app-files \
  node --import tsx scripts/parity/build-map.mjs
```

Add `PARITY_MAP_OUT=<dir>` to also write the full map (`shadcn-map.json`, `shadcn-map.md`) there. It holds shadcn's descriptions, so keep it out of the repo.

Then run `node --import tsx --test packages/shadcn/__tests__/parity.spec.ts`. The counts are pinned in the spec: a change to the map fails it until someone changes the numbers on purpose.

## Where the judgements are

- `rules.mjs`: which kit block draws which shadcn component, and the examples judged one by one (`PREVIEWS`: `have` with look and settings, or `partial` with the reason).
- `build-map.mjs`: the rules for every other row, and `writeNames()` at the end.

A `have` row must name a block the plug-in registers, and a look that block has. A row whose block exists is never `missing`. Do not bend the spec: fix the rule here and regenerate.

## The site

`npm run parity -- <outDir>` draws the docs and gallery from `names.json`, laid out under shadcn's routes (own words and design; the MIT notice and the "not affiliated" line stay):

| Route | What it holds |
| --- | --- |
| `/` | the overview: totals and each section's counts |
| `/docs/`, `/docs/installation/`, `/docs/theming/`, `/docs/dark-mode/` | the kit's own pages |
| `/docs/components/<name>/`, `/docs/ai-elements/<name>/` | one page per component or AI element, examples in shadcn's order under shadcn's headings |
| `/docs/<changelog, forms, helpers, react, utils, rtl, dark-mode>/...` | the other docs pages that have examples |
| `/blocks/`, `/blocks/<category>/` | the screens under each of shadcn's five categories (a block is under every category it has: dashboard lists 17); `/blocks/` also holds the nine base-registry previews that have none |
| `/charts/`, `/charts/<type>/` | the charts by type |
| `/themes/`, `/colors/`, `/examples/<app>/`, `/create/<page>/` | themes, the Tailwind palettes, the example apps, styles/fonts/icon libraries |
| `/view/<style>/<name>/` | one frame per example per style, the page a cell's iframe loads |

The docs sidebar is drawn as shadcn's `docs-sidebar.tsx` does it: a Sections group, then the folders of the root `meta.json` in its order (kept in `parity/docs-order.json`), without the excluded folders (installation, dark-mode, changelog, rtl) and without sonner (Base redirects it to toast); those pages stay at their routes. The gallery routes (blocks, charts, examples, create) have their own nav, not the sidebar. Examples on a page are in the Base page's order (`parity/base-order.json`). One Culm site is built per style (`<outDir>/builds/<style>`, one site one style); the pages of each go to `dist/view/<style>/`. The top bar's Style, Theme and Mode pickers re-point every frame on the page at another style's build, or repaint it with a Look's colours; the pick is kept across pages. A built cell the kit has not drawn in the picked style says so (the frame is New York's drawing). The exact settings of each built cell are in `scripts/parity-have.mts`; a row that becomes `have` in `names.json` gets its frame and chip once `scripts/parity-have.mts` has its entry (the build stops and says so if it has not); the site code does not change. `/colors/` and `/examples/` have no rows in `names.json`; their cells are listed in `scripts/parity-routes.mts` and are always not built.

Serve `<outDir>/dist` over http on loopback only, for example `python3 -m http.server 8765 --bind 127.0.0.1` from inside `dist` (a page reads its frames to size them). `__tests__/parity-site.spec.ts` checks the routes, cells, sidebar order, frames and picker; `__browser__/parity-site.spec.ts` loads every frame in each style in Chrome and drives the picker.
