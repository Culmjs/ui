// The handles of shadcn.resizable: core has no splitter. A handle (`data-s-handle`, "x" between columns, "y" between rows) sizes the panel before it against the panel after it, as a share of the group; the group's `data-s-min` and `data-s-max` bound it.
// role=separator with the first panel's share as its value; drag, arrows (5 %), Home, End; a double click puts the sizes back. Right-to-left turns the drag and the arrows round, not Home and End.
export default function mount(el: HTMLElement) {
  const stop = new AbortController()
  const on = (t: EventTarget, type: string, f: (e: any) => void) => t.addEventListener(type, f, { signal: stop.signal })
  // one island to a handle: the panels are its siblings, outside it, so that what a site puts in them may run scripts of its own
  const handle = el.querySelector<HTMLElement>('[data-s-handle]')!
  const group = el.parentElement!
  const [prev, next] = [el.previousElementSibling, el.nextElementSibling] as HTMLElement[]
  const across = handle.dataset.sHandle === 'x'
  const side = across ? 'width' : 'height'
  const size = (p: HTMLElement) => p.getBoundingClientRect()[side]
  const rtl = () => across && getComputedStyle(group).direction === 'rtl'
  /** the two panels' sizes as shares of everything but the handles */
  const shares = () => {
    let all = 0
    for (const child of group.children as Iterable<HTMLElement>) if (!child.querySelector(':scope > [data-s-handle]')) all += size(child)
    return { first: (size(prev) / all) * 100, both: ((size(prev) + size(next)) / all) * 100 }
  }
  const say = (first: number) => handle.setAttribute('aria-valuenow', String(Math.round(first)))
  const set = (first: number) => {
    const { both } = shares()
    const limits = group.closest<HTMLElement>('[data-s-min]')?.dataset
    const min = Number(limits?.sMin ?? 0)
    const at = Math.max(min, Math.min(first, Number(limits?.sMax ?? 100), both - min))
    prev.style[side] = `${at}%`
    next.style[side] = `${both - at}%`
    say(at)
  }
  prev.id ||= `resizable-${Math.random().toString(36).slice(2, 8)}`
  for (const [name, value] of Object.entries({ role: 'separator', tabindex: '0', 'aria-label': 'Resize', 'aria-controls': prev.id, 'aria-orientation': across ? 'vertical' : 'horizontal', 'aria-valuemin': '0', 'aria-valuemax': '100' })) handle.setAttribute(name, value)
  handle.style.outline = 'none'
  say(shares().first)
  // the line is 1 px; this takes the pointer 4 px either side of it
  const hit = document.createElement('span')
  hit.setAttribute('aria-hidden', 'true')
  Object.assign(hit.style, { position: 'absolute', zIndex: '1', touchAction: 'none', cursor: across ? 'ew-resize' : 'ns-resize', inset: across ? '0 -4px' : '-4px 0' })
  handle.append(hit)
  on(hit, 'pointerdown', (down: PointerEvent) => {
    if (down.button) return
    down.preventDefault()
    hit.setPointerCapture(down.pointerId)
    const at = (e: PointerEvent) => (across ? (rtl() ? -e.clientX : e.clientX) : e.clientY)
    const from = at(down)
    const start = shares().first
    const all = size(prev) / (start / 100)
    hit.onpointermove = (e) => set(start + ((at(e) - from) / all) * 100)
    hit.onlostpointercapture = () => (hit.onpointermove = null)
  })
  on(hit, 'dblclick', () => {
    prev.style[side] = next.style[side] = ''
    say(shares().first)
  })
  on(handle, 'keydown', (e: KeyboardEvent) => {
    const back = across ? (rtl() ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const on = across ? (rtl() ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    const to = e.key === back ? shares().first - 5 : e.key === on ? shares().first + 5 : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : undefined
    if (to === undefined) return
    e.preventDefault()
    set(to)
  })
  on(handle, 'focus', () => handle.matches(':focus-visible') && (handle.dataset.sFocus = 'on'))
  on(handle, 'blur', () => (handle.dataset.sFocus = 'off'))
  return () => stop.abort()
}
