// shadcn-context-menu: opens shadcn.context-menu's panel at the pointer (right-click, Shift+F10, the menu key, a long press), inside the window.
export default function mount(el: HTMLElement) {
  // the area is the island's sibling, not inside it: what a site puts there may run scripts of its own
  const area = el.parentElement!.querySelector<HTMLElement>(':scope > [data-s-side]')!
  const panel = el.querySelector<HTMLElement>('[popover]')!
  const stop = new AbortController()
  const on = (t: EventTarget, type: string, fn: (e: any) => void, o: AddEventListenerOptions = {}) => t.addEventListener(type, fn, { signal: stop.signal, ...o })
  area.tabIndex = 0
  area.style.userSelect = 'none'
  area.style.setProperty('-webkit-touch-callout', 'none')
  // a touch screen shows the area's second words (the owner's parts are added after the kit's)
  const [rightClick, longPress] = area.querySelectorAll<HTMLElement>(':scope > p')
  if (longPress && matchMedia('(pointer: coarse)').matches) (rightClick.style.display = 'none'), (longPress.style.display = 'block')
  const actions = area.querySelector<HTMLElement>(':scope > button')
  if (actions) actions.style.pointerEvents = 'none'
  panel.tabIndex = -1
  panel.style.outline = 'none'

  const open = (x: number, y: number) => {
    if (panel.matches(':popover-open')) panel.hidePopover()
    Object.assign(panel.style, { position: 'absolute', margin: '0', inset: 'auto', positionArea: 'none', positionTryFallbacks: 'none' })
    panel.style.maxHeight = panel.style.overflowY = ''
    panel.showPopover()
    const vh = document.documentElement.clientHeight
    // a menu taller than the window scrolls (only then: a scrolling box greys the check marks' edges)
    if (panel.offsetHeight > vh - 10) Object.assign(panel.style, { maxHeight: `${vh - 10}px`, overflowY: 'auto' })
    const w = panel.offsetWidth
    const h = panel.offsetHeight
    const vw = document.documentElement.clientWidth
    let side = area.dataset.sSide!
    if (side === 'end') side = getComputedStyle(area).direction === 'rtl' ? 'left' : 'right'
    // side right, aligned at the start and 4 px along; a side with no room flips (Radix; `data-s-edge`) and the menu is held 5 px inside (Base only holds it)
    if (side === 'right' && x + w > vw - 5) side = area.dataset.sEdge ? 'left' : side
    else if (side === 'left' && x - w < 5) side = area.dataset.sEdge ? 'right' : side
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
  const item = (e: Event) => (e.target as Element).closest?.<HTMLElement>('[popover] button:not(:disabled)')
  // a popover shown while a button or finger is down is light-dismissed by its release: show it again then.
  // As on a Mac, the right button may be dragged to a row and released there
  const openHeld = (x: number, y: number) => {
    open(x, y)
    const release = (e: PointerEvent) => {
      const row = panel.contains(e.target as Node) && e.button === 2 && Math.hypot(e.clientX - x, e.clientY - y) > 8 ? item(e) : null
      setTimeout(() => (row ? row.click() : panel.matches(':popover-open') || open(x, y)), 50)
    }
    on(window, 'pointerup', release, { once: true })
  }
  const middle = () => {
    const r = area.getBoundingClientRect()
    open(r.left + r.width / 2, r.top + r.height / 2)
  }
  let press = 0
  let at = { x: 0, y: 0 }
  const cancel = () => clearTimeout(press)
  on(area, 'contextmenu', (e: MouseEvent) => {
    if (e.defaultPrevented) return // a menu inside this one took it
    e.preventDefault()
    cancel()
    if (!e.clientX && !e.clientY) middle()
    else if (e.buttons) openHeld(e.clientX, e.clientY)
    else open(e.clientX, e.clientY)
  })
  on(panel, 'contextmenu', (e: Event) => e.preventDefault())
  // the browser's light dismiss leaves the right button alone
  on(document, 'contextmenu', (e: Event) => !panel.matches(':popover-open') || el.contains(e.target as Node) || area.contains(e.target as Node) || panel.hidePopover(), { capture: true })
  // core moves the focus with the pointer from one row to another, not from the menu itself
  on(panel, 'pointermove', (e: PointerEvent) => e.pointerType !== 'touch' && (e.buttons || document.activeElement === panel) && item(e)?.focus({ preventScroll: true }))
  // a disabled row takes no focus, so the row before it would stay lit under a pointer that left it: the menu takes it back
  on(panel, 'pointermove', (e: PointerEvent) => e.pointerType !== 'touch' && (e.target as Element).closest('button:disabled') && panel.focus({ preventScroll: true }))
  // a right-to-left menu on a left-to-right page: the side arrows change places before core (on the document) reads them
  on(panel, 'keydown', (e: KeyboardEvent) => {
    const other = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }[e.key]
    if (!other || !e.isTrusted || area.dataset.sReading !== 'rtl' || getComputedStyle(panel).direction === 'rtl') return
    e.preventDefault()
    e.stopPropagation()
    e.target!.dispatchEvent(new KeyboardEvent('keydown', { key: other, bubbles: true, cancelable: true }))
  })
  // the menu holds the focus until it closes
  on(panel, 'keydown', (e: KeyboardEvent) => e.key === 'Tab' && e.preventDefault())
  // as Radix: the menu itself has the focus, and the first arrow goes to the first or last item (core's arrows move from an item only)
  on(panel, 'keydown', (e: KeyboardEvent) => {
    if (e.target !== panel || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    // the menu's own rows, a submenu's trigger among them however deep it stands
    const items = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter((b) => b.closest('[popover]') === panel)
    items[e.key === 'ArrowDown' || e.key === 'Home' ? 0 : items.length - 1]?.focus()
  })
  on(area, 'keydown', (e: KeyboardEvent) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return
    e.preventDefault()
    middle()
  })
  on(area, 'pointerdown', (e: PointerEvent) => {
    cancel()
    if (e.pointerType !== 'touch' || (e as { held?: boolean }).held) return
    ;(e as { held?: boolean }).held = true
    at = { x: e.clientX, y: e.clientY }
    press = window.setTimeout(() => openHeld(at.x, at.y), 500)
  })
  on(area, 'pointermove', (e: PointerEvent) => Math.hypot(e.clientX - at.x, e.clientY - at.y) > 10 && cancel())
  on(area, 'pointerup', cancel)
  on(area, 'pointercancel', cancel)
  return () => (cancel(), stop.abort())
}
