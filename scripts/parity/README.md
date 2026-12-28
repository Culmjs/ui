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

The docs sidebar is drawn as shadcn's `docs-sidebar.tsx` does it: a Sections group, then the folders of the root `meta.json` in its order (kept in `parity/docs-order.json`), without the excluded folders (installation, dark-mode, changelog, rtl) and without sonner (Base redirects it to toast); those pages stay at their routes. The gallery routes (blocks, charts, examples, create) have their own nav, not the sidebar. Examples on a page are in the Base page's order (`parity/base-order.json`). One Culm site is built per style (`<outDir>/builds/<style>`, one site one style); the pages of each go to `dist/view/<style>/`. The top bar's Style, Theme and Mode pickers re-point every frame on the page at another style's build, or repaint it with a Look's colours; the pick is kept across pages. A built cell the kit has not drawn in the picked style says so (the frame is New York's drawing). The exact settings of each built cell are in `scripts/parity-have.mts`; a row that becomes `have` in `names.json` gets its frame and chip once `scripts/parity-have.mts` has its entry (the build stops and says so if it has not); the site code does not change. `/examples/` has no rows in `names.json`; its cells are listed in `scripts/parity-routes.mts` and are always not built. `/colors/` is built from the map's 26 `palette` rows: one cell each, with its 11 swatches drawn in their colour with their class and hex, from `scripts/parity/tailwind-colors.json`.

Serve `<outDir>/dist` over http on loopback only, for example `python3 -m http.server 8765 --bind 127.0.0.1` from inside `dist` (a page reads its frames to size them). `__tests__/parity-site.spec.ts` checks the routes, cells, sidebar order, frames and picker; `__browser__/parity-site.spec.ts` loads every frame in each style in Chrome and drives the picker.

## Where a frame puts its block

An example's frame follows shadcn's preview box (`component-preview-tabs.tsx`: `flex h-72 w-full justify-center p-10`, centred unless `align`), with the preview's own `previewClassName`. `build-boxes.mjs` reads those tags from the pinned mdx into `preview-boxes.json`, so a site build needs no checkout; run it with the two variables above after moving the pin. `scripts/parity-boxes.mts` turns a tag into the frame's CSS and stops on a class it does not know. Side room stays the frame's own, so no block changes width. Chart and block gallery frames and whole pages keep their form.

## Themes and the Colors page

Three more scripts, each reading `SHADCN_SRC` only (the pinned checkout) and writing files that are committed:

```sh
export SHADCN_SRC=/path/to/shadcn-ui-at-c666d3cf
node --import tsx scripts/parity/build-themes.mjs     # reference theme.css of the 24 themes, cells.html, src/theme-values.ts (all 26 Looks)
node --import tsx scripts/parity/build-colors.mjs     # scripts/parity/tailwind-colors.json: the 26 Tailwind palettes as /colors shows them
```

- `build-themes.mjs` reads `apps/v4/registry/themes.ts` (7 base colours, 17 colour themes), applies a colour theme over the neutral base as shadcn's create page does (`merge-theme.ts`: `{ ...base, ...theme }`), and writes one `packages/base/gate/reference/shadcn-themes/<name>.theme.css` per theme, values verbatim, plus the palette tables as literal hex. The 18 variables and the 13 opacity entries are converted as `palette.ts` does (`oklchToHex`); `tinted` is the primary's hue at 0.4 of its chroma. `secondary-mix.json` is painted, not computed, because Chrome's `color-mix()` differs from plain interpolation by a level.
- The Looks' `brand` (core's own colour, not a palette colour: core paints a plain link and a button's 2 px focus outline with it, where shadcn paints a link in the foreground and a focused button has no outline) must have 4.5:1 on the Look's background (core's `checkLook`). shadcn's primary is under it for 17 colour themes, so those Looks take the first colour of the theme that passes (`THEME_BRANDS`; not the nearest): the generator tries primary, sidebar-primary, then chart-3, 2, 4, 1, 5 and records which in `THEME_BRAND_FROM`, which `__tests__/themes.spec.ts` pins per theme. `shadcn-primary` itself stays shadcn's value.
- `build-colors.mjs` runs shadcn's own `getColors()` (`apps/v4/lib/colors.ts`, over `registry/_legacy-colors.ts`; `colors-lib.mts` puts the two files in one module). The checkout is sparse, so a file that is not on disk is read from the git objects (`git -C <pinned> cat-file -p HEAD:apps/v4/lib/colors.ts`; `components/color-palette.tsx` and `components/color.tsx`, which draw the swatches, are there too). A swatch is what the page holds: `id` and `className` (`neutral-50`), `var` (`--color-neutral-50`), `scale`, `hex`, `rgb` as `250 250 250`, `hsl` as `0 0% 98%`, `oklch` as `oklch(0.99 0.00 0)` and `foreground` (`#000` or `#fff`, by luminance). The page draws the oklch as the swatch and the class as its label. One swatch of the source disagrees with itself (`violet-950`: the hex is indigo-950's); it is kept as it is and named in `__tests__/colors.spec.ts`.
- The map's `palette` rows (section and page `colors`, not applicable: no kit block draws them) name the 26 palettes; the docs site's Colors page draws their swatches from `tailwind-colors.json`. The theme picker's data is `THEME_PICKER` (`packages/shadcn/src/looks.ts`, exported from the package): the 26 Looks with their id, name and group.
