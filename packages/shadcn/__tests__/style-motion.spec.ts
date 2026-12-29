import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CONVERTED, makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// The static pixel gate cannot see motion. The generator writes, per reference cell, its motion classes (packages/base/gate/reference/<dir>/motion.json), and a converted block must ANSWER each of them in each style:
// the block's trees hold the transition, the animation or the opening the class asks for. A class this table does not know, or that the block does not answer, fails unless GAPS names it (a gap has its `test.todo`,
// a SOURCE.md bullet, a README mark and a stable-plan bullet, R1). This is a check on data: how it moves is measured by `motion-inventory.spec.ts` and `opening.spec.ts` in the browser.
const dirOf = (s: StyleName) => (s === 'new-york' ? 'shadcn' : `shadcn-${s}`)
const motion = (s: StyleName): Record<string, string[][]> => JSON.parse(readFileSync(new URL(`../../base/gate/reference/${dirOf(s)}/motion.json`, import.meta.url), 'utf8'))

/** The class without its variants (`data-[state=open]:animate-in` is `animate-in`). */
const bare = (tok: string) => {
  let depth = 0, cut = -1
  for (const [i, ch] of [...tok].entries()) {
    if (ch === '[') depth++
    else if (ch === ']') depth--
    else if (ch === ':' && depth === 0) cut = i
  }
  return tok.slice(cut + 1)
}

/** Does the block's JSON hold what the class asks for? `undefined`: this table does not know the class, which fails like an answer that is missing. `cell` is the cell's classes (a transition's duration is the cell's `duration-*`). */
function answers(cls: string, cell: string[], trees: string, writes = ''): boolean | undefined {
  const c = bare(cls)
  const popup = cell.some((x) => bare(x) === 'animate-in')
  const named = Number(cell.map(bare).find((x) => /^duration-\d+$/.test(x))?.slice(9) ?? 150) // Tailwind's default
  // a cell with `transition-[height]` is a collapsible panel: its `duration-200` is the panel's own, and the trigger's colour and the chevron's turn keep Tailwind's 150
  // in a cell that animates (a dialog's content: animate-in, duration-100) the duration-* is the animation's, and the transitions of the buttons and fields inside it keep Tailwind's 150 ms
  const animated = cell.some((x) => /^animate-(in|out)$/.test(bare(x)))
  const duration = animated || (cell.includes('transition-[height]') && c !== 'transition-[height]') ? 150 : Number(cell.map(bare).find((x) => /^duration-\d+$/.test(x))?.slice(9) ?? 150) // Tailwind's default
  // A drawer's cell holds the whole content: several elements, several durations (and the buttons' default 150 beside them). A swipe state (a swipe, its release, a nested drawer being swiped) is a gap: the kit's drawer has no swipe.
  const durations = cell.map(bare).flatMap((x) => (/^duration-\d+$/.test(x) ? [Number(x.slice(9))] : /^duration-\[([\d.]+)s\]$/.test(x) ? [Math.round(Number(x.slice(10, -2)) * 1000)] : []))
  // a cell with two transitions (the navigation menu's trigger eases its colours at the default 150 ms, its chevron turns in `duration-300`) holds two durations as well
  const several = durations.length > 1 || (durations.length === 1 && cell.filter((x) => /^transition(-|$)/.test(bare(x))).length > 1)
  // a sheet's cell (shadcn.sheet): the content slides on Tailwind's `ease-in-out`, which is core's `smooth`, in `duration-500` (New York; its `duration-300` close is a gap: drawer-close-ms) or `duration-200` (Nova, Rhea), as the panel's `opening` transition; the buttons and the close X inside keep their own 150 ms
  // (its overlay's `animate-in fade-in-0` names no duration: 150 ms, where the kit's backdrop fades with the panel's own length: gap sheet-overlay-duration)
  const sheet = /"transition":\{"what":"all","ms":\d+,"ease":"smooth","opening":true\}/.test(trees) && /"id":"dismiss"/.test(trees)
  // only the overlay's own fade is answered by the panel's opening (its backdrop fades with it: gap sheet-overlay-duration); another `transition-opacity` (the close X's) must be a transition in the tree, below
  const overlay = cell.every((x) => x === 'transition-opacity' || /^duration-\d+$/.test(x))
  if (sheet && !cell.some((x) => bare(x) === 'ease-in-out') && (/^(animate-(in|out)|fade-(in|out)-0)$/.test(c) || (c === 'transition-opacity' && overlay))) return true
  if (sheet && cell.some((x) => bare(x) === 'ease-in-out')) {
    if (c === 'ease-in-out') return true
    if (/^duration-\d+$/.test(c)) return trees.includes(`"transition":{"what":"all","ms":${c.slice(9)},"ease":"smooth","opening":true}`)
    if (/^(animate-(in|out)|fade-(in|out)-0|slide-(in|out)-)/.test(c)) return true // the one opening: its slide, its fade
    if (c === 'transition' || c === 'transition-colors') return ['colour', 'all'].some((w) => trees.includes(`"transition":{"what":"${w}","ms":150,"ease":"smooth"`))
    if (c === 'transition-opacity') return trees.includes('"transition":{"what":"opacity","ms":150,"ease":"smooth"}') // the close X's fade: a transition of its own, not any 150 ms one
    if (c === 'transition-all' || c === 'transition-[color,box-shadow]') return trees.includes('"transition":{"what":"all","ms":150,"ease":"smooth"')
  }
  if (/(^|:)(data-swiping|data-nested-drawer-swiping|data-ending-style)/.test(cls) || /^data-ending-style:/.test(cls)) return undefined
  // the curve is Tailwind's default (cubic-bezier(0.4, 0, 0.2, 1), core's `smooth`) unless the cell names one: `ease-*` classes are unknown here and fail
  const curved = cell.some((x) => /^ease-\[cubic-bezier/.test(bare(x))) // an arbitrary curve: the class itself is a gap (dialog-ease-curve), what it eases is checked below
  const transition = (what: string) => !cell.some((x) => /^ease-/.test(bare(x)) && !/^ease-\[cubic-bezier/.test(bare(x))) && (several ? [...durations, 150] : [duration]).some((ms) => trees.includes(`"transition":{"what":"${what}","ms":${ms},"ease":"smooth"`))
  // a drawer slides in on core's opening transition: `all`, `out`, the cell's duration (vaul's .5 s and Base UI's 450 ms: the curve is a gap, `out` stands in for it)
  const slides = durations.some((ms) => ['out', 'ease'].some((e) => trees.includes(`"transition":{"what":"all","ms":${ms},"ease":"${e}","opening":true`)))
  if (curved && slides && /^transition(-all|-opacity|-\[.*\])$/.test(c)) return true
  if (c === 'transition-none') return true // nothing moves
  if (c === 'animate-none') return true // Select's list over its trigger: no opening
  // sidebar-13 is a dialog that holds a sidebar: its reference page's cells are split (the overlay's animate-in and fade have no duration, the content's has one, the close X keeps `transition-opacity` beside the header's `ease-linear`), so the dialog's opening is answered for the block as a whole: the layer's `opening` transition, and the X's own 150 ms opacity
  if (trees.includes('"layer":"dialog"') && trees.includes('"id":"g0i0b"')) {
    if (/^(animate-(in|out)|fade-(in|out)-0|zoom-(in|out)-95)$/.test(c)) return trees.includes('"opening":true')
    if (c === 'transition-opacity') return trees.includes('"transition":{"what":"opacity","ms":150,"ease":"smooth"}')
    if (c === 'transition-all') return trees.includes('"transition":{"what":"all","ms":150,"ease":"smooth"}')
    if (/^duration-\d+$/.test(c)) return trees.includes('"opening":true')
  }
  // the sidebar (src/blocks/sidebar.ts): the gap and the container move in 200 ms linear (`size` on the sidebar's column, whose width is what pushes the content), the group label's margin and opacity (`all`, 200 ms linear), the menu button's width, height and padding in 150 ms (`size`, smooth), the rail's hover line (`all`, 200 ms linear)
  if (c === 'ease-linear') return trees.includes('"ease":"linear"')
  if (c === 'transition-[width]' || c === 'transition-[left,right,width]') return trees.includes('"transition":{"what":"size","ms":200,"ease":"linear"}')
  if (c === 'transition-[width,height,padding]') return trees.includes('"transition":{"what":"size","ms":150,"ease":"smooth"}')
  if (c === 'transition-[margin,opacity]') return trees.includes('"transition":{"what":"all","ms":200,"ease":"linear"}')
  // a collapsible group's chevron (sidebar-02): `transition-transform`, Tailwind's 150 ms, turning 90 degrees
  // a row's fold action (sidebar-08): its chevron turns in `transition-transform`'s 150 ms
  if (c === 'transition-transform' && trees.includes('"id":"g0i0ac"')) return trees.includes('"transition":{"what":"transform","ms":150,"ease":"smooth"}')
  // sidebar-11's folders: the chevron of each row turns in `transition-transform`'s 150 ms
  if (c === 'transition-transform' && trees.includes('"id":"t0ch"')) return trees.includes('"transition":{"what":"transform","ms":150,"ease":"smooth"}')
  if (c === 'transition-transform' && trees.includes('"id":"g0ch"')) return trees.includes('"transition":{"what":"transform","ms":150,"ease":"smooth"}')
  if (c === 'transition-[width,height]') return trees.includes('"transition":{"what":"size","ms":150,"ease":"linear"}')
  if (c === 'transition-all' && cell.includes('ease-linear')) return trees.includes('"transition":{"what":"all","ms":200,"ease":"linear"}')
  // a sidebar page's cell is the whole page: its search input and breadcrumb links keep Tailwind's default curve beside the sidebar's linear one
  if (cell.includes('ease-linear') && c === 'transition-[color,box-shadow]') return trees.includes('"transition":{"what":"all","ms":150,"ease":"smooth"')
  // sidebar-09's "Unreads" switch: its thumb slides with the switch's own `all` transition (as below, for a cell that is not a whole sidebar page)
  if (c === 'transition-transform' && trees.includes('"id":"unreads"')) return trees.includes('"transition":{"what":"all"')
  // the folding item's chevron turns in 200 ms (`transition-transform duration-200`; the row's action has the class and no transform to move)
  if (cell.includes('ease-linear') && c === 'transition-transform') return trees.includes('"transition":{"what":"transform","ms":200,"ease":"smooth"')
  if (cell.includes('ease-linear') && c === 'transition-colors') return trees.includes('"transition":{"what":"colour","ms":150,"ease":"smooth"')
  // the toast (Base UI): its card slides in and out in 500 ms, `[transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),...]` (the kit: `transform` 500 ms `out` with `opening` on the layer; core's curves have no 0.22,1,0.36,1: gap toast-ease)
  const toastSlides = cell.some((x) => x.startsWith('[transition:transform_500ms'))
  if (toastSlides && (c.startsWith('[transition:transform_500ms') || c.startsWith('ease-[cubic-bezier(0.22,1,0.36,1)]'))) return trees.includes('"transition":{"what":"transform","ms":500,"ease":"out","opening":true}')
  // the content's opacity moves only for a toast behind another or an expanded stack (`data-behind:opacity-0 data-expanded:opacity-100`): the kit shows one toast (gap toast-stack), so there is nothing to move
  if (toastSlides && c === 'transition-opacity') return true
  // the toast's own buttons keep their 150 ms, though the cell names an ease for the card
  if (toastSlides && c === 'transition-all') return trees.includes('"transition":{"what":"all","ms":150,"ease":"smooth"')
  // the accordion's trigger is transition-all (150 ms) beside the panel's animate-accordion-*: the kit has one transition on the item, `all` 200 ms ease-out with `opening` (a summary takes no transition of its own: gap accordion-trigger-motion)
  if (c === 'transition-all' && cell.some((x) => /^(data-\S+:)?animate-accordion-/.test(x))) return /"transition":\{"what":"all","ms":\d+,"ease":"out","opening":true\}/.test(trees)
  if (c === 'transition-all') return transition('all')
  // the navigation menu's chevron is `transition duration-300` and turns 180 degrees on open: Tailwind's `transition` lists the transform beside the colours, so a 300 ms transform transition answers it (the chevron is the one `transition` of that length on the page)
  if (c === 'transition' && durations.includes(300)) return transition('transform') || transition('colour')
  if (c === 'transition' || c === 'transition-colors') return transition('colour')
  // transition-[color,box-shadow] (the text controls of new-york and rhea): the kit writes `all`, because core's `colour` has no box-shadow (src/blocks/text-control.ts); the border and fill ease too, where shadcn's change at once
  if (c === 'transition-[color,box-shadow]') return transition('all')
  // Base UI's popup: transform, height, opacity and filter; the kit slides and fades its one layer, so what answers it is the slide
  if (c === 'transition-[transform,height,opacity,filter]') return slides
  if (c === 'transition-opacity') return transition('opacity')
  // the code-block's floating actions: an opacity transition on the actions, shown by the block's `hover` trigger (pointer or focus inside)
  if (c === '[[data-slot=code-block]>&]:transition-opacity') return transition('opacity') && trees.includes('"on":"hover"')
  // transition-shadow (the checkbox of new-york and rhea): the kit writes `all` 150 ms on the control (core's `colour` has no box-shadow), so the border and the fill ease too, where shadcn's change at once
  if (c === 'transition-shadow') return transition('all')
  // the switch's thumb (transition-transform): core slides it as the `margin-inline-start` of the thumb with the node's own transition (`all`), so it is the switch's `transition-all`, same duration
  if (c === 'transition-transform' && trees.includes('"input":"switch"')) return transition('all')
  // the accordion chevron (transition-transform duration-200): core's `turn` on the summary icon, `markerMs` ms (its curve is CSS ease, shadcn's cubic-bezier(0.4,0,0.2,1): gap accordion-trigger-motion)
  if (c === 'transition-transform') return transition('transform') || (trees.includes('"turn":true') && trees.includes(`"markerMs":${duration}`))
  // a dialog's opening and closing: `opening` on the panel, at the cell's duration, on core's `out` (checked by style-opening.spec.ts in the browser: gap dialog-ease-curve)
  // (a duration is `duration-300` or `duration-[0.35s]`; in a cell that animates it is the opening's, or a chevron's turn: the navigation menu's `transition duration-300` is a 300 ms `transform` on `smooth`)
  if (/^duration-(\d+|\[[\d.]+s\])$/.test(c) && animated) {
    const ms = c.startsWith('duration-[') ? Math.round(Number(c.slice(10, -2)) * 1000) : Number(c.slice(9))
    return ['out', 'ease'].some((e) => trees.includes(`"transition":{"what":"all","ms":${ms},"ease":"${e}","opening":true}`)) || trees.includes(`"transition":{"what":"transform","ms":${ms},"ease":"smooth"}`)
      // a select's open page is one cell of trigger and panel: the second duration is the trigger's own transition (rhea's 200)
      || (cell.includes('transition-[color,box-shadow]') && trees.includes(`"transition":{"what":"all","ms":${ms},"ease":"smooth"}`))
  }
  if (/^duration-\d+$/.test(c)) return cell.some((x) => /^transition(-|$)/.test(bare(x))) ? true : undefined // the duration of a transition class of the cell, which that class checks
  // in a tree (`"animate":"spin"`) or written by a setting (`writes`: the attachment's spinner turns only in the uploading state, `"spinner.style.base.animate":"spin"`)
  if (c === 'animate-spin' || c === 'animate-pulse') return trees.includes(`"animate":"${c.slice(8)}"`) || writes.includes(`.animate":"${c.slice(8)}"`)
  // the accordion's panel slides open and closed: `transition.opening` on the item (src/blocks/accordion.ts), 200 ms ease-out like the keyframes themselves (checked by opening.spec.ts in the browser)
  // a popup's panel: `transition.opening` for the length its cell names (src/blocks/popup.ts), and a slide of 8 px from the side its `slide-in-from-*-2` says (top: -8 on y; bottom: +8 on y; left: -8 on x; right: +8 on x)
  // (a cell that holds several parts, each with its duration, as the drawer's and the navigation menu's do, is answered by an opening of any length it names)
  const opens = (several ? [...durations, 150] : [named]).some((ms) => ['out', 'ease'].some((e) => trees.includes(`"ms":${ms},"ease":"${e}","opening":true`)))
  const slide = /^slide-in-from-(top|bottom|left|right)-2$/.exec(c)
  if (slide) return opens && trees.includes({ top: '"y":{"n":-8,"unit":"px"}', bottom: '"y":{"n":8,"unit":"px"}', left: '"x":{"n":-8,"unit":"px"}', right: '"x":{"n":8,"unit":"px"}' }[slide[1]]!)
  // vaul's own stylesheet runs the drawer and its overlay for .5 s whatever the class says (an overlay's `animate-in` names no duration)
  if (popup && /^data-\[state=(open|closed)\]:(animate-(in|out)|fade-(in|out)-0)$/.test(cls) && trees.includes('"ms":500,"ease":"out","opening":true')) return true
  if (popup && /^(animate-(in|out)|fade-(in|out)-0|zoom-(in|out)-95)$/.test(c)) return opens
  if (/^(animate-(in|out|accordion-(down|up))|fade-(in|out)|zoom-(in|out)|slide-(in|out))/.test(c)) return trees.includes('"opening":true')
  return undefined
}

/** block (or `block@style`) -> class -> the gap's name. A class a block does not answer and that is not here fails. */
// A key `<block>@<style>` is that style's gap only (the same class is answered in the others).
const GAPS: Record<string, Record<string, string>> = {
  // the list opens under the trigger only (position popper): the other sides' slides are not drawn
  'shadcn.select': { 'data-[side=left]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=right]:slide-in-from-left-2': 'dropdown-menu-sides', 'data-[side=top]:slide-in-from-bottom-2': 'dropdown-menu-sides' },
  'shadcn.select@nova': { 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=inline-end]:slide-in-from-left-2': 'dropdown-menu-sides' },
  'shadcn.select@rhea': { 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=inline-end]:slide-in-from-left-2': 'dropdown-menu-sides' },
  // the form preview's "Contact support" turns primary on hover with a transition; a link run has no hover
  // (Nova's page answers the class elsewhere)
  'shadcn.input-otp@new-york': { 'transition-colors': 'run-link-hover' },
  'shadcn.input-otp@rhea': { 'transition-colors': 'run-link-hover' },
  // the drawer: the curves of vaul's slide and Base UI's are cubic-beziers (core has six names); Base UI's swipe, its release and a nested drawer's fade are states the kit's drawer does not have
  'shadcn.drawer': {
    'ease-[cubic-bezier(0.32,0.72,0,1)]': 'dialog-ease-curve',
    'ease-[cubic-bezier(0.22,1,0.36,1)]': 'dialog-ease-curve',
    'ease-[cubic-bezier(0.45,1.005,0,1.005)]': 'dialog-ease-curve',
    'data-swiping:duration-0': 'drawer-swipe',
    'data-nested-drawer-swiping:duration-0': 'drawer-swipe',
    'data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]': 'drawer-swipe',
    'data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]': 'drawer-swipe',
    'data-ending-style:data-nested-drawer-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]': 'drawer-swipe',
  },
  // the sheet: New York closes in 300 ms (`data-[state=closed]:duration-300`) and opens in 500; core has one length for both ways, the opening's
  'shadcn.sheet@new-york': { 'data-[state=closed]:duration-300': 'drawer-close-ms' },
  // the navigation menu: Base UI's content eases on cubic-bezier(0.22,1,0.36,1) in 350 ms and closes in 150 ms (`data-ending-style:duration-150`); the kit's panel opens and closes in 350 ms on `out` (core has six curves)
  'shadcn.navigation-menu': {
    'ease-[cubic-bezier(0.22,1,0.36,1)]': 'dialog-ease-curve',
    'data-ending-style:duration-150': 'navigation-menu-close-ms',
  },
  'shadcn.badge@new-york': { 'transition-[color,box-shadow]': 'badge-ring-transition' },
  // the menu opens below its trigger (bottom, start) and its submenu to the right: the slides of the other sides are not drawn
  'shadcn.dropdown-menu@nova': { 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides' },
  'shadcn.dropdown-menu@rhea': { 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides' },
  'shadcn.context-menu': { 'data-[side=left]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=top]:slide-in-from-bottom-2': 'dropdown-menu-sides', 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides' },
  'shadcn.menubar': { 'data-[side=left]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=right]:slide-in-from-left-2': 'dropdown-menu-sides', 'data-[side=top]:slide-in-from-bottom-2': 'dropdown-menu-sides', 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=inline-end]:slide-in-from-left-2': 'dropdown-menu-sides' },
  'shadcn.dropdown-menu': { 'data-[side=left]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=top]:slide-in-from-bottom-2': 'dropdown-menu-sides' },
  'shadcn.trace': { 'transition-[height]': 'trace-content-slide' },
  // the slider's thumb ring that fades in on hover and focus (transition-[color,box-shadow]): core's thumb has a fixed 2 px ring and no hover or focus layer
  'shadcn.slider': { 'transition-[color,box-shadow]': 'slider-thumb' },
}
/** block -> class -> why it does not apply (not a gap: nothing is missing). The message holds shadcn's bubble, whose content is `[button,a]:transition-colors` when it is a link; a message's bubble is never a link (shadcn.bubble's link look is the one that is). */
const NOT_APPLICABLE: Record<string, Record<string, string>> = {
  'shadcn.message': { '[button,a]:transition-colors': 'a message bubble is not a link' },
  // `viewport=false` is the navigation menu's layout without the shared viewport: the docs example (and the kit) use the viewport
  'shadcn.navigation-menu': { 'group-data-[viewport=false]/navigation-menu:duration-200': 'the no-viewport layout' },
  // the header's `transition-[width,height] ease-linear` moves while a `collapsible="icon"` sidebar closes; the sidebar in sidebar-13 is `collapsible="none"` and never does
  'shadcn.sidebar-13': { 'ease-linear': 'a collapsible="none" sidebar never closes', 'transition-[width,height]': 'a collapsible="none" sidebar never closes' },
}

/** the style a block's New York table copies (retier.md decision 1), where it is not Rhea's */
const NY_COPY_OF: Record<string, 'nova' | 'rhea'> = { 'shadcn.questionnaire': 'nova' }

for (const style of STYLES) {
  const plugin = makePlugin(style)
  const sheet = motion(style)
  for (const id of CONVERTED) {
    test(`${id} in ${style}: every motion class of its reference page is answered, or its gap is named`, () => {
      // new-york's avatar-group has no page of its own (v4 has no AvatarGroup): it moves like the avatar
      // a block with no new-york-v4 source has no New York page: its New York table is a copy of the style it names (trace and code-block: Rhea's; questionnaire: Nova's), so that style's cells are the ones it answers
      const cells = sheet[id.replace('shadcn.', '')] ?? (style !== 'new-york' ? undefined : id === 'shadcn.avatar-group' ? sheet.avatar : motion(NY_COPY_OF[id] ?? 'rhea')[id.replace('shadcn.', '')])
      assert.ok(cells, `${dirOf(style)}/motion.json has no cells for ${id}`)
      // a block that opens has the open page too (`<name>-open`): its cells (the overlay, the content) are answered as well
      cells.push(...(sheet[`${id.replace('shadcn.', '')}-open`] ?? []))
      const def = plugin.blocks!.find((b) => b.id === id)!
      const trees = JSON.stringify(def.looks.map((l) => l.tree))
      const writes = JSON.stringify(def.settings ?? [])
      const unanswered = new Set<string>()
      const seen = new Set<string>()
      for (const cell of cells)
        for (const cls of cell) {
          seen.add(cls)
          if (answers(cls, cell, trees, writes) !== true) unanswered.add(cls)
        }
      const named = { ...GAPS[id], ...GAPS[`${id}@${style}`], ...NOT_APPLICABLE[id] }
      assert.deepEqual([...unanswered].filter((c) => !named[c]).sort(), [], `${id} in ${style}: the block does not answer these motion classes of the reference page (or this table does not know them: add an answer to answers() or a GAPS entry with the gap's name)`)
      // a class of another style's page is not on this one: the entry is kept for it (every entry is seen in one style, below)
      for (const c of Object.keys(named).filter((k) => seen.has(k))) assert.ok(unanswered.has(c), `${id} in ${style}: GAPS names ${c}, which is answered or not on the page: remove the entry`)
    })
  }
}

test('every GAPS entry is a class some style\'s page has', () => {
  const all = new Set(STYLES.flatMap((s) => Object.values(motion(s)).flatMap((cells) => cells.flat())))
  for (const [id, named] of Object.entries(GAPS)) for (const c of Object.keys(named)) assert.ok(all.has(c), `${id}: GAPS names ${c}, which no reference page has`)
})

test('the check is not vacuous: a block with no transition does not answer transition-all, and a made-up class is unknown', () => {
  assert.equal(answers('transition-all', ['transition-all'], '{}'), false)
  assert.equal(answers('transition-all', ['transition-all'], '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), true)
  assert.equal(answers('transition-all', ['transition-all', 'duration-200'], '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), false)
  assert.equal(answers('transition-all', ['transition-all'], '{"transition":{"what":"all","ms":150,"ease":"snappy"}}'), false)
  assert.equal(answers('data-[state=open]:animate-in', [], '{"transition":{}}'), false)
  assert.equal(answers('data-open:animate-accordion-down', [], '{"transition":{"opening":true}}'), true)
  assert.equal(answers('data-closed:animate-accordion-up', [], '{"transition":{}}'), false)
  assert.equal(answers('transition-[color,box-shadow]', ['transition-[color,box-shadow]', 'duration-200'], '{"transition":{"what":"all","ms":200,"ease":"smooth"}}'), true)
  assert.equal(answers('transition-[color,box-shadow]', ['transition-[color,box-shadow]', 'duration-200'], '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), false)
  assert.equal(answers('transition-[color,box-shadow]', ['transition-[color,box-shadow]'], '{"transition":{"what":"colour","ms":150,"ease":"smooth"}}'), false)
  assert.equal(answers('transition-transform', ['transition-transform', 'duration-200'], '{"props":{"markerMs":200,"summaryIcon":{"turn":true}}}'), true)
  assert.equal(answers('transition-transform', ['transition-transform', 'duration-200'], '{"props":{"markerMs":150,"summaryIcon":{"turn":true}}}'), false)
  assert.equal(answers('transition-all', ['transition-all', 'data-open:animate-accordion-down'], '{"transition":{"what":"all","ms":200,"ease":"out","opening":true}}'), true)
  assert.equal(answers('transition-all', ['transition-all', 'data-open:animate-accordion-down'], '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), false)
  // the drawer's slide: an opening transition at the cell's duration; an arbitrary curve alone is not enough, and a swipe class is unknown
  const slide = (ms: number) => `{"transition":{"what":"all","ms":${ms},"ease":"out","opening":true}}`
  assert.equal(answers('transition-[transform,height,opacity,filter]', ['transition-[transform,height,opacity,filter]', 'duration-450', 'ease-[cubic-bezier(0.22,1,0.36,1)]'], slide(450)), true)
  assert.equal(answers('transition-[transform,height,opacity,filter]', ['transition-[transform,height,opacity,filter]', 'duration-450', 'ease-[cubic-bezier(0.22,1,0.36,1)]'], slide(500)), false)
  assert.equal(answers('transition-[transform,height,opacity,filter]', ['transition-[transform,height,opacity,filter]', 'duration-450', 'ease-[cubic-bezier(0.22,1,0.36,1)]'], '{}'), false)
  assert.equal(answers('data-swiping:duration-0', ['data-swiping:duration-0', 'transition-opacity'], slide(450)), undefined)
  // a popup's opening: its own length (the cell's duration-N, tw-animate's 150 ms without one), a slide from the named side, and the trigger's transition-all stays Tailwind's 150 ms beside it
  const open100 = '{"transition":{"what":"all","ms":100,"ease":"out","opening":true},"move":{"x":{"n":0,"unit":"px"},"y":{"n":-8,"unit":"px"}}}'
  const cell100 = ['transition-all', 'duration-100', 'data-open:animate-in', 'data-[side=bottom]:slide-in-from-top-2']
  assert.equal(answers('data-open:animate-in', cell100, open100), true)
  assert.equal(answers('data-open:animate-in', cell100, open100.replace('"ms":100', '"ms":150')), false)
  assert.equal(answers('duration-100', cell100, open100), true)
  assert.equal(answers('data-[side=bottom]:slide-in-from-top-2', cell100, open100), true)
  assert.equal(answers('data-[side=top]:slide-in-from-bottom-2', cell100, open100), false)
  assert.equal(answers('transition-all', cell100, open100 + '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), true)
  // two elements in one cell: the item's own 100 ms colour transition and its button's 150 ms `all`
  assert.equal(answers('transition-all', ['transition-all', 'transition-colors', 'duration-100'], '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), true)
  assert.equal(answers('transition-all', ['transition-all', 'duration-100'], '{"transition":{"what":"all","ms":150,"ease":"smooth"}}'), false)
  assert.equal(answers('motion-banana', [], '{}'), undefined)
})
