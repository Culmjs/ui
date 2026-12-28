// shadcn-context-menu: opens shadcn.context-menu's panel at the pointer (right-click, Shift+F10, the menu key, a long press), inside the window.
export default function mount(el: HTMLElement) {
  const area = el.querySelector<HTMLElement>('[data-s-side]')!
  const panel = el.querySelector<HTMLElement>('[popover]')!
  const more = el.querySelector<HTMLElement>(`[commandfor="${panel.id}"]`)
  const hint = area.querySelector('p')
  const stop = new AbortController()
  const on = (t: EventTarget, type: string, fn: (e: any) => void, o: AddEventListenerOptions = {}) => t.addEventListener(type, fn, { signal: stop.signal, ...o })
  if (more) more.style.display = 'none'
  if (hint?.textContent === 'Right click here' && matchMedia('(pointer: coarse)').matches) hint.textContent = 'Long press here'
  area.tabIndex = 0
  area.style.userSelect = 'none'
  area.style.setProperty('-webkit-touch-callout', 'none')
  panel.tabIndex = -1
  panel.style.outline = 'none'

  const open = (x: number, y: number) => {
    if (panel.matches(':popover-open')) panel.hidePopover()
    Object.assign(panel.style, { position: 'absolute', margin: '0', inset: 'auto', positionArea: 'none', positionTryFallbacks: 'none' })
    panel.showPopover()
    const w = panel.offsetWidth
    const h = panel.offsetHeight
    const vw = document.documentElement.clientWidth
    const vh = document.documentElement.clientHeight
    let side = area.dataset.sSide!
    if (side === 'right' && getComputedStyle(area).direction === 'rtl') side = 'left'
    // Base UI: side right, aligned at the start and 4 px along; a side with no room flips, then the menu is held 5 px inside
    if (side === 'right' && x + w > vw - 5) side = 'left'
    else if (side === 'left' && x - w < 5) side = 'right'
    else if (side === 'bottom' && y + h > vh - 5) side = 'top'
    else if (side === 'top' && y - h < 5) side = 'bottom'
    const sideways = side === 'right' || side === 'left'
    const left = side === 'right' ? x : side === 'left' ? x - w : x + 4
    const top = sideways ? y + 4 : side === 'top' ? y - h : y
    panel.style.left = `${Math.max(5, Math.min(left, vw - w - 5)) + scrollX}px`
    panel.style.top = `${Math.max(5, Math.min(top, vh - h - 5)) + scrollY}px`
    panel.style.transformOrigin = { right: 'top left', left: 'top right', bottom: 'top left', top: 'bottom left' }[side]!
    panel.focus({ preventScroll: true })
  }
  // a popover shown while a button or finger is down is light-dismissed by its release: show it again then
  const openHeld = (x: number, y: number) => {
    open(x, y)
    on(window, 'pointerup', () => setTimeout(() => panel.matches(':popover-open') || open(x, y), 50), { once: true })
  }
  const middle = () => {
    const r = area.getBoundingClientRect()
    open(r.left + r.width / 2, r.top + r.height / 2)
  }
  let press = 0
  let at = { x: 0, y: 0 }
  const cancel = () => clearTimeout(press)
  on(area, 'contextmenu', (e: MouseEvent) => {
    e.preventDefault()
    cancel()
    if (!e.clientX && !e.clientY) middle()
    else if (e.buttons) openHeld(e.clientX, e.clientY)
    else open(e.clientX, e.clientY)
  })
  on(panel, 'contextmenu', (e: Event) => e.preventDefault())
  // as Radix: the menu itself has the focus, and the first arrow goes to the first or last item (core's arrows move from an item only)
  on(panel, 'keydown', (e: KeyboardEvent) => {
    if (e.target !== panel || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const items = [...panel.querySelectorAll<HTMLElement>(':scope > * > button:not(:disabled)')]
    items[e.key === 'ArrowDown' || e.key === 'Home' ? 0 : items.length - 1]?.focus()
  })
  on(area, 'keydown', (e: KeyboardEvent) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return
    e.preventDefault()
    middle()
  })
  on(area, 'pointerdown', (e: PointerEvent) => {
    cancel()
    if (e.pointerType !== 'touch') return
    at = { x: e.clientX, y: e.clientY }
    press = window.setTimeout(() => openHeld(at.x, at.y), 500)
  })
  on(area, 'pointermove', (e: PointerEvent) => Math.hypot(e.clientX - at.x, e.clientY - at.y) > 10 && cancel())
  on(area, 'pointerup', cancel)
  on(area, 'pointercancel', cancel)
  return () => (cancel(), stop.abort())
}
