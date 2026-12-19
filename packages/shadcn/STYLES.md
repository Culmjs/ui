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
   - **The reader (wave 2, n4).** It now reads a ternary or a `&&` on one variable as a `when` (`orientation === "horizontal" ? "a" : "b"` gives the slot's `conds`; `slot(name, nth, when)` takes the branch), and `render={render}` passes through (a part drawn by a prop that is the part itself). A part drawn from a prop of the component (`render={<Button />}`, a function child) still throws. Cases are in `reader.spec.ts` (`cond`, `render`, the carousel buttons).
   - **A component new-york-v4 has no file for** (the toast: the pin's new-york-v4 has Sonner only): `PAGES.<block>.nyRules` names the `cn-*` rules the New York page draws, the generator then reads the Base file (`dirFor` falls back to `bases/<flavour>/ui`) and writes a `noNy` note in the page head. Per the wave 2 ruling the New York table is the table of the style `cells.json` shows the component in, commented "no new-york source", with no New York exact spec; the New York page and its `motion.json` stay (`style-motion.spec.ts` reads one per converted block). `--diff` (Base against Radix) is impossible for it: there is no Radix file.
   - **A component whose DOM is a library's** (sonner: `section > ol > li` with its own css, which shadcn's `Toaster` only themes): vendor the library's css unchanged under `gate/reference/vendor/<name>-<version>.css` with its licence and provenance in a header, build the cells with the library's own markup, and `of('sonner').expand('cn-toast')` for the classes shadcn adds. The cell is `position: relative` with the toaster `absolute`, so the shot holds one toast.
   - **A reference page that reads motion** (`motion.json`): the `MOTION` regex now also takes `[transition:...]`, `duration-*`, `ease-*`, `delay-*`, `fade-*`, `zoom-*` and `slide-*`; `answers()` in `style-motion.spec.ts` decides what the kit answers (a toast's 500 ms slide, `transition-opacity` and 150 ms `transition-all` on a button).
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

## A new component, not a conversion (wave 2)

The steps above assume a block that exists in New York. A new component (`shadcn.toast`, `shadcn.sonner`, `shadcn.carousel`) has its three tables from the start and these extra places, which the unit suite names when one is missed:
- `src/blocks/<block>.ts` with `<block>Kit(style)` and `export const <block> = <block>Kit('new-york')`; `src/styles/<block>.ts`; the block in `BLOCKS` and in `inStyle` (`src/index.ts`).
- Lists of every block id: `plugin.spec.ts` and `callers.spec.ts`. Version 1 records in `versions.spec.ts` (`RECORDED`, then `TREES`/`DEFINITIONS` in `style-digests.ts`: re-record, never hand-edit). The weight pins: `PLAIN`, `IDS` and `BLOCK_BYTES` in `weight.spec.ts` (a new block id adds entries; an existing entry never changes).
- A colour literal that is no palette slot (the palette is at core's cap of 32) goes in `palette.ts` as a named constant and in `tokens.spec.ts`'s allowance (sonner's shadow `#0000001a` and description greys).
- The map: `KIT_FOR` and `PREVIEWS` in `scripts/parity/rules.mjs`, `HAVE` in `scripts/parity-have.mts`, then `build-map.mjs` and the pins of `parity.spec.ts` (`NAMES_SHA256` moves because a row's status is in the hash). The README row and the "embeds a shadcn.button lists its gaps" row are hot-file text the controller writes (`readme.spec.ts` fails on them until then).

What core does that a first draft gets wrong, each met on the carousel and the toasts:
- A page holds 16,000 B of css. One distinct button rule is about 600 B: ten Previous/Next buttons that differ only in `hidden` took the carousel to 17,622 B, over the ceiling alone. Draw few distinct rules: `step` the state (it wraps, so hide the button at the end and draw a faded copy with no `on` there) instead of one button per position.
- A `move` or an `inset` in % is at most ±100 of the node's own (or its parent's) box, and a node nests at most 12 deep. A slide of several widths takes `move` and `inset left` on a wrapper and `margin-left` and `inset left` on the grid; a grid takes no `move`.
- `pin: 'bottom'` comes after `max-width` in core's css and overrides it; a toast in the corner is a full-width pinned bar with padding and a card with `place: 'end'`. The browser's own popover rule (`inset: 0; margin: auto`) is why the bar is pinned and not positioned.
- A `popover-manual` layer slides with `transition { opening: true }` on its base and an `open` layer (the `:popover-open` rule): the same transition draws the entering and the leaving, which the motion check proves part-way. A surface refuses a layer (`surface.overlay`): the toasts are site only.
- A node id is 1 to 20 lower-case letters and digits, and a layer's DOM id is `w-<instance>.<node>`.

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
