import type { Mount } from './types.ts'
import scroller from './lib/scroller.ts'

// shadcn.message-scroller for a transcript that is all there: it opens at the newest message (at the top with a status line, at the last turn with position tabs),
// the tabs and the jump menu scroll it, and the outline opens under the pointer. The previews that replay a conversation take message-replay.ts.
const mount: Mount = (el) => {
  const t = scroller(el, true)
  const { $ } = t
  const rail = $('rail')
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button')
    if (!b) return
    const pos = /\.pos(\d)(on)?$/.exec(b.id)
    const menu = b.closest<HTMLElement>('[popover]')
    if (b === rail) {
      // the pointer already opened it: the click must not close it
      e.preventDefault()
      $('railmenu')?.showPopover()
    } else if (pos) {
      t.pick('pos', Number(pos[1]), 3)
      t.open(['start', 'end', 'last-anchor'][Number(pos[1]) - 1])
    } else if (menu) {
      // the turn the row names; by its place in the list if the site has reworded the row
      const words = b.textContent!.trim().replace(/\.\.\.$/, '')
      t.jump(t.turns().find((m) => m.textContent!.trim().startsWith(words)) ?? t.turns()[[...menu.querySelectorAll('button')].indexOf(b)])
    }
  })
  // the outline opens under the pointer and closes behind it, with a moment to cross the gap to the card
  let leaving = 0
  const box = rail?.parentElement
  box?.addEventListener('pointerenter', () => clearTimeout(leaving))
  box?.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && (leaving = window.setTimeout(() => $('railmenu')?.hidePopover(), 200)))
  rail?.addEventListener('pointerenter', () => $('railmenu')?.showPopover())
  t.open($('status') ? 'start' : $('pos1') ? 'last-anchor' : 'end')
  return () => (clearTimeout(leaving), t.stop())
}

export default mount
