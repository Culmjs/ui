/** Page source of `left(el, main)`: the width and height of a box that its clipping ancestors leave, for the two centred specs' measure scripts.
 *  A box that scrolls hides nothing for good: past one, the box counts where scrolling would bring it, inside the scroller; an absolutely placed child is not clipped by an ancestor that does not contain it; an open popover or modal dialog is in the top layer, above every ancestor. */
export const LEFT = `const left = (el, main) => {
  let { left, right, top, bottom } = el.getBoundingClientRect()
  let pos = getComputedStyle(el).position
  const cut = (v) => v === 'hidden' || v === 'clip', scrolls = (v) => v === 'auto' || v === 'scroll'
  const into = (from, to, a, b) => { const size = Math.min(to - from, b - a), at = Math.max(a, Math.min(from, b - size)); return [at, at + size] }
  for (let e = el, a = el.parentElement; a && a !== main && pos !== 'fixed' && !e.matches(':popover-open, dialog:modal'); e = a, a = a.parentElement) {
    const s = getComputedStyle(a), c = a.getBoundingClientRect()
    if (pos === 'absolute' && s.position === 'static' && s.transform === 'none' && s.translate === 'none') continue
    pos = s.position
    if (scrolls(s.overflowX)) [left, right] = into(left, right, c.left, c.right)
    if (scrolls(s.overflowY)) [top, bottom] = into(top, bottom, c.top, c.bottom)
    if (cut(s.overflowX)) { left = Math.max(left, c.left); right = Math.min(right, c.right) }
    if (cut(s.overflowY)) { top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom) }
  }
  return [right - left, bottom - top]
}`
