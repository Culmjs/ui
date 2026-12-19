# Converting a block to shadcn styles

For an implementer who has not seen this work. A **converted** block has one source, `<block>Kit(style)`, and one table of numbers per style (New York, Nova, Rhea). Every other block is still New York in every style (`NOT_YET` in `src/index.ts`).

What a converted block has, in every style but New York (`__tests__/styles.spec.ts` checks the files exist):

| piece | where |
| --- | --- |
| reference page | `packages/base/gate/reference/shadcn-<style>/<block>.html`, made by `packages/base/gate/build-style-reference.ts` |
| motion sheet | `packages/base/gate/reference/shadcn-<style>/motion.json` (the generator writes it) |
| table | `src/styles/<block>.ts` (all three styles) |
| builder | `src/blocks/<block>.ts`: `<block>Kit(style)` |
| exact spec | `packages/shadcn/__browser__/exact-<block>.<style>.spec.ts`, a thin call into `exact-style.ts` |
| digests | `__tests__/style-digests.ts`: `TREES`, `DEFINITIONS`, `PLUGINS` |
| registration | `inStyle` in `src/index.ts` (the one list; `CONVERTED` is derived from it) |

## Setup (never `npm install`)

The generator needs `tailwind-merge` 3.7.3 and the TypeScript 5.x compiler API; the repo has neither (its TypeScript is 7, with no JavaScript API). Both are in the tree of core's spike:

```sh
# <Culmjs> is the folder that holds the worktrees (ui-shadcn, core, ...)
export SHADCN_SRC=<Culmjs>/ui-shadcn/.superpowers/shadcn-src/pinned   # shadcn-ui/ui at c666d3cf
export TAILWIND_MERGE_DIR=<Culmjs>/core/packages-private/render-compare
```

Without them the generator tests skip and the committed pages are used. Another tailwind-merge version is refused (`TWM_VERSION`).

Browser specs: one file at a time, always through the shared slot (`chrome-slot.sh`), never the whole suite. Unit: `cd packages/shadcn && npm run prepack && UI_KIT_BUILT=1 node --import tsx --test "__tests__/**/*.spec.ts"`; root `npm run typecheck`.

## Steps

1. **Read the New York page first** (`reference/shadcn/<block>.html`): its cells, in order, are the cells of every style. A cell is an element at the page column's own indent (4 spaces). Also read the Base source `apps/v4/registry/bases/base/ui/<block>.tsx` and `registry/styles/style-<style>.css` (`.cn-<block>*` rules).

2. **Reference recipe** (`PAGES` in `build-style-reference.ts`): `PAGES.<block> = { note, page }` where `note` is the head comment's text and `page: (of, head) => html`. `of('card')` reads another component of the same flavour and gives `slot(name, nth?)`, `attrs(name)`, `variant(variant, size)` and `cva(name, { group: value })`. Rules:
   - Write the cells in the New York page's order; the column and the cells are indented as the existing recipes do.
   - A `data-slot` part is read from the source. One the reader cannot read (a part drawn through a `render` prop, a condition in `cn()`, a cva with `compoundVariants`, two parts with one slot that differ) **throws with the file and the slot**. Do not work around it in the recipe: teach the reader, and add the case to `__tests__/reader.spec.ts`. `reader.spec.ts` lists the parts known to be unreadable (`RECORDED_THROWS`).
   - A part that is not a `data-slot` (an icon, a plain `<p>`): write its classes by hand, copied from the source. Hand-copied classes still carry `cn-*` names: `of('x').expand(classes)` replaces them with the style's rule and merges as `cn()` does (the accordion's panel inner div). An element built from two components' classes (a field's label is `Label` plus `cn-field-label`) uses `f.merge(of('label').slot('label'), f.slot('field-label', 0))`. `PAGES` has a loop per name, so `style-reference.spec.ts` picks the new page up on its own.
   - States (open, checked, invalid, disabled): put the attribute the class keys on (`data-state="open"`, `checked`, `aria-invalid="true"`) on the element, as the New York `-open.html` pages do. Cells that need a state are separate cells of the page.
   - `aria-*`, `data-*` and `group-*` classes are carried to the page verbatim, and the page must hold what they key on (`data-size`, a `group/...` ancestor). The kit has to draw each by hand; one core cannot draw is a gap.
   - Run `node --import tsx gate/build-style-reference.ts nova <block>` and `rhea <block>` (writes the page and `motion.json`), then `--diff <block>` (Base against Radix: 0 cells should differ, or say why). The generator refuses a `cn-*` name with no rule and a class with no css.
     - A `cn-*` name with no rule in the style (a hook the CLI reads: `cn-font-heading`, `cn-card-action`, `cn-accordion`, `cn-accordion-trigger-icon`, `cn-native-select-wrapper`, `cn-field-orientation-*`; nova has no `cn-accordion` and rhea does) goes in `HOOKS` (`build-style-reference.ts`), with the reason beside it. The generator drops it from the page. Add a name only after you read the style CSS and found no rule for it.
     - A class with no css that is a keyframe animation (`animate-accordion-*`) needs its `--animate-*` and `@keyframes` in the theme: `themeOf` writes them for Nova and Rhea (`ACCORDION_CSS`), so a new keyframe class is added there, and the theme tests then want the regenerated `theme.css` of both. The pages are static, but a theme that defines the keyframe makes the reference **play it at load** (the first shot is then mid-slide, in light only): switch the class off on the reference in the suite (`still()` in `accordionSuite`: `animation: none`), as New York's theme has no rule and never plays. Otherwise record a gap.
     - The motion check (step 11) answers `animate-accordion-down` and `animate-accordion-up` with `transition.opening` on the node, as `src/blocks/accordion.ts` does. Another keyframe class needs its own answer in `answers()` and a browser check.
   - Add the page to the "Reference pages of nova and rhea" list of `SOURCE.md`, and to `__tests__/style-reference.spec.ts`'s component list.

3. **The table** (`src/styles/<block>.ts`). A type whose values are all required, and **union types for the keys**: `type ButtonVariant = ...` with `Record<ButtonVariant, Layers>`. Export the union and its array (`BUTTON_VARIANTS`) and build the selects from the array, so a style missing a key fails `tsc` and the selects keep one order. The New York table is the old code, verbatim; then one table per style, every number one of the style's Tailwind classes (read them from the generated page, not from memory). For a `dark:` class beside a state class use core's `darkHover` / `darkFocus` layers.

4. **The builder** (`<block>Kit(style)`). It reads `table[style]`, never the style's name. Where a style changes the tree and not only a number, the **table** says so and the builder branches on the table: the card's `padOn: 'card' | 'parts'` and `footer: 'plain' | 'band'`. **The tree rule:** node ids and setting paths are the same in every style, so a setting made in one style is the same setting in another (`styles.spec.ts`, "has New York's node ids and setting paths"). New York must come out byte-identical: its entries in `style-digests.ts` (`PLUGINS['new-york']`, `DEFINITIONS['new-york']`) and in `versions.spec.ts` must not move.

5. **Embedding.** A block that draws a button takes the style's, `const { styleOf, buttonStyle } = buttonKit(style)` as `cardKit` does, never the module-level `styleOf` (New York's). A block that draws another converted block calls `<block>Kit(style)`. The blocks that still embed New York's button in Nova and Rhea are pinned in `styles.spec.ts` (`EMBED_NEW_YORK`, gap `embedded-button-style`): a converted block must not be on it.

6. **Colours.** A style adds none (core caps a plug-in at 32): it renames colours no block reads. `src/styles/palette.ts` is the themes lane's file; put the colour you need and its values per base in your report.

7. **Register** the block in `inStyle` (`src/index.ts`). `CONVERTED` and `NOT_YET` follow.

8. **The exact spec.** (A suite whose block has a cell for the control and another for the whole thing, as `fieldSuite` does, lists both: `controlSuite` puts one control per page position, so the page has as many children as the reference.) A thin `exact-<block>.<style>.spec.ts` calling a suite in `exact-style.ts` (copy `buttonSuite` or `cardSuite`: the kit's page in the style against the reference page, 1280/834/390, light and dark, MAX_OVER 10). Run it alone through the slot. A cell over 10: look at the pixels before calling it a gap. A real gap is **pinned, never dropped**: `gap: pinsOf({ <variant>: { <state>: { light, dark } } })` (`gap(variant, cell)` returns the pinned count or `undefined`) with the counts measured now (`CULM_PINS=1` prints `PIN <label> <state> <scheme> <width> <over>`; take the largest over the three widths, which leaves the narrower widths loose: a pin of 2616 at 1280 px lets 390 px regress from 836). A cell fails above `max(MAX_OVER, pin + 10)`. **A pin comes from one run, so run the file 3 times, pin the largest, and if a cell differs between runs find out why before pinning (screenshot both pages, diff the pixels with PIL): a cell that varies is a cause to find (a text caret, an animation still running, a transition), never a number to absorb. `exact-style.ts` already removes the caret and the browser outline from both pages.** If the cause is the reference page's own rasterisation (as `exact-input.rhea.spec.ts` records, a cell that differs between loads of the same page), pin it with the cause in a comment. A pinned cell counts as todo-plus-pin in your report, not as a pass; lower a pin when the gap narrows. Each gap also has its `test.todo('gap <name> ...')`.

9. **Digests** (`__tests__/style-digests.ts`; `node --import tsx __tests__/style-digests.ts` prints `DEFINITIONS` and `PLUGINS`). `TREES[style][id][version]`: the tree digest per version, shared version, **add an entry, never edit one**. The version is shared by all styles: if any style's inserted tree changed, bump it once and add a README Migration line. `DEFINITIONS` (the whole block: looks, settings, guide) and `PLUGINS` (the whole plug-in) change with any edit; New York's moves only with a block version bump and a Migration line, or, when only the Looks list grows and the Looks it already had are unchanged (`looks.spec.ts` pins the old five), with a Migration line and no bump.

10. **Settings read back.** `style-settings.spec.ts` sets every setting of every converted block in every style and reads it back, so a `choose` whose options are the style's own must round-trip. It skips a `switch` written as a `choose` (a choose reads its key back as a string): for those add the on, off and one-on-one-off checks as `style-controls.spec.ts` does for `disabled` and `invalid`. A site that changes style re-inserts its blocks (README, Styles).

11. **Motion.** `style-motion.spec.ts` reads `motion.json` and fails when a motion class of a cell (`transition-*`, `duration-*`, `ease-*`, `animate-*`, `data-[state=open]:animate-in`, `fade-*`, `zoom-*`) is not answered by the block's trees in that style. Add the answer to `answers()` (a class it does not know is a failure) or name the class in `GAPS` with a gap. The browser side (does it move, how long) is `motion-inventory.spec.ts` and `opening.spec.ts` for New York and **`style-opening.spec.ts` for Nova and Rhea: a block whose motion differs from New York's adds its part-way check there** (the slide and the chevron turn of the accordion, the text controls' transition and what it covers). Assert the duration and the easing as well as a part-way value, or a 1 s slide passes.

12. **A gap lives in four places:** a `test.todo` (named `gap <name> ...`), a bullet in `SOURCE.md` Gaps, a README mark (the Gaps list and the block's status row), a bullet in the stable plan. The README and `SOURCE.md` are hot files: put their text in your report.

## Blocks that are a part of a shadcn component, or that have nothing to change (W2 s3)

- **A kit block that is a part of one shadcn file** (`shadcn.field-text` and `shadcn.field-separator` are parts of `field.tsx`): the page is named after the block (`field-text.html`, the name `styles.spec.ts` looks for) and its `PAGES` entry says `source: 'field'`, so the head comment names the file it reads. Its cells are what the part's margin reads from its siblings, not the part alone (the legend's `mb` shows only with something under it, `nth-last-2:-mt-1` only with a sibling after it): a cell is a `flex flex-col` wrapper.
- **New York needs the page too.** `style-motion.spec.ts` reads `shadcn/motion.json` for every converted block, and the generator writes an entry for a `PAGES` component only when `reference/shadcn/<name>.html` exists. A part with no New York page of its own gets one, copied from the New York page that holds it (`field-text.html` and `field-separator.html` from `field-parts.html`'s class strings), so New York runs the same suite (`exact-field-text.spec.ts`): that is also what shows the cells are built right before Nova and Rhea are compared.
- **The reference is what shadcn's site draws, and the generated page models `cn()`.** They agree except where a style rule writes a `leading-*` before a text size in one `@apply`: tailwind-merge lets the later `text-sm` drop `leading-snug`, but the site applies the rule as css, where `leading-snug` wins (text-sm's own line height defers to `--tw-leading`). The site wins: `siteOrder()` in `build-style-reference.ts` moves such a `leading-*` last so the merge keeps it. Today only `.cn-field-title` (Nova, Rhea) matches; when you read a number off a generated page and it disagrees with the rule's css, compile the rule with Tailwind before trusting either.
- **A part whose parent is a block that is not converted yet** (a title and a separator sit in `shadcn.field-layout`'s group, still New York's 28 px gap): the spec builds its own `column` with the style's gap (`fieldSeparatorSuite`'s `groupGap`) instead of using the block, or the cell would measure the other block's gap. Say so in the spec's comment.
- **A component with no style difference** (the table is the same classes in New York, Nova and Rhea): it is still converted all the way (table file of equal numbers, `<block>Kit(style)`, a page per style, an exact spec per style, digests), because `CONVERTED` is one list for Nova and Rhea. Do the work once: `{ ...newYork }` per style with the comment saying which css rules were read.
- **A block that is not a `ui` component** (`typography`: shadcn's examples live only in `new-york-v4/examples/typography-*.tsx` and `registry/__index__.tsx` lists them under `new-york-v4` alone; the docs of every flavour preview those same files under `base-nova`; no `cn-*` name, no `font-heading`): the map shows its 13 examples in Nova, so it is converted like the rest, in the cheapest honest form. `PAGES.<page>` entries with a `from` line copy New York's page into Nova's and Rhea's directories (the generator says so in the head comment), `typographyKit(style)` returns New York's block (no table: no number varies; the kit takes the style only so `inStyle` has one shape), and `typographySuite(style)` runs the New York cells against the copies. Leaving it in `NOT_YET` would keep its rows in `HAVE_OTHER_STYLE` and the gallery would caption each "Not built in Nova yet".
- **A look with no setting by design** (the field separator's plain line): `style-settings.spec.ts` lists it in `NO_SETTINGS`, and asserts it still reads none.
- **`exact-style.ts` is shared by every lane**: append your suites at the end; a `refPage('new-york', name)` reads `reference/shadcn/` (the New York directory has no `-new-york` suffix).
- **A transition the block shares with New York is still a motion check in Nova and Rhea.** `style-opening-table.spec.ts` shows the shape for a hover fill: the computed `transition-property`, `-duration` and `-timing-function` of the element, then the animation's own `getTiming()` (duration and easing), then the fill read 75 ms in (the page's clock crawling, every animation paused at 75 ms) against the rest and end fills.

## Check before you hand over

- Root **`npm run typecheck`**: clean. It runs tsc at the root and in each workspace; the root `tsc --noEmit` alone reads only `scripts`, never `__tests__` or `__browser__`, and misses an unused import there.
- `cd packages/shadcn && npm run prepack`: it emits the declarations, which `tsc --noEmit` does not (a kit function returning an inferred type that names a non-exported one fails with TS2883: give every exported `<block>Kit` an explicit return type).
- Unit, shadcn: 0 fail. Unit, base: run it **with `SHADCN_SRC` and `TAILWIND_MERGE_DIR` set** (Setup) and report `skipped 0`. Without them 84 of the 96 base tests skip and still count as "0 fail", and the reader's refusals, the guard against reading the wrong cva or class, are not run. The controller reruns it at merge. Browser: each touched file, alone, through the slot; report the counts as provisional.
- Name `style-controls.spec.ts` and `style-opening.spec.ts` (or their counterparts for your block family) in the report as the checks of settings and motion.
- A place for a **deliberate departure** (the kit does more than shadcn on purpose, such as the accordion chevron turning where Base swaps two icons, or Rhea's trigger keeping the browser focus outline where shadcn has none): a `note` `test.todo` in the spec and a "deliberate difference" line in the README beside the avatar badge's. It is not a gap: nothing is missing.
- A group of blocks that share one look (the text controls, `controlKit`) is one shared kit plus a kit per block; keep New York's old module-level exports as `kit('new-york')` (`text-control.ts`, `field.ts`) so unconverted blocks that embed them keep compiling and keep New York's tree. An embedder that still draws New York's version in Nova and Rhea gets a pinned list and a guard test (`EMBED_NEW_YORK` in `styles.spec.ts`, `EMBED_NEW_YORK_CONTROL` and `_GROUP` in `style-controls.spec.ts`).
- The report lists each pinned cell with its count, each gap with its four places, each reader throw you met.

## Merging into parity

- `__tests__/style-digests.ts`: **never hand-merge `PLUGINS`**. Take either side to clear the conflict, then `node --import tsx __tests__/style-digests.ts` and paste its `PLUGINS` (and `DEFINITIONS` and `TREES` if they moved). Every lane conflicts on this line.
- `names.json` goes stale when a block converts: rerun `SHADCN_SRC=$S/pinned SHADCN_APP=$S/app-files node --import tsx scripts/parity/build-map.mjs` (`S=ui-shadcn/.superpowers/shadcn-src`; `npm run prepack` first), read `git diff packages/shadcn/parity/names.json` (only `builtIn` lists should move; `NAMES_SHA256` should not), and move `HAVE_MATCHING` and `HAVE_OTHER_STYLE` in `parity.spec.ts` to what it gives. `parity.spec.ts` fails on a stale map.
- `parity-site.spec.ts` (unit and browser) names a block that is still New York's in every style (`alert` today). When it converts, move the example to a block still in `NOT_YET`.
- The README Styles paragraph lists the converted blocks: update it. Frames that mix a converted block with an unconverted one are captioned "Built in Nova" (the `shortcut:` in `styles-built.mjs`): look at the field and form pages by eye after a merge.

# Themes (Looks)

A theme is a Look, not a style: it changes colours only, in every style (Nova and Rhea carry the same 26 Looks, with their three renamed colours per Look in `src/styles/theme-extra.ts`). `scripts/parity/README.md` says how the data is made.

| piece | where |
| --- | --- |
| the Look and its values | `src/looks.ts` (26 Looks, `THEME_PICKER`), `src/palette.ts` (VALUES: neutral, stone, zinc, gray, slate), `src/theme-values.ts` (the other 21, generated) |
| reference page | `packages/base/gate/reference/shadcn-themes/cells.html` (a button, a badge, a card and an input, the same for every theme) under `<name>.theme.css` (shadcn's values for the theme) |
| exact spec | `__browser__/exact-theme.<name>.spec.ts`, a thin call into `exact-theme.ts`: the kit's page under `shadcn-<name>` against the reference page, 1280/834/390, light and dark, MAX_OVER 10 |
| unit | `__tests__/looks.spec.ts` (the five original Looks from SOURCE.md), `__tests__/themes.spec.ts` (all 26 from the theme.css files) |

A gap in a theme is pinned the way a style's is: `themeSuite(name, { gap: { 'button-default': { hover: { light: n, dark: n } } } })`, `CULM_PINS=1` prints the counts.
