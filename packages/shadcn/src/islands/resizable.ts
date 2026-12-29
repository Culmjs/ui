import type { Mount } from './types.ts'

// One handle of shadcn.resizable: core has no splitter. The island holds only the handle (`data-s-handle`: "x" between columns, "y" between rows),
// so the panels beside it are core's own and hold any block.
// It sizes the first panel against the second, as a share of the group; the settings `min` and `max` bound its first panel, `name` names it.
// Where two lines meet, one drag moves both. role=separator with the left (or top) panel's share as its value; drag, arrows (5 %), Home (left or top), End; a double click puts the sizes back. All of it is by place, in either direction of writing, as the live page does.
// where two lines meet, one drag moves both: every handle on the page, by the element the pointer is read from
type Grab = { group: Element; hits: (x: number, y: number) => boolean; start: (e: PointerEvent) => void; move: (e: PointerEvent) => void }
const grabs = new Set<Grab>()
const reach = () => (matchMedia('(pointer:coarse)').matches ? 10 : 5)

const mount: Mount = (el, settings) => {
  const group = el.parentElement!
  const handle = el.querySelector<HTMLElement>('[data-s-handle]')
  const [prev, next] = [el.previousElementSibling, el.nextElementSibling] as (HTMLElement | null)[]
  if (!handle || !prev || !next) return
  const across = handle.dataset.sHandle === 'x'
  const side = across ? 'width' : 'height'
  const size = (p: Element) => p.getBoundingClientRect()[side]
  // does the first panel stand at the right: a right-to-left page, or panels drawn in the other order
  const turned = () => across && prev.getBoundingClientRect().left > next.getBoundingClientRect().left
  const min = Number(settings.min || 0)
  const max = Number(settings.max || 100)
  /** the two panels' sizes as shares of all the panels */
  const shares = () => {
    let all = 0
    for (const child of group.children) if (!child.querySelector(':scope > [data-s-handle]')) all += size(child)
    return { first: (size(prev) / all) * 100, both: ((size(prev) + size(next)) / all) * 100 }
  }
  /** the share left of the handle (above it) */
  const value = () => {
    const { first, both } = shares()
    return turned() ? both - first : first
  }
  /** the largest the first panel goes: the second keeps `min` too */
  const top = (both: number) => Math.max(min, Math.min(max, both - min))
  // the value and its range are of the same side of the handle
  const say = () => {
    const now = value()
    if (!Number.isFinite(now)) return
    const { both } = shares()
    const [lo, hi] = turned() ? [both - top(both), both - min] : [min, top(both)]
    for (const [key, v] of [['min', lo], ['max', hi], ['now', now]] as const) handle.setAttribute(`aria-value${key}`, String(Math.round(v)))
  }
  const set = (to: number) => {
    const { both } = shares()
    const at = Math.max(min, Math.min(turned() ? both - to : to, top(both)))
    prev.style[side] = `${at}%`
    next.style[side] = `${both - at}%`
    say()
  }
  prev.id ||= `resizable-${Math.random().toString(36).slice(2, 8)}`
  if (settings.name) handle.setAttribute('aria-label', String(settings.name))
  for (const [key, value] of Object.entries({ role: 'separator', tabindex: '0', 'aria-controls': prev.id, 'aria-orientation': across ? 'vertical' : 'horizontal' })) handle.setAttribute(key, value)
  Object.assign(handle.style, { position: 'relative', zIndex: '1', outline: 'none', touchAction: 'none', cursor: across ? 'ew-resize' : 'ns-resize' })
  // the line is 1 px; this takes the pointer 5 px either side of it
  const hit = document.createElement('span')
  hit.setAttribute('aria-hidden', 'true')
  const r = reach()
  Object.assign(hit.style, { position: 'absolute', inset: across ? `0 -${r}px` : `-${r}px 0` })
  handle.append(hit)
  // the value also follows a window that changes, and a group that was hidden at the start.
  // A limit past the drawn size takes hold as soon as the panels have a size, as in the library
  const hold = () => {
    const { first, both } = shares()
    if (first < min || first > top(both)) set(value())
    else say()
  }
  const seen = new ResizeObserver(hold)
  for (const p of [prev, next]) seen.observe(p)
  hold()
  // the cursor stays while the pointer is away from the line
  const cursor = new CSSStyleSheet()
  const own = handle.style.cursor
  let drag: { from: number; start: number; all: number } | undefined
  let moving: Grab[] = []
  const at = (e: PointerEvent) => (across ? e.clientX : e.clientY)
  const me: Grab = {
    group,
    hits: (x, y) => {
      const b = handle.getBoundingClientRect()
      const r = reach()
      return x >= b.left - (across ? r : 0) && x <= b.right + (across ? r : 0) && y >= b.top - (across ? 0 : r) && y <= b.bottom + (across ? 0 : r)
    },
    // the panels' length from both of them: prev may be shut
    start: (e) => (drag = { from: at(e), start: value(), all: ((size(prev) + size(next)) / shares().both) * 100 }),
    move: (e) => drag && set(drag.start + ((at(e) - drag.from) / drag.all) * 100),
  }
  grabs.add(me)
  // only a group inside this one, or around it: not a handle that merely lies behind, under a dialog
  const under = (e: PointerEvent) => [...grabs].filter((g) => g === me || ((g.group.contains(group) || group.contains(g.group)) && g.hits(e.clientX, e.clientY)))
  const up = () => {
    moving = []
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== cursor)
  }
  handle.addEventListener('pointerdown', (e) => {
    if (e.button) return
    e.preventDefault()
    handle.focus()
    handle.setPointerCapture(e.pointerId)
    moving = under(e)
    for (const g of moving) g.start(e)
    cursor.replaceSync(`*{cursor:${moving.length > 1 ? 'move' : own}!important}`)
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, cursor]
  })
  handle.addEventListener('pointermove', (e) => {
    if (moving.length) for (const g of moving) g.move(e)
    else handle.style.cursor = under(e).length > 1 ? 'move' : own
  })
  handle.addEventListener('lostpointercapture', up)
  handle.addEventListener('dblclick', () => (prev.style[side] = next.style[side] = ''))
  handle.addEventListener('keydown', (e) => {
    const [less, more] = across ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    const to = e.key === less ? value() - 5 : e.key === more ? value() + 5 : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : undefined
    if (to === undefined) return
    e.preventDefault()
    set(to)
  })
  // a clear outline: forced colours paint it, and drop the ring's shadow
  const focus = (on: boolean) => {
    handle.dataset.sFocus = on ? 'on' : 'off'
    handle.style.outline = on ? '2px solid transparent' : 'none'
  }
  handle.addEventListener('focus', () => focus(true))
  handle.addEventListener('blur', () => focus(false))
  return () => {
    seen.disconnect()
    grabs.delete(me)
    up()
  }
}

export default mount
