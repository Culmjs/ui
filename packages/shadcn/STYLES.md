# Converting a block to shadcn styles

For an implementer who has not seen this work. A **converted** block has one source, `<block>Kit(style)`, and one table of numbers per style (New York, Nova, Rhea). Every other block is still New York in every style (`NOT_YET` in `src/index.ts`).

What a converted block has, in every style but New York (`__tests__/styles.spec.ts` checks the files exist):

| piece | where |
| --- | --- |
| reference page | `packages/base/gate/reference/shadcn-<style>/<block>.html`, made by `packages/base/gate/build-style-reference.ts` |
| motion sheet | `packages/base/gate/reference/shadcn-<style>/motion.json` (the generator writes it) |
| table | `src/styles/<block>.ts` (all three styles) |
| builder | `src/blocks/<block>.ts`: `<block>Kit(style)` |
| exact spec | `packages/shadcn/__browser__/exact-<block>.<style>.spec.ts`, a thin call into `exact-style.ts` (a block that opens: `exact-popup.ts`, see the section below) |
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

## A block that has no New York page yet, or that opens (drawer, menubar, navigation menu)

Wave 2 added blocks that had no reference page in any style. What is different:

1. **The New York page is generated too.** A recipe with `newYork: true` writes `reference/shadcn/<block>.html` from `new-york-v4/ui/<block>.tsx` (the generator's `style === 'new-york'` reads that folder; `page(of, head, style)` gets the style name, so a recipe branches on it where New York's markup differs). A recipe may name `flavour: { nova: 'radix', rhea: 'base' }` (the default is base for every style, radix for none): the Radix files of a style are read for Nova where shadcn's docs draw Nova with Radix. A component with no `new-york-v4` file gets a New York table copied from its `cells.json` style, commented "no new-york source".
2. **An open block is two pages**: `<block>.html` (closed) and `<block>-open.html` (static markup with the open attributes: Radix `data-state="open"`, Base UI `data-open`, `aria-expanded="true"`, the popper wrapper's `translate(x, y)` written by hand from the trigger's box). The `-open` page is the one the exact spec opens the kit against. Classes the theme has no keyframes for (`animate-in`, `fade-*`, `zoom-*`, `slide-*`) are `TW_ANIMATE` and carried to the page as they are, the way New York's pages do: the page shows the end state.
3. **The popup is a state panel** until core's anchor and arrow keys are in the pack (menubar, navigation menu): a `position: absolute` column under a `relative` wrapper, `hidden` at rest, shown by `when: [{ state, is: 'on', decl: { hidden: false ... } }]`, opened by a button whose `on` toggles the state. A style whose reference opens with `animate-in` gets `transition: { what: 'all', ms, ease: 'out', opening: true }` and a base `opacity`, `scale` or `move` that the open decl restates; one whose content has `animate-none!` (Nova's and Rhea's menus: `cn-menu-translucent`) gets none, and `answers()` takes every `animate-*`, `fade-*`, `zoom-*`, `slide-*` and `duration-*` class beside an `animate-none!` as answered.
4. **A drawer is a dialog layer** pinned to the bottom edge (`pin: 'bottom'`) with a `move` of 100% in its base and 0 in `open`, and the same `opening` transition: the sheet slides. The exact spec shoots a part that touches the viewport's edge with `edge: true` (the gate stops the clip's padding at the edge, on both pages) and reads the box after the slide with `settle: <ms>` (compare.ts options; additive, other suites do not pass them).
5. **The exact spec of an opening block** is `popupSuite` (`__browser__/exact-popup.ts`: `exact-menubar.ts` and `exact-navigation-menu.ts` give it the parts, `drawerSuite` is the same idea with the sheet's edge). A part is `reference selector, culm selector` joined by a comma (each page matches only its own), clicked open with `click`. A kit button in Nova or Rhea is 2 px smaller than shadcn's (its box is the fill, the 1 px border is a margin: `src/styles/button.ts`), so a part that is a button is compared as the cell that holds it (the stepper, the footer, the closed block's root) and its corner pixels are the pinned gap `bg-clip-padding`, with the same count the button suite pins for that variant (outline at rest: 48/18 in Nova, 104/96 in Rhea). The count of a cell that holds several buttons is the sum of theirs.
6. **Motion proof.** A slide or zoom is proved part-way in `style-opening.spec.ts` (`frozen()` sets the page's clock to a crawl, puts every animation 100 ms in and reads the box): the duration and curve of the running transition are asserted, the offset is compared to the curve's value, the closing is the same the other way, and reduced motion is at once. The backdrop's veil is the colour's alpha times the `::backdrop`'s opacity (core fades the opacity). A chevron that turns on open is a shape in the trigger button (placed `behind`, `from: 'end'`, because core puts a shape in a button behind the label) with `rotate: 180` in a `when` of the state and `transition: { what: 'transform', ms: 300 }`; `answers()` takes `transition` with `duration-300` for it.
7. **Also for an opening block**: `reader.spec.ts` `FILES` (and `NOT_NAMED_BY_SLOT` for parts whose classes are another part's), `motion-inventory.spec.ts` (`KIT`, `DRAWN`), a `popup-blocks.spec.ts` entry, `scripts/gallery.mts` (`OVERLAYS` for a layer; a second look `open` for a state panel, which the gallery draws as it is), `scripts/parity/rules.mjs` (`KIT_FOR` and each preview) and `weight.spec.ts` (`PLAIN`, `IDS`, the block's bytes). A tap-target allow in `src/index.ts` for the trigger buttons that are under 44 px.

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
