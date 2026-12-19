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
  // the curve is Tailwind's default (cubic-bezier(0.4, 0, 0.2, 1), core's `smooth`) unless the cell names one: `ease-*` classes are unknown here and fail
  // a cell with two transition classes holds two elements (the item's `transition-colors duration-100` and its button's `transition-all`): the one `duration-*` belongs to one of them, the other keeps Tailwind's 150
  const mixed = new Set(cell.map(bare).filter((x) => /^transition(-|$)/.test(x))).size > 1
  const transition = (what: string) => !cell.some((x) => /^ease-/.test(bare(x))) && (mixed ? [duration, 150] : [duration]).some((ms) => trees.includes(`"transition":{"what":"${what}","ms":${ms},"ease":"smooth"`))
  if (c === 'transition-none') return true // nothing moves
  // the toast (Base UI): its card slides in and out in 500 ms, `[transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),...]` (the kit: `transform` 500 ms `out` with `opening` on the layer; core's curves have no 0.22,1,0.36,1: gap toast-ease)
  const slides = cell.some((x) => x.startsWith('[transition:transform_500ms'))
  if (slides && (c.startsWith('[transition:transform_500ms') || c.startsWith('ease-[cubic-bezier(0.22,1,0.36,1)]'))) return trees.includes('"transition":{"what":"transform","ms":500,"ease":"out","opening":true}')
  // the content's opacity moves only for a toast behind another or an expanded stack (`data-behind:opacity-0 data-expanded:opacity-100`): the kit shows one toast (gap toast-stack), so there is nothing to move
  if (slides && c === 'transition-opacity') return true
  // the toast's own buttons keep their 150 ms, though the cell names an ease for the card
  if (slides && c === 'transition-all') return trees.includes('"transition":{"what":"all","ms":150,"ease":"smooth"')
  // the accordion's trigger is transition-all (150 ms) beside the panel's animate-accordion-*: the kit has one transition on the item, `all` 200 ms ease-out with `opening` (a summary takes no transition of its own: gap accordion-trigger-motion)
  if (c === 'transition-all' && cell.some((x) => /^(data-\S+:)?animate-accordion-/.test(x))) return /"transition":\{"what":"all","ms":\d+,"ease":"out","opening":true\}/.test(trees)
  if (c === 'transition-all') return transition('all')
  if (c === 'transition' || c === 'transition-colors') return transition('colour')
  // transition-[color,box-shadow] (the text controls of new-york and rhea): the kit writes `all`, because core's `colour` has no box-shadow (src/blocks/text-control.ts); the border and fill ease too, where shadcn's change at once
  if (c === 'transition-[color,box-shadow]') return transition('all')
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
  if (/^duration-\d+$/.test(c) && animated) return trees.includes(`"transition":{"what":"all","ms":${c.slice(9)},"ease":"out","opening":true}`)
  if (/^duration-\d+$/.test(c)) return cell.some((x) => /^transition(-|$)/.test(bare(x))) ? true : undefined // the duration of a transition class of the cell, which that class checks
  // in a tree (`"animate":"spin"`) or written by a setting (`writes`: the attachment's spinner turns only in the uploading state, `"spinner.style.base.animate":"spin"`)
  if (c === 'animate-spin' || c === 'animate-pulse') return trees.includes(`"animate":"${c.slice(8)}"`) || writes.includes(`.animate":"${c.slice(8)}"`)
  // the accordion's panel slides open and closed: `transition.opening` on the item (src/blocks/accordion.ts), 200 ms ease-out like the keyframes themselves (checked by opening.spec.ts in the browser)
  // a popup's panel: `transition.opening` for the length its cell names (src/blocks/popup.ts), and a slide of 8 px from the side its `slide-in-from-*-2` says (top: -8 on y; bottom: +8 on y; left: -8 on x; right: +8 on x)
  const slide = /^slide-in-from-(top|bottom|left|right)-2$/.exec(c)
  if (slide) return trees.includes(`"ms":${named},"ease":"out","opening":true`) && trees.includes({ top: '"y":{"n":-8,"unit":"px"}', bottom: '"y":{"n":8,"unit":"px"}', left: '"x":{"n":-8,"unit":"px"}', right: '"x":{"n":8,"unit":"px"}' }[slide[1]]!)
  if (popup && /^(animate-(in|out)|fade-(in|out)-0|zoom-(in|out)-95)$/.test(c)) return trees.includes(`"ms":${named},"ease":"out","opening":true`)
  if (/^(animate-(in|out|accordion-(down|up))|fade-(in|out)|zoom-(in|out)|slide-(in|out))/.test(c)) return trees.includes('"opening":true')
  return undefined
}

/** block (or `block@style`) -> class -> the gap's name. A class a block does not answer and that is not here fails. */
// A key `<block>@<style>` is that style's gap only (the same class is answered in the others).
const GAPS: Record<string, Record<string, string>> = {
  'shadcn.badge@new-york': { 'transition-[color,box-shadow]': 'badge-ring-transition' },
  // the menu opens below its trigger (bottom, start) and its submenu to the right: the slides of the other sides are not drawn
  'shadcn.dropdown-menu@nova': { 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides' },
  'shadcn.dropdown-menu@rhea': { 'data-[side=inline-start]:slide-in-from-right-2': 'dropdown-menu-sides' },
  'shadcn.dropdown-menu': { 'data-[side=left]:slide-in-from-right-2': 'dropdown-menu-sides', 'data-[side=top]:slide-in-from-bottom-2': 'dropdown-menu-sides' },
  'shadcn.trace': { 'transition-[height]': 'trace-content-slide' },
  // the slider's thumb ring that fades in on hover and focus (transition-[color,box-shadow]): core's thumb has a fixed 2 px ring and no hover or focus layer
  'shadcn.slider': { 'transition-[color,box-shadow]': 'slider-thumb' },
}
/** block -> class -> why it does not apply (not a gap: nothing is missing). The message holds shadcn's bubble, whose content is `[button,a]:transition-colors` when it is a link; a message's bubble is never a link (shadcn.bubble's link look is the one that is). */
const NOT_APPLICABLE: Record<string, Record<string, string>> = { 'shadcn.message': { '[button,a]:transition-colors': 'a message bubble is not a link' } }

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
      for (const c of Object.keys(named)) assert.ok(unanswered.has(c), `${id} in ${style}: GAPS names ${c}, which is answered or not on the page: remove the entry`)
    })
  }
}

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
