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

`npm run parity -- <outDir>` draws the parity site from `names.json` (`scripts/parity-site.mts`; the exact settings of each built cell are in `scripts/parity-have.mts`). It builds a Culm site of small frame pages, then writes the html into `<outDir>/dist`. Serve `dist` over http on loopback only, for example `python3 -m http.server 8765 --bind 127.0.0.1` from inside `dist` (a page reads its frames to size them). `__tests__/parity-site.spec.ts` checks the pages and counts; `__browser__/parity-site.spec.ts` loads every built cell's frame in Chrome.

## Themes and the Colors page

Three more scripts, each reading `SHADCN_SRC` only (the pinned checkout) and writing files that are committed:

```sh
export SHADCN_SRC=/path/to/shadcn-ui-at-c666d3cf
node --import tsx scripts/parity/build-themes.mjs     # reference theme.css of the 24 themes, cells.html, src/theme-values.ts, src/styles/theme-extra.ts
node scripts/parity/build-colors.mjs                  # scripts/parity/tailwind-colors.json: the 26 Tailwind palettes of /colors
chrome-slot.sh node --import tsx scripts/parity/paint-secondary-mix.mts   # secondary-mix.json: what Chrome paints for color-mix(), per Look (--check compares)
```

- `build-themes.mjs` reads `apps/v4/registry/themes.ts` (7 base colours, 17 colour themes), applies a colour theme over the neutral base as shadcn's create page does (`merge-theme.ts`: `{ ...base, ...theme }`), and writes one `packages/base/gate/reference/shadcn-themes/<name>.theme.css` per theme, values verbatim, plus the palette tables as literal hex. The 18 variables and the 13 opacity entries are converted as `palette.ts` does (`oklchToHex`); `tinted` is the primary's hue at 0.4 of its chroma. `secondary-mix.json` is painted, not computed, because Chrome's `color-mix()` differs from plain interpolation by a level.
- The Looks' `brand` (core's own colour, not a palette colour) must have 4.5:1 on the Look's background (core's `checkLook`). shadcn's primary is under it for 17 colour themes, so those Looks take the theme's own nearest colour that passes (`THEME_BRANDS`): the generator tries primary, sidebar-primary, then chart-3, 2, 4, 1, 5 and records which. `shadcn-primary` itself stays shadcn's value.
- `build-colors.mjs` reads `apps/v4/registry/_legacy-colors.ts`. shadcn's own `lib/colors.ts` and `components/color-palette.tsx` (which format the swatches' class and variable text) are not in the checkout or its git objects, so the data is what `_legacy-colors.ts` holds: name (`neutral-50`), step, hex, rgb, hsl and oklch strings verbatim. One swatch of the source disagrees with itself (`violet-950`: the hex is indigo-950's); it is kept as it is and named in `__tests__/colors.spec.ts`.
- The map's `palette` rows (section and page `colors`) name the 26 palettes; their swatches are in `tailwind-colors.json`. The theme picker's data is `THEME_PICKER` (`packages/shadcn/src/looks.ts`, exported from the package): the 26 Looks with their id, name and group.
