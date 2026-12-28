import type { Mount } from './types.ts'

// shadcn.scroll-area's thumb. The tree holds the scroller (`.view`), the track (`.bar`, not drawn without script) and the thumb (`.thumb`);
// this sizes and places the thumb, drags it, pages on a track press and hides the browser's own bar. Keys and the wheel scroll the box as ever.
// A track the tree draws clear (`opacity: 0`, New York) is Radix's `type="hover"`: shown under the pointer, gone 600 ms after it leaves.
const mount: Mount = (el) => {
  const part = (to: string, id: string, root = el) => root.querySelector<HTMLElement>(`${to}[id$=".${id}"]`)
  // direct parts only: the content may hold another scroll area
  const view = part(':scope > ', 'view'), bar = part(':scope > ', 'bar'), thumb = bar && part('', 'thumb', bar)
  // forced colours paint no background: the browser's own bar stays
  if (!view || !bar || !thumb || matchMedia('(forced-colors: active)').matches) return
  const x = view.scrollWidth > view.clientWidth
  const hover = getComputedStyle(bar).opacity === '0'
  let room = 0, over = 0, grab: number | undefined, timer = 0, inside = false
  const rtl = () => getComputedStyle(view).direction === 'rtl'
  const draw = () => {
    const client = x ? view.clientWidth : view.clientHeight
    const scroll = x ? view.scrollWidth : view.scrollHeight
    bar.style.display = scroll > client ? 'block' : 'none'
    if (scroll <= client) return
    // the track less its 1 px padding at both ends
    const inner = (x ? bar.clientWidth : bar.clientHeight) - 2
    const size = Math.max(18, (inner * client) / scroll)
    room = inner - size
    over = scroll - client
    const at = 1 + (Math.abs(x ? view.scrollLeft : view.scrollTop) / over) * room
    thumb.style[x ? 'width' : 'height'] = `${size}px`
    thumb.style[x ? (rtl() ? 'right' : 'left') : 'top'] = `${at}px`
  }
  const show = (on: boolean) => {
    clearTimeout(timer)
    if (!hover) return
    if (on) bar.style.opacity = '1'
    else timer = window.setTimeout(() => (bar.style.opacity = '0'), 600)
  }
  // the pointer along the track, from the end the scrolling starts at
  const along = (e: PointerEvent) => {
    const r = bar.getBoundingClientRect()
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
    bar.setPointerCapture(e.pointerId)
    to(along(e) - grab)
  }
  const move = (e: PointerEvent) => grab !== undefined && to(along(e) - grab)
  const up = () => {
    grab = undefined
    if (!inside) show(false)
  }
  const enter = () => { inside = true; show(true) }
  const leave = () => { inside = false; if (grab === undefined) show(false) }
  view.style.scrollbarWidth = 'none'
  view.addEventListener('scroll', draw, { passive: true })
  bar.addEventListener('pointerdown', down)
  bar.addEventListener('pointermove', move)
  bar.addEventListener('lostpointercapture', up)
  el.addEventListener('pointerenter', enter)
  el.addEventListener('pointerleave', leave)
  const sizes = new ResizeObserver(draw)
  sizes.observe(view)
  for (const k of view.children) sizes.observe(k)
  draw()
  return () => {
    sizes.disconnect()
    clearTimeout(timer)
  }
}

export default mount
