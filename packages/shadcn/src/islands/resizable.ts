import type { Mount } from './types.ts'

// One handle of shadcn.resizable: core has no splitter. The island holds only the handle (`data-s-handle`: "x" between columns, "y" between rows,
// "xr" between columns drawn mirrored, whose first panel is the one after it), so the panels beside it are core's own and hold any block.
// It sizes the first panel against the second, as a share of the group; the settings `min` and `max` bound its first panel, `name` names it.
// role=separator with the first panel's share as its value; drag, arrows (5 %), Home, End; a double click puts the sizes back. Right-to-left turns the drag and the arrows round, not Home and End.
const mount: Mount = (el, settings) => {
  const group = el.parentElement!
  const handle = el.querySelector<HTMLElement>('[data-s-handle]')
  const [prev, next] = [el.previousElementSibling, el.nextElementSibling] as (HTMLElement | null)[]
  if (!handle || !prev || !next) return
  const kind = handle.dataset.sHandle!
  const across = kind !== 'y'
  const [one, two] = kind === 'xr' ? [next, prev] : [prev, next]
  const side = across ? 'width' : 'height'
  const size = (p: Element) => p.getBoundingClientRect()[side]
  // does the first panel grow toward the pointer's start (left)
  const turned = () => across && (getComputedStyle(group).direction === 'rtl') !== (kind === 'xr')
  const min = Number(settings.min || 0)
  const max = Number(settings.max || 100)
  /** the two panels' sizes as shares of all the panels */
  const shares = () => {
    let all = 0
    for (const child of group.children) if (!child.querySelector(':scope > [data-s-handle]')) all += size(child)
    return { first: (size(one) / all) * 100, both: ((size(one) + size(two)) / all) * 100 }
  }
  const say = () => {
    const { first } = shares()
    if (Number.isFinite(first)) handle.setAttribute('aria-valuenow', String(Math.round(first)))
  }
  const set = (first: number) => {
    const { both } = shares()
    const at = Math.max(min, Math.min(first, max, both - min))
    one.style[side] = `${at}%`
    two.style[side] = `${both - at}%`
    say()
  }
  one.id ||= `resizable-${Math.random().toString(36).slice(2, 8)}`
  if (settings.name) handle.setAttribute('aria-label', String(settings.name))
  for (const [key, value] of Object.entries({ role: 'separator', tabindex: '0', 'aria-controls': one.id, 'aria-orientation': across ? 'vertical' : 'horizontal', 'aria-valuemin': `${min}`, 'aria-valuemax': `${max}` })) handle.setAttribute(key, value)
  Object.assign(handle.style, { position: 'relative', zIndex: '1', outline: 'none', touchAction: 'none', cursor: across ? 'ew-resize' : 'ns-resize' })
  // the line is 1 px; this takes the pointer 5 px either side of it
  const hit = document.createElement('span')
  hit.setAttribute('aria-hidden', 'true')
  Object.assign(hit.style, { position: 'absolute', inset: across ? '0 -5px' : '-5px 0' })
  handle.append(hit)
  // core holds a scrolling panel's wheel to itself; the page goes on at its end
  for (const p of [prev, next]) p.style.overscrollBehavior = 'auto'
  // the value also follows a window that changes, and a group that was hidden at the start
  const seen = new ResizeObserver(say)
  seen.observe(one)
  say()
  // the cursor stays while the pointer is away from the line
  const cursor = new CSSStyleSheet()
  cursor.replaceSync(`*{cursor:${handle.style.cursor}!important}`)
  let drag: { from: number; start: number; all: number; sign: number } | undefined
  const at = (e: PointerEvent) => (across ? e.clientX : e.clientY)
  const up = () => {
    drag = undefined
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== cursor)
  }
  handle.addEventListener('pointerdown', (e) => {
    if (e.button) return
    e.preventDefault()
    handle.focus()
    handle.setPointerCapture(e.pointerId)
    const { first } = shares()
    // the panels' length from both of them: the first may be shut
    drag = { from: at(e), start: first, all: ((size(one) + size(two)) / shares().both) * 100, sign: turned() ? -1 : 1 }
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, cursor]
  })
  handle.addEventListener('pointermove', (e) => drag && set(drag.start + ((drag.sign * (at(e) - drag.from)) / drag.all) * 100))
  handle.addEventListener('lostpointercapture', up)
  handle.addEventListener('dblclick', () => (prev.style[side] = next.style[side] = ''))
  handle.addEventListener('keydown', (e) => {
    const [less, more] = across ? (turned() ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight']) : ['ArrowUp', 'ArrowDown']
    const to = e.key === less ? shares().first - 5 : e.key === more ? shares().first + 5 : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : undefined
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
    up()
  }
}

export default mount
