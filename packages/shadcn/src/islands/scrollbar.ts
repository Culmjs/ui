import type { Mount } from './types.ts'

// shadcn.scroll-area's two tracks: one module for each, beside the box that scrolls , so the content is core's own and may hold any
// block. It sizes and places the thumb (`.thumbx` or `.thumby`), drags it, pages on a press on the track and passes a wheel over it to the box. The axis is the
// thumb's (`.thumbx` or `.thumby`), never measured. A track the tree draws clear (New York) is Radix's `type="hover"`: there under the pointer, gone
// 600 ms after it leaves.
const mount: Mount = (el) => {
  const box = el.parentElement!
  // core writes no id on the box or on this node: the box is the one beside that scrolls, the axis is the thumb's name
  const view = [...box.children].find((k): k is HTMLElement => k !== el && /auto|scroll/.test(getComputedStyle(k).overflow))
  const thumb = el.querySelector<HTMLElement>('[id$=".thumbx"], [id$=".thumby"]')
  if (!view || !thumb) return
  const x = thumb.id.endsWith('x')
  const hover = getComputedStyle(el).opacity === '0'
  let room = 0, over = 0, grab: number | undefined, timer = 0, inside = false
  const rtl = () => getComputedStyle(view).direction === 'rtl'
  const draw = () => {
    const tall = view.scrollHeight > view.clientHeight, wide = view.scrollWidth > view.clientWidth
    el.style.display = (x ? wide : tall) ? 'block' : 'none'
    if (!(x ? wide : tall)) return
    // with both there, the horizontal one stops short of the vertical, at the end where that really stands (the rtl look: the left)
    const other = x && box.querySelector<HTMLElement>(':scope > [data-i]:has([id$=".thumby"])')
    if (other) {
      other.style.display = tall ? 'block' : 'none'
      const atLeft = other.getBoundingClientRect().left - view.getBoundingClientRect().left < view.clientWidth / 2
      el.style.left = tall && atLeft ? '10px' : ''
      el.style.right = tall && !atLeft ? '10px' : ''
    }
    const client = x ? view.clientWidth : view.clientHeight
    // the track less its 1 px padding at both ends
    const inner = (x ? el.clientWidth : el.clientHeight) - 2
    const size = Math.max(18, (inner * client) / (x ? view.scrollWidth : view.scrollHeight))
    room = inner - size
    over = (x ? view.scrollWidth : view.scrollHeight) - client
    thumb.style[x ? 'width' : 'height'] = `${size}px`
    thumb.style[x ? (rtl() ? 'right' : 'left') : 'top'] = `${1 + (Math.abs(x ? view.scrollLeft : view.scrollTop) / over) * room}px`
  }
  // a clear track takes no press either: Radix has none there until it shows
  const set = (on: boolean) => {
    el.style.opacity = on ? '1' : '0'
    el.style.visibility = on ? '' : 'hidden'
  }
  const show = (on: boolean) => {
    clearTimeout(timer)
    if (!hover) return
    if (on) set(true)
    else timer = window.setTimeout(() => set(false), 600)
  }
  // the pointer along the track, from the end the scrolling starts at
  const along = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    return x ? (rtl() ? r.right - e.clientX : e.clientX - r.left) : e.clientY - r.top
  }
  const to = (at: number) => {
    const v = (Math.min(Math.max(at - 1, 0), room) / (room || 1)) * over
    if (x) view.scrollLeft = rtl() ? -v : v
    else view.scrollTop = v
  }
  const down = (e: PointerEvent) => {
    if (e.button) return
    e.preventDefault()
    const t = thumb.getBoundingClientRect()
    // a press on the thumb keeps its place under the pointer; on the track the thumb comes to the pointer
    grab = e.target === thumb ? (x ? (rtl() ? t.right - e.clientX : e.clientX - t.left) : e.clientY - t.top) : (x ? t.width : t.height) / 2
    el.setPointerCapture(e.pointerId)
    to(along(e) - grab)
  }
  const move = (e: PointerEvent) => grab !== undefined && to(along(e) - grab)
  const up = () => {
    grab = undefined
    if (!inside) show(false)
  }
  // is there room to go `by` from `at`, between `from` and `to`; half a pixel is the rounding of a zoomed page
  const room2 = (by: number, at: number, from: number, to: number) => (by > 0 ? at < to - 0.5 : by < 0 && at > from + 0.5)
  // the page takes the wheel only when the box has no room that way (not: when it did not move, a small step moves nothing). Ctrl is the browser's zoom.
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey) return
    const k = e.deltaMode ? 16 : 1
    const across = view.scrollWidth - view.clientWidth
    const takes = room2(e.deltaX, view.scrollLeft, rtl() ? -across : 0, rtl() ? 0 : across) || room2(e.deltaY, view.scrollTop, 0, view.scrollHeight - view.clientHeight)
    view.scrollBy({ left: e.deltaX * k, top: e.deltaY * k, behavior: 'instant' })
    if (takes) e.preventDefault()
  }
  const enter = () => { inside = true; show(true) }
  const leave = () => { inside = false; if (grab === undefined) show(false) }
  if (hover) set(false)
  el.style.touchAction = 'none'
  // core holds a scrolling box's wheel to itself; shadcn's lets the page go on at the end
  view.style.overscrollBehavior = 'auto'
  // shadcn's ring, from the node that holds it
  const ring = el.querySelector<HTMLElement>('[id$=".ring"]')
  const focus = () => {
    if (!ring || !view.matches(':focus-visible')) return
    view.style.boxShadow = getComputedStyle(ring).boxShadow
    // clear, not none: forced colours paint a clear outline, and take the shadow away
    view.style.outline = '2px solid transparent'
  }
  const blur = () => {
    if (!ring) return
    view.style.boxShadow = view.style.outline = ''
  }
  view.addEventListener('scroll', draw, { passive: true })
  view.addEventListener('focus', focus)
  view.addEventListener('blur', blur)
  el.addEventListener('wheel', wheel, { passive: false })
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointermove', move)
  el.addEventListener('lostpointercapture', up)
  box.addEventListener('pointerenter', enter)
  box.addEventListener('pointerleave', leave)
  // one draw a frame: a draw inside the resize callback makes the browser report a loop
  let frame = 0
  const later = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      watch()
      draw()
    })
  }
  const sizes = new ResizeObserver(later)
  // the box and what stands in it, also what comes later
  const watch = () => {
    sizes.observe(view)
    for (const k of view.children) sizes.observe(k)
  }
  // anything deep inside may change what there is to scroll; the thumbs stand outside the box, so drawing starts nothing here
  const added = new MutationObserver(later)
  added.observe(view, { childList: true, subtree: true, characterData: true })
  watch()
  draw()
  return () => {
    view.removeEventListener('scroll', draw)
    view.removeEventListener('focus', focus)
    view.removeEventListener('blur', blur)
    box.removeEventListener('pointerenter', enter)
    box.removeEventListener('pointerleave', leave)
    sizes.disconnect()
    added.disconnect()
    clearTimeout(timer)
    cancelAnimationFrame(frame)
  }
}

export default mount
