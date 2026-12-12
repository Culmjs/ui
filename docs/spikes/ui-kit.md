# Spike record: Culm UI kit (`@culmjs/ui`), Phase 0

Date: 2026-12-12. Branch `ui-kit-spike` of the standalone repo `Culmjs/ui`, against the published `@culmjs/core`, `@culmjs/tools` and `@culmjs/surface` `0.0.1-beta.6`.
Plan: `docs/superpowers/plans/2026-12-12-culm-ui-kit.md` in the docs repo. Sources: the reports of Tasks 0.1 to 0.5 and the measurements of Task 0.6.

Each fact is tagged **[measured]** (a test or script produced it, named in the row) or **[inferred]** (read from source or reasoned, not run).

## Go or no-go

**Conditional go, for the site tier only.** The kit works end to end on a folder site and over `culm mcp --full`. Tokens need no core change. CSS per block is small.

"Site tier only" means the go does not extend to the surface claim. In a surface, `insertBlock` and `setBlockSetting` work and the look tokens arrive (measured). Use there should still be planned for the look, not for fewer output tokens (item 2), and the surface tier of six of the v1 blocks is unchecked.

Three findings stand against the plan's goal, and a fourth ruling follows from the `&` refusal (below the list). The owner must rule on all four before Phase 1:

1. **The default `culm mcp` profile cannot reach a plug-in block** [measured, 0.5]. It has no `catalogue` and no `apply`. `write` refuses `insertBlock` ("Use insert, update, move, remove, theme, addPage, removePage or setPage."). An agent reaches the kit only with `--full`. Fixing this is a change in `@culmjs/tools`. The plan's rule allows no core change, so this needs a ruling.
   - **If the owner refuses the tools change,** the kit is for folder sites, `culm mcp --full` and surfaces only. The plan's goal line ("an agent over `culm mcp` ... used with one `insertBlock`") must then be rewritten to say `--full`, and the docs must tell users to start `culm mcp --full` to use the kit.
   - Without the change, "an agent over `culm mcp` uses one `insertBlock`" is false for the default setup.
2. **In a surface, the kit always costs more lines, and more characters than the plain outline spelling** [measured, 0.5]. A card with a title, a description and a button:
   - **Kit:** 5 to 6 JSON lines (397 to 428 chars), or 5 lines and 252 chars in outline spelling (JSON insert lines plus `%` settings).
   - **Plain:** 1 JSON `add` line (284 chars bare, 570 styled like the kit), or 4 outline lines (47 chars bare, 187 styled; measured in exploration in 0.5, not pinned in a test).
   - **Lines:** the kit is never cheaper: 5 to 6 against 1 in JSON, or 4 in outline.
   - **Characters, against plain JSON `add`:** the kit wins in some spellings. Against the bare card it wins only in outline (252 against 284). Against the styled card it wins in every spelling (252 to 428 against 570).
   - **Characters, against the plain outline spelling:** the kit always loses (47 bare, 187 styled, against the kit's 252 at best).
   - Marking the card's texts `sample: true` is already measured. It still takes 5 lines and 397 chars: more lines than any plain spelling, and more characters than the bare JSON `add` and both plain outlines.
   - In a surface the kit buys the look, not fewer tokens. The plan's premise for D6 assumed the opposite.
3. **The example pages already sit at the CSS ceiling.**
   - [measured, 0.6] The 136 example pages, compiled with `compilePage` on beta.6, have a median of 15,380 B of CSS, and 58 are over 16,000.
   - [measured, survey script] 32 of the 33 folder sites raise `limits.css`. The values, 18,000 to 48,000, come from a grep of their `culm.json`.
   - [measured, cross-check] For `boreal-carbon` home, the beta.5 build's `culm-manifest.json` counts 15,950 B where `compilePage` gives 13,841. So these figures are, if anything, lower than what the build counts against the limit.
   - These pages are feature stress-tests (see the survey), not typical sites.
   - The kit's blocks are small, but they land on pages with little or no room left under the default. That holds unless a block replaces CSS the page would otherwise write, which is not measured.

The outline `&` line refusing dotted ids can be fixed inside the kit by renaming `ui.card` to `ui-card` [measured, 0.6]. A test-local copy of the card under the id `ui-card` is accepted by the declaration check. `&ui-card.c1 plain` places it through the outline spelling, and `%c1 title=Plan` sets it (`callers.spec.ts`, last test). So that finding is **a non-blocker only if the owner accepts the rename under D2**. This is the fourth ruling.
- The plan's D2 says "block ids prefixed `ui.`".
- The alternative is to let core's `&` pattern (`[a-z][a-z0-9-]*`) accept a dot, which is a core change and needs its own ruling.
- Until D2 is ruled on, the v1 list below keeps the `ui.` ids.

## The five unknowns

| # | Question | Answer | Source |
|---|---|---|---|
| 0 | How a dialog and a popover are authored; whether a block id may hold a dot; whether a `declarative` plug-in may carry `islands` | **Dialog:** a container (`box`, `column`, `row`, `free`) with `props.layer: 'dialog'` compiles to `<dialog>`. A `button` with `props: { command: 'show-modal', opens: '<id>' }` opens it, and `command: 'close'` closes it. A click trigger `{ open: '<id>' }` compiles to the same native command (read from source in 0.4, `compile/elementsBase.ts` `nativeCommand`; not measured). There is no `dialog` kind. `insertBlock` retargets `opens` to the inserted ids. No script is ours. **Popover:** `layer: 'popover-auto'` exists, but no popover block was built or tested. **Dotted id:** accepted by `checkDeclaration`, `registry.use`, `insertBlock`, `catalogue` and `describeSurface`. The outline `&` line refuses it: `INVALID_OPERATION`, path `line`, "This is not an outline line: a block line is &block.id look ^place." **Islands on a declarative plug-in:** not answered; the plan defers it to Phase 6. | measured: 0.2 (dotted id), 0.4 (dialog), 0.5 (`&`) |
| 1 | What validation does when a tree names a site style the site lacks | One problem per missing style per node: `{"code":"INVALID_NODE","message":"Its style.base uses a colour style \"card\" the site does not have.","nodeId":"x","path":"style.base"}`. `insertBlock` does not check; `validateSite` and `compilePage` do (`compilePage` returns `ok:false`). | measured: 0.3, `card.spec.ts` |
| 2 | Do the kit's tokens reach a surface | **Look tokens: yes.** The surface patch CSS carries `--s-brand/ink/bg` light and dark, and the radius. In Chrome the card follows light and dark: bg `rgb(255,255,255)` → `rgb(22,21,27)`. No site style is needed. The scheme follows the host page's OS setting (`dark: 'auto'`). **Named styles in a surface:** not tested, and whether `createSurface` takes them was not read. With route (a) chosen, it is not needed. | measured: 0.5, `__browser__/kit.spec.ts` |
| 3 | Catalogue cost per block; does `describeSurface` list every block | `catalogue blocks` reply: 81 chars with no kit, 331 with the three blocks (+250). Per row: `ui.button` 78, `ui.card` 89, `ui.dialog` 81. The rows carry no `guide` because the blocks have none, and Task 4.1 adds up to 500 chars each: unmeasured. The `id=<block>` detail reply was not measured. `describeSurface` lists only `profile.blocks`: 3,005 chars with none, +79 (button), +81 (card), +166 (both). It never prints a block's inner ids (`c1.content`, `c1.body`), so a model cannot target them from that text. | measured: 0.5, `callers.spec.ts` |
| 4 | Variant mechanics | `choose` writes and clears any path: state layers (`$root.style.hover.bg`), objects (`border`), arrays (`padding`). Read-back works for every option, default included. **Defects:** a hand edit of a written value reads back as the setting's `default`, not "none" (`choose` falls back to `action.default`), so a caller cannot tell default from hand-edited. A variant that writes a subset of another's paths needs `remove` for the extras, or a hand-edited `outline` reads as `ghost`. `show` has no read-back (measured). A `switch` (boolean `false`) cannot drive it: read from source in 0.3 (`actions.ts`), not tested. | measured: 0.2, 0.3, except where marked read from source |
| 5 | CSS weight | See next section. | measured: 0.6, `weight.spec.ts` |

## Cost per block

### CSS bytes per page [measured, `__tests__/weight.spec.ts`]

Superseded by Phase 1: the default hover is now ink at 0.9 opacity (no `deep`); re-run `__tests__/weight.spec.ts` for current sizes.

Method: the same as `card.spec.ts`. Use `compilePage(site, 'home', { registry })` on `emptySite('Ada', plain look)` with the blocks as children of the page root, and take `css.length`. The CSS is ASCII, so length equals bytes. Re-measured after the 0.5 button padding change. The test asserts each page is under 16,000 B.

| Page | CSS bytes | Over empty | Share of 16,000 |
|---|---|---|---|
| empty page | 2,430 | — | 15.2% |
| `ui.button` (default, md) | 3,027 | +597 | 18.9% |
| `ui.card` plain | 2,828 | +398 | 17.7% |
| `ui.card` with-footer | 2,828 | +398 | 17.7% |
| `ui.dialog` | 3,996 | +1,566 | 25.0% |
| button + card + dialog | 4,609 | +2,179 | 28.8% |
| 5 identical buttons | 3,027 | +597 | 18.9% |
| 5 buttons, one per variant | 4,416 | +1,986 | 27.6% |
| 15 buttons, 5 variants × 3 sizes | 7,879 | +5,449 | 49.2% |
| all three + the 15 buttons | 9,461 | +7,031 | 59.1% |

What the numbers say:
- Cost grows with **distinct style combinations**, not with instances. Five identical buttons cost the same as one. Each further variant adds about 347 B ((1,986 − 597) / 4). The full 15-combination button set is +5,449 B, nine times one button.
- The three blocks together cost 85% of the sum of their parts (2,179 of 2,561), so shared rules are paid once.
- **[inferred] The page holding every v1 component.** It cannot be built yet. The v1 list below has 25 blocks. At the spike's average of 854 B per block, with 85% sharing: 25 × 854 × 0.85 ≈ 18,150 + 2,430 ≈ **20,600 B, over 16,000**. At a card-like 400 B each: about 10,900 B, under. Showing each block's variants adds more (the button's alone is +5,449). Expect the kitchen-sink page of Task 5.2 to need per-group pages or a raised `limits.css`.
- **[measured, survey script] Where the example pages stand.** The 136 example pages, by `compilePage` in UTF-8 bytes: min 9,354, median 15,380, max 30,056. 123 are over 12,000, 98 over 14,000 and 58 over 16,000. The script also counts 32 of 33 sites that raise `limits.css` (132 of the 136 pages).
  - The build may count more: for `boreal-carbon` home, the beta.5 manifest says 15,950 against 13,841 here.
  - A 600 to 1,600 B block is small, but most of these pages have little or no room for it under the default.

### Catalogue characters [measured, 0.5]
78 (button), 89 (card) and 81 (dialog) chars per `catalogue blocks` row, with no `guide`.

[inferred] 25 blocks at about 83 chars each come to about 2,080 chars. Core's five list replies stand at 9,273 of 11,500 on core's fixture registry: 2,227 of headroom. That registry is not the kit's, so the sum is only indicative. The kit without guides roughly fills that headroom. With guides in the rows (up to 500 chars each) it goes far past. The Task 4.2 decision on grouping is likely to be needed.

### Surface lines [measured, 0.5]

| Spelling | Lines | Chars | Shows |
|---|---|---|---|
| Kit, card as written in 0.3 | 5 | 397 | Plan, Pick one, **Card content** (sample text left) |
| Kit + `remove c1.body` | 6 | 428 | Plan, Pick one, Choose |
| Kit, outline spelling (JSON insert lines + `%` settings) | 5 | 252 | Plan, Pick one, Card content, Choose |
| Kit, card with `sample: true` texts | 5 | 397 | Plan, Pick one, Choose |
| Plain `add`, one nested line, bare | 1 | 284 | same |
| Plain `add`, one nested line, styled like the kit | 1 | 570 | same |
| Plain, outline spelling, styled (exploration) | 4 | 187 | same |

## Chosen token route

**Route (a), look tokens only** (`bg`, `ink`, `muted`, `line`, `brand`, `on-accent`, `deep`, `accentSoft`) [measured, 0.3].

| Route | Validates on a blank site | Dark mode | Spike card CSS | Over empty |
|---|---|---|---|---|
| a, look tokens | yes | yes, with no rule of its own | 2,683 | +253 |
| b, `tokens` named styles | no (`INVALID_NODE`); yes after the batch | yes (every token has `darkValue`) | 2,979 | +549 |
| c, literal `#rrggbb` | yes | no; yes with a `dark` layer on every coloured node | 2,667 / 2,946 | +237 / +516 |

Route (a) needs no setup, works in a surface and is the smallest of the dark-correct routes. Its gaps:
- The card is the page colour, as in shadcn's default.
- There is **no danger and no ring token**. `ui.button` `destructive` uses literals `#dc2626`, `#ffffff` and `#b91c1c` with no `dark` layer, so it does not follow dark mode [measured, 0.2].

This differs from the plan's D3 recommendation, which was route (b).

## Block defects found and not fixed in Phase 0

The controller ruled them out of scope for Phase 0, because fixing them would invalidate the measurements. They are for Phase 2.

| Block | Defect | Source |
|---|---|---|
| `ui.button` | `stretched-button`: the block sets no `align`, so in a column it fills the width (1,248 px on desktop for an 11-char label). "0 findings" held only after the fixture was laid out in a row. | measured, 0.5 `culm check` |
| `ui.button` | A hand edit of a variant's value reads back as `"default"`, not as custom or none. | measured, 0.2 |
| `ui.button` | `destructive` uses literal colours with no dark layer. | measured, 0.2 |
| `ui.button` | `sm` (13 px text, 6 px padding) very likely fails `tap-target` on a phone. md passed only after padding 8 → 10. | inferred, 0.5 |
| `ui.dialog` | Its trigger and close buttons keep padding `[8,16,8,16]` at 14 px (`dialog.ts:21`). Those are the values that measured 40 px on `ui.button` in 0.5, which is a `tap-target` failure on a phone. The md fix was not carried over. | inferred from source and the 0.5 button measurement; the dialog itself was not measured by `culm check` |
| `ui.card` | Its texts are not marked `props.sample: true`, so a surface draws "Card title", "Card description" and "Card content" untouched, and no setting reaches the body. | measured, 0.5 |
| `ui.card` | `showFooter` is offered on the `plain` look, where it does nothing, and it never reads back. | measured, 0.3 |

## Hazards

1. **`tokens` replaces a site's whole colour list** [measured, 0.3]. `setSiteStyles` replaces arrays and does not merge them. Applied to a site that has colours, it deletes them. Core's own guide warns that this "breaks header and footer". It must be merged by hand, or not shipped as a batch.
2. **Invoker commands have no script fallback** [measured, 0.4; browser support inferred]. The dialog opens through native `commandfor`/`command="show-modal"` (Chrome 135+). Core emits a fallback for popovers only. In a browser without invoker commands, the trigger does nothing. Safari and Firefox were not checked.
3. **The default `culm mcp` profile cannot reach blocks** [measured, 0.5]. See the go/no-go section.
4. **The outline `&` line refuses dotted ids** [measured, 0.5]. `describeSurface` teaches `&` for blocks, so a model that follows it hits the refusal. A JSON `insertBlock` line in an outline stream works.
5. **`describeSurface` never prints a block's inner ids** [measured, 0.5], so settings-less parts (the card body) cannot be reached from that text alone.
6. Compiled dialog ids contain a dot (`w-d1.panel`). They work, but a CSS selector on them needs escaping [measured, 0.4].
7. A block root id must be 1 to 20 lowercase letters and digits, with no hyphen. Site colour ids must be lowercase letters, digits or hyphens, so `mutedInk` is refused [measured, 0.3 and 0.4].

## Survey of the examples [measured, `scripts/ui-survey.ts`]

Run with `node --import tsx scripts/ui-survey.ts` (reads `../examples`, read on 2026-12-12; that folder is not a git repo, so there is no commit to pin).
- **42 example folders, as the brief says.** 33 are folder sites with `site.json` and `pages/*.json`: 24 core sites and 9 `@culmjs/webmcp` apps. 9 are `@culmjs/surface` apps with no JSON tree: alder-wealth-surface, atelier-concierge, atelier-mcp-checkout, culm-surface-workbench, forma-studio, polyglot-tutor-surface, query-lens-surface, sprint-board-surface and triage-canvas. Their trees are built in JavaScript.
- Each site was read through `openProject` from `@culmjs/tools`, which parses the JSONC files and assembles the header, footer and pages. All 33 loaded. 9,028 nodes walked.
- **Default names excluded.** The loader gives an unnamed node its kind's label ("Text", "Stack", "Side by side"...). 3,223 nodes have no name or only that label, and they are left out of the name counts. (In the raw files "Text" appears 151 times; the loaded tree has 1,842.)
- **Bias.** The examples are a feature stress-test for beta.5 (the README calls them a "Stress-Test Showcase" and lists the "features exercised" per site), not organic sites. Several features appear in all 33: field `select` and `date`, `filter`, `more` (exactly one per site).
  - [inferred] No shared build brief was found in the README or the beta.5 audit. Still, that uniformity more likely reflects what the examples were asked to exercise than demand.
  - Read the counts as "what these Culm sites hold", not as market share.
  - The three additions below (`filter-bar`, `load-more`, `code`) rest most on these uniform features, so they are the entries most exposed to this bias.
- **Coverage.** The surface-safe tier rests on folder sites. For the 9 surface apps, a crude count of `kind:` literals in their `.mjs`/`.js` files: text 9 apps/180, button 9/62, **field 9/49, form 8/32**, column 7/66, row 7/56, list 7/14, box 5/52, grid 5/12, details 3/3, divider 1/1. Forms and buttons dominate there too. This is a crude, labelled grep, not a tree walk.

### Kinds and signals (33 sites; examples using / count)
- Kinds: text 33/3,736; column 33/1,885; **button 33/790**; row 33/704; grid 33/305; **field 33/273**; list 33/75; menu 33/71; **form 33/57**; shape 30/208; box 28/156; **details 24/61**; **table 14/15** (rows 93, cells 499); island 14/19; divider 10/12; image 6/24; icon 3/10; embed 3/7; instance 2/26.
- Field inputs: select 33/46, date 33/36, email 31/49, text 30/56, radio 28/29, checkbox 28/29, number 19/26.
- Triggers: click→filter 33/186, click→more 33/33, click→scheme 32/49, click→copy 28/66, click→turn (pager) 23/58, scroll→progress 13/14, click→open/close 9.
- Layers: dialog 10/13, popover-auto 4/5. Declared state: on-off 9/25; with a value list (tab-like) 10/23.
- Style signals: bordered rounded column or box (card-like) 29/535; text with bg and radius (badge-like) 19/79; node with shadow 16/126.

### Component words in authored names (whole word, plural allowed; examples using / nodes)
header 33/229, footer 33/177, filter 32/174, card 31/248, hero 31/225, form 31/131, list 28/46, toggle 22/40, cta 21/43, metric 20/60, code 19/58, progress 14/24, tag 13/39, table 13/33, badge 12/21, banner 11/28, tier 10/59, modal 10/38, price 9/34, notice 8/8, faq 7/35, accordion 7/10, step 7/8, dialog 6/11, quote 5/21, kpi 4/21, popover 4/7, callout 4/7, timeline 4/5, pagination 4/4, tab 3/16, sheet 3/14, stat 3/10, alert 2/19, dropdown 2/7, switch 2/3, divider 1/1. **Zero:** avatar, breadcrumb, tooltip, toast, skeleton, empty.

The word list is hand-picked. As a check, the free word count over all authored names (top of 60) is: header, footer, bar, card, hero, filter, form, copy, brand, actions, section, name, controls, more, list, load, primary, band, diagram, navigation, date, email, heading, title, container, all, submit, home, note, button, toggle, menu, scheme... It surfaces nothing the component words missed, apart from "brand lockup" and "diagram" (diagram is a `shape`, outside the kit).

### The 30 most common hand-built patterns

Shapes are subtrees of 2 to 16 nodes, reduced to their kinds (ids, names, text, props and style dropped), ranked by examples using. A node and its parent are both counted, so nested shapes count twice. The **pattern** column is my reading of the commonest authored names [inferred]; the counts are measured.

| # | Examples | Count | Shape | Pattern (inferred) |
|---|---|---|---|---|
| 1 | 33 | 319 | `column(text,text)` | title + line (brand title, stat, heading pair) |
| 2 | 33 | 92 | `row(button,button)` | button group ("Hero Actions") |
| 3 | 32 | 239 | `column(text,text,text)` | eyebrow + title + body (card body) |
| 4 | 30 | 135 | `row(text,text)` | label/value pair, footer bottom bar |
| 5 | 25 | 36 | `row(button)` | load-more row |
| 6 | 24 | 24 | `row(column(text,text),menu)` | footer bar: brand + menu |
| 7 | 22 | 24 | `row(button×5)` | filter bar |
| 8 | 21 | 48 | `column(text×4)` | card body (pass card) |
| 9 | 19 | 28 | `row(column(text,text),button)` | section header with action |
| 10 | 17 | 51 | `details(text)` | accordion / FAQ item |
| 11 | 17 | 17 | `row(menu,button)` | header nav + scheme toggle |
| 12 | 16 | 39 | `row(text,button)` | header with action |
| 13 | 16 | 16 | `column(row(column(text,text),menu))` | footer |
| 14 | 15 | 20 | `grid(column(text,text)×3)` | stat grid ("Season stats", "Metrics") |
| 15 | 14 | 499 | `table-cell(text)` | table |
| 16 | 14 | 48 | `box(text)` | alert / banner ("Error Banner") |
| 17 | 14 | 18 | `form(field×4,button)` | form |
| 18 | 14 | 17 | `row(shape,column(text,text))` | brand lockup |
| 19 | 13 | 16 | `row(button×4)` | filter bar |
| 20 | 12 | 22 | `column(text,text,button)` | card with action |
| 21 | 12 | 20 | `row(button×3)` | button group |
| 22 | 12 | 16 | `grid(column(text,text,text)×3)` | card / stat grid |
| 23 | 11 | 18 | `grid(field,field)` | form row (two fields) |
| 24 | 11 | 13 | `row(column(text,text),row(button,button))` | section header with pager |
| 25 | 11 | 11 | `row(shape,text)` | brand lockup |
| 26 | 10 | 19 | `column(column(text,text,text))` | intro block |
| 27 | 10 | 12 | `box(box)` | progress bar ("Reading Progress Track") |
| 28 | 9 | 17 | `column(text,shape)` | figure card (diagram) |
| 29 | 9 | 16 | `column(shape,text)` | figure card (diagram) |
| 30 | 9 | 14 | `column(text,text,text,button)` | card with action |

### v1 list: the plan's against the survey's

The survey replaces the plan's list where they differ. Evidence is examples using, of 33.

| Plan (Phase 2/3) | Survey | Decision | Evidence |
|---|---|---|---|
| `ui.field` | `ui.field` (text, email, number, date) | keep | field 33/273; text 30, email 31, date 33, number 19 |
| `ui.select` | `ui.select` | keep | select 33/46 |
| `ui.form` | `ui.form` (with a two-field row) | keep | form 33/57; pattern 17, 23 |
| `ui.checkbox` | `ui.checkbox` | keep | checkbox 28/29 |
| `ui.radio-group` | `ui.radio-group` | keep | radio 28/29 |
| `ui.switch` | — | **drop** | "switch" 2 sites; core has no switch input |
| `ui.button` | `ui.button` | keep (spiked) | button 33/790 |
| `ui.button-group` | `ui.button-group` | keep | pattern 2 (33/92), 21 |
| — | `ui.filter-bar` | **add** | click→filter 33/186; patterns 7, 19 |
| — | `ui.load-more` | **add** | click→more 33/33; pattern 5 (25) |
| `ui.pagination` | `ui.pagination` (prev/next turn) | keep | click→turn 23/58; "previous"/"next" 16 |
| `ui.card` | `ui.card` (+ a with-action look; pricing-tier look a candidate) | keep (spiked) | card-like 29/535; "card" 31; patterns 3, 8, 20, 30; "tier" 10 |
| `ui.stat` | `ui.stat` (and stat grid) | keep | "metric" 20/60; patterns 14, 22 |
| `ui.badge` | `ui.badge` | keep | badge-like 19/79; "badge" 12, "tag" 13 |
| `ui.accordion` | `ui.accordion` | keep | details 24/61; pattern 10 |
| `ui.table` | `ui.table` | keep | table 14/15 |
| `ui.alert` | `ui.alert` | keep | pattern 16 (14/48); "banner" 11, "notice" 8 |
| `ui.progress` | `ui.progress` | keep | scroll→progress 13/14; pattern 27 |
| — | `ui.code` (code block with copy button) | **add** | click→copy 28/66; "code" 19/58. Surface tier unchecked |
| `ui.separator` | — | **drop** | divider 10/12; core recipe `divider` covers it |
| `ui.avatar` | — | **drop** | 0 |
| `ui.skeleton` | — | **drop** | 0 |
| `ui.empty` | — | **drop** | 0 |
| `ui.breadcrumb` | — | **drop** | 0 |
| `ui.header` (Phase 3) | `ui.header` (brand lockup, nav, scheme toggle) | **move into the first wave** | "header" 33/229; patterns 11, 18, 25; click→scheme 32/49 |
| `ui.footer` (Phase 3) | `ui.footer` | **move into the first wave** | "footer" 33/177; patterns 6, 13 |
| `ui.dialog` | `ui.dialog` | keep, site-only (spiked) | layer dialog 10/13; "modal" 10 |
| `ui.tabs` | `ui.tabs` | keep, site-only | state with a value list 10/23; "tab" 3 |
| `ui.popover` | `ui.popover` | keep, site-only, low | popover 4/5 |
| `ui.dropdown-menu` | `ui.dropdown-menu` | keep, site-only, low | "dropdown" 2; `menu as:"dropdown"` named in the README |
| `ui.sheet` | `ui.sheet` | keep, site-only, low | "sheet" 3 |
| `ui.tooltip` | — | **drop** | 0 |
| (hero) | — | not added | "hero" 31/225, but core recipe `hero` covers it |

**v1, 25 blocks:**
- First wave (surface-safe, unless noted): field, select, form, checkbox, radio-group, button, button-group, filter-bar, load-more, pagination, card, stat, badge, accordion, table, alert, progress, code.
- Site chrome: header, footer.
- Site-only: dialog, tabs, popover, dropdown-menu, sheet.

The tier of filter-bar, load-more, pagination, code, header and footer is **[inferred]**. Whether a surface allows `filter`, `more`, `turn`, `copy` triggers and `menu` was not checked. Neither was whether a block can become the site's `header`/`footer` node (`insertBlock` targets a page parent).

## Licences [measured, read 2026-12-12 through the GitHub API with `gh api`]

| Project | File | Licence | Copyright line | Commit read (HEAD of `main`) | File blob |
|---|---|---|---|---|---|
| shadcn/ui, `github.com/shadcn-ui/ui` | `LICENSE.md` | MIT License | `Copyright (c) 2023 shadcn` | `c666d3cf934de461faf5ebfb24717cf06ab3bbd5` (2026-12-07) | `fad4d887a681dd49233e5ed01ee2c7a1513089a0` |
| Basecoat, `github.com/hunvreus/basecoat` | `LICENSE.md` | MIT License | `Copyright (c) 2025 Ronan Berder` | `21df3387d96586bbc63d4329f619ad44ce6f3489` (2026-12-08) | `5ba264e8ff59b4851948fc5257af50b071006bcb` |

Both files hold the standard MIT text ("Permission is hereby granted, free of charge, ... THE SOFTWARE IS PROVIDED "AS IS" ..."), read in full.

The root `package.json` of each says `"license": "MIT"`. The only other licence file in shadcn/ui is a test fixture (`packages/registry/test/fixtures/frameworks/remix-indie-stack/LICENSE.md`). Basecoat has one licence file, and its `site/package.json` has no licence field. The disagreement the web search reported for Basecoat is not borne out by the repository: it is MIT. Task 5.4's notice should carry both copyright lines.

## Recommendations on D1 to D6, in the light of the evidence

- **D1. Carrier: code plug-in with `blocks`. Confirmed.** `choose` carries variants into state layers. Insert and settings work over a folder site, `culm mcp --full` and a surface. A piece cannot express a variant. Two caveats go in the design: a hand edit reads back as `default`, and `show` has no read-back (use `choose`/`set` for anything a UI must display).
- **D2. Name and home.** The owner overrode the plan to a standalone repo. Measured cost so far: a stale `dist/` gave `catalogue blocks` `rows: []` until a `prepack` was added to the fixture. There is no `check:layers`. No core test runs against the kit, so a core change that breaks a block is caught only here, and only against a published version. The `no-starter` sibling spec cannot live in core. **Recommendation:** keep the `@culmjs/ui` name, but switch the `ui.` prefix to `ui-` so the outline `&` line accepts it (measured with a test-local `ui-card`). For Phase 1, either move to `packages/ui` as the plan first said, or add CI that runs these specs against core's `main` tarballs. The owner's call; the standalone choice is not free.
- **D2, dependencies.** The plan's Tech Stack says "No new dependency". The branch adds `@culmjs/tools`, `@culmjs/surface` and `@modelcontextprotocol/sdk` (1.32.2, the version `@culmjs/tools` already pins, so it is deduped) as devDependencies only, for the callers and browser tests. They are not runtime dependencies.
- **D3. Tokens: route (a), look tokens, not the plan's route (b).** It validates on a blank site, follows dark mode, reaches a surface, needs no core change and no setup batch. It is also the smallest. For danger and focus ring, use literals with a `dark` layer inside the blocks that need them (route c), which also needs no core change. Do **not** ship `tokens` as a batch to apply, because it replaces a site's colours. If kept, ship it as data with a merge step and a warning. No plug-in API field is needed for v1.
- **D4. When.** The owner overrode the plan to start the spike on beta.6. Cost: every number here is against `0.0.1-beta.6`. The safety patch and the API freeze may move them (catalogue text, surface rules, the MCP profile). **Recommendation:** keep the plan's gate for Phase 1, start after the plug-in API is frozen, and rerun this branch's specs (`npm test`, `npm run test:browser`) on the frozen version first.
- **D5. Reference look: yes, a neutral default modelled on shadcn/ui's, plus four colour themes, both MIT.** The evidence shifts the weight: with route (a) the blocks take whatever `Look` the site has. Every example site has its own look, so "follows your look" matters more than the reference theme. The themes are `Look` values, not kit code.
- **D6. Paid run: yes, once, after Phase 2, and make it gate the release.** The surface brief must be in it.
- The kit cost 5 to 6 lines against 1 there. The `sample: true` case is already measured: 5 lines and 397 chars, against a plain `add` of 1 line and 284 (bare) to 570 (styled) chars.
- In outline spelling, the kit's 252 chars lose to the styled plain outline's 187.
- So the kit always costs more lines in a surface, and saves characters only against plain JSON. The docs must not claim a general saving. Render is not a sure win.
- The paid run measures whether the look and fewer defects make up for that.

## What Phase 0 did not settle
- Whether a `declarative` plug-in may carry `islands` (Phase 6).
- Popover authoring as a block.
- The `catalogue blocks id=<block>` detail size, and the catalogue with `guide` text.
- Safari and Firefox (invoker commands).
- The surface tier of `filter`/`more`/`turn`/`copy` triggers and `menu`.
- Whether a block can be the site header or footer.
- Whether kit blocks reduce a real page's CSS by replacing bespoke rules.
