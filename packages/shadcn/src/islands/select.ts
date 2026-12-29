// shadcn.select (blocks/select.ts): places the drawn list as Base UI does (@base-ui/react SelectPopup: the chosen item over the trigger inside 10 px of the window, the list shortened, grown as it is
// scrolled, under or over the trigger when there is no room) and works it by mouse and keyboard. With a native select in the trigger that select holds the choice, so it posts, resets and validates itself.
import type { Mount } from './types.ts'

const EDGE = 10
const LIT = 'data-s-x-lit'
const OPEN = 'aria-expanded'
const BY = 'aria-labelledby'
// short names for what is written many times: the minifier cannot shorten a DOM method's name, and the page's scripts have a ceiling
const set = (e: Element, name: string, value: string) => e.setAttribute(name, value)
const on = <E extends Event = Event>(e: EventTarget | null | undefined, type: string, f: (event: E) => unknown) => e?.addEventListener(type, f as EventListener)
const css = (e: Element, styles: Partial<CSSStyleDeclaration>) => Object.assign((e as HTMLElement).style, styles)
const px = (v: string) => parseFloat(v)
const box = (e: Element) => e.getBoundingClientRect()
const hold = (e: HTMLElement) => e.focus({ preventScroll: true })
// without case and accents, so that "s" finds São Paulo and "i" İstanbul
const lower = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const { max, min, floor, ceil, abs } = Math
const shows = (e: Element, yes: boolean, as = 'flex') => css(e, { display: yes ? as : 'none' })
const halt = (e: Event) => e.preventDefault()
// the open Selects and how to close each: one is open at a time, and the page's scroll lock has one owner (each saving the page's style for itself, the second saved the first one's lock and put it back for good)
const holders = new Map<Element, () => void>()
// only what the lock writes is kept: what else the page puts on <html> while a list is open stays
let was: string[]
const mount: Mount = (el, settings) => {
  const q = (n: string) => el.querySelector<HTMLElement>(`[id$=".${n}"]`)!
  const [list, panel, up, down, label, error, trigger, ph, shownWords] = 'list panel up down lb err trigger ph chosen'.split(' ').map(q)
  const select = el.querySelector('select')
  const control = (select ?? q('btn')) as HTMLSelectElement
  if (!list) return
  const rows = [...panel.querySelectorAll<HTMLElement>('[id*=".r"]')].filter((r) => /\.r\d+$/.test(r.id))
  const blank = +!!settings.blank
  // the direction the words really have: the setting, or the page's own
  const rtl = !!settings.rtl || getComputedStyle(el).direction === 'rtl'
  const popper = settings.position === 'popper'
  // a struck item (`~~Grapes~~`) is drawn, but not chosen by any way, and the native select has no option for it
  const struck = String(settings.off ?? '').split(' ')
  const able = rows.filter((_, i) => !struck.includes(`${i}`))
  const ny = !!settings.ny
  // room for the chevron or the check changes sides here, whatever the page's direction
  const flip = (e: Element) => {
    const { paddingLeft: a, paddingRight: b } = getComputedStyle(e)
    if (px(b) > px(a)) css(e, { paddingLeft: b, paddingRight: a })
  }
  if (settings.rtl) {
    if (select) trigger!.dir = 'rtl'
    // the button's own unseen chevron would show in forced colours
    else shows(control.firstElementChild!, false)
  }
  if (rtl && select) flip(select)
  // core writes its own cursor on a disabled control, and a field's `cursor` goes to its label
  if (select) css(select, { cursor: select.disabled ? 'not-allowed' : 'default' })
  let at = settings.at as number
  // the native select on its empty choice is the placeholder's row, where the list has one
  const chosen = () => (select ? rows.indexOf(able[select.selectedIndex - 1 + blank]!) : at)
  const words = (row: HTMLElement) => row.firstElementChild as HTMLElement
  const open = () => list.matches(':popover-open')

  const sync = () => {
    const i = chosen()
    rows.forEach((row, n) => {
      set(row, 'aria-selected', String(n === i))
      css(row.lastElementChild!, { opacity: n === i ? '1' : '0' })
    })
    if (select) set(el, 'data-s-x-none', `${!select.selectedIndex}`)
    else {
      const real = i >= blank
      // the tree's one line cut with dots is a `-webkit-box`: any other display would let long words wrap out of the trigger
      shows(ph!, !real, '-webkit-box')
      shows(shownWords!, real, '-webkit-box')
      if (real) shownWords!.textContent = words(rows[i]!).textContent
      // the button is named by the label and what it shows
      const names = [settings.label ? label : undefined, real ? shownWords! : ph].filter((e) => e?.textContent!.trim())
      // a combobox is not named by its content: with nothing on the page to name it by, the button's own words do
      if (names.length) set(control, BY, names.map((e) => e!.id).join(' '))
      else {
        control.removeAttribute(BY)
        set(control, 'aria-label', control.textContent!.trim())
      }
    }
  }

  if (!select) set(control, 'role', 'combobox')
  else if (settings.label) set(control, BY, label.id)
  set(control, 'aria-haspopup', 'listbox')
  set(control, OPEN, 'false')
  set(control, 'aria-controls', panel.id)
  if (settings.invalid) {
    set(control, 'aria-invalid', 'true')
    set(control, 'aria-describedby', error.id)
  }
  set(panel, 'role', 'listbox')
  set(panel, BY, settings.label ? label.id : control.id || (control.id = `${panel.id}c`))
  panel.tabIndex = -1
  // a flex column shrinks its thin separators away once it scrolls
  for (const part of panel.children) css(part, { flexShrink: '0' })
  // the outline shows in forced colours alone: the edge of a list drawn with a shadow
  css(panel, { outline: '1px solid transparent', boxSizing: 'border-box', scrollbarWidth: 'none' })
  // a heading names its group, so a reader is told which one an item is in
  for (const head of panel.querySelectorAll('[id$="l"]')) {
    set(head.parentElement!, 'role', 'group')
    set(head.parentElement!, BY, head.id)
  }
  for (const row of rows) {
    set(row, 'role', 'option')
    if (!able.includes(row)) set(row, 'aria-disabled', 'true')
    row.tabIndex = -1
    css(row, { outline: 'none' })
    css(words(row), { flexShrink: '0' })
    if (rtl) {
      flip(row)
      css(row.lastElementChild!, { left: '8px', right: 'auto' })
    }
  }
  const root = document.documentElement
  // what lies behind the open list, as Base UI's modal backdrop: a press outside closes the list and nothing else (not the trigger again, another trigger, or the dialog around it)
  const veil = document.createElement('div')
  css(veil, { position: 'absolute', inset: '-200vmax', zIndex: '-1' })
  veil.ariaHidden = 'true'
  const rowHeight = () => rows[0]?.offsetHeight || 32
  const current = () => rows[chosen()] ?? able[0]
  let lit: HTMLElement | undefined
  const light = (row?: HTMLElement) => {
    if (lit) {
      lit.removeAttribute(LIT)
      lit.style.outline = 'none'
    }
    lit = row
    if (row) {
      set(row, LIT, 'on')
      row.style.outline = '2px solid transparent'
    }
  }
  const focus = (row?: HTMLElement, scroll?: boolean) => {
    if (!row) return
    hold(row)
    light(row)
    if (!scroll) return
    // clear of the arrows that lie over the list's ends
    const r = box(row), p = box(panel)
    if (r.top < p.top + 24) panel.scrollTop -= p.top + (row === rows[0] ? p.height : 24) - r.top
    else if (r.bottom > p.bottom - 24) panel.scrollTop += r.bottom - p.bottom + (row === rows[rows.length - 1] ? p.height : 24)
  }

  let height = 0, y = 0, anchored: 'top' | 'bottom' | '' = '', room = 0
  let full = 0
  const put = () => {
    list.style.top = `${y}px`
    panel.style.height = `${height}px`
    // a list that fits keeps the tree's clip: a scroller rounds its corners otherwise
    panel.style.overflow = height < full ? 'hidden auto' : ''
  }
  // how far the list can scroll
  const reach = () => panel.scrollHeight - panel.clientHeight
  const arrows = () => {
    shows(up!, panel.scrollTop > 1)
    shows(down!, panel.scrollTop < reach() - 1)
  }
  const place = (touch: boolean) => {
    const t = box(trigger)
    const vw = root.clientWidth, vh = root.clientHeight
    // nova and rhea: as wide as the trigger, long words cut; new-york: as wide as its words. Never under shadcn's minimum
    const least = max(t.width, ny ? 128 : 144)
    css(list, { position: 'fixed', inset: '0 auto auto 0', margin: '0', width: ny ? 'max-content' : `${least}px`, minWidth: `${least}px`, maxWidth: `${vw - 10}px`,
      // the popper's motion is a transition of everything, which would glide the list to its place
      transitionProperty: 'opacity,transform,display,overlay' })
    panel.style.height = 'auto'
    const w = list.offsetWidth
    full = panel.offsetHeight
    const row = current()
    const left = (x: number) => (list.style.left = `${max(5, min(x, vw - 5 - w))}px`)
    room = vh - EDGE * 2
    anchored = ''
    // the room under the trigger, and over it
    const below = vh - t.bottom - 9, above = t.top - 9
    if (!popper && !touch && row) {
      const p = box(panel), r = box(words(row))
      // where the words in the trigger start: right to left the words' right ends are laid over each other
      const side = rtl ? 'right' : 'left'
      const field = select && getComputedStyle(select)
      const from = field
        ? box(select!)[side] + (rtl ? -px(field.borderRightWidth) - px(field.paddingRight) : px(field.borderLeftWidth) + px(field.paddingLeft))
        : box(trigger.firstElementChild!)[side]
      const ideal = room - t.bottom + t.height + (r.top + r.height / 2 - p.top - t.height / 2) + EDGE
      height = min(room, ideal)
      const scroll = ideal - height
      // shadcn's `max-h-(--available-height)` (nova, rhea): no taller than the room the popper has, wherever it stands
      const cap = ny ? room : full <= below ? below : max(below, above)
      const most = max(0, full - min(height, cap))
      const top = scroll >= most - 1
      if (top) height = min(room, full) - (scroll - most)
      if (t.top >= 20 && t.bottom <= room - 20 && ceil(height) + 1 >= min(full, 100)) {
        anchored = top ? 'top' : 'bottom'
        if (!top) height = max(100, height)
        y = top ? EDGE + (full >= room ? 0 : max(0, room - ideal)) : vh - EDGE - height
        left(from - (r[side] - p.left))
        height = min(height, (room = min(room, cap)))
        put()
        panel.scrollTop = top ? full : scroll
      }
    }
    if (!anchored) {
      const under = below >= min(full, above)
      height = min(full, under ? below : above)
      y = under ? t.bottom + 4 : t.top - 4 - height
      left(t.left + t.width / 2 - w / 2)
      put()
    }
  }

  const lock = (on: boolean) => {
    if (!on) {
      if (holders.delete(el) && !holders.size) [root.style.overflow, root.style.paddingRight] = was
      return
    }
    if (!holders.size) {
      was = [root.style.overflow, root.style.paddingRight]
      const bar = innerWidth - root.clientWidth
      root.style.overflow = 'hidden'
      if (bar) root.style.paddingRight = `${bar}px`
    }
    holders.set(el, hide)
  }
  let shown = false
  const show = (touch = false) => {
    if (open() || control.disabled) return
    for (const close of [...holders.values()]) close()
    list.showPopover({ source: control } as never)
    shown = true
    lock(true)
    set(control, OPEN, 'true')
    // Chrome tells a native select's state by its own list, which stays shut: a button's it takes from the attribute
    if (select) set(control, 'role', 'button')
    sync()
    place(touch)
    const row = current()
    // with no row to take it, the focus still has to be in the list: Escape and Tab are heard there
    if (row) focus(row, !anchored)
    else hold(panel)
    arrows()
    // new-york's list over the trigger fades in and grows from 95 % around the chosen item (Radix item-aligned); it closes at once
    if (ny && anchored && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      list.style.transformOrigin = `50% ${row ? box(row).top + box(row).height / 2 - box(list).top : 0}px`
      list.animate({ opacity: [0, 1], scale: [0.95, 1] }, { duration: 150, easing: 'ease' })
    }
  }
  const closed = () => {
    if (!shown || open()) return
    shown = false
    stop()
    light()
    lock(false)
    set(control, OPEN, 'false')
    select?.removeAttribute('role')
    // closed by the browser with the focus nowhere: back on the control, as live
    if (document.activeElement === document.body) hold(control)
  }
  const hide = () => {
    if (!open()) return
    list.hidePopover()
    closed()
    hold(control)
  }
  const choose = (i: number) => {
    if (!able.includes(rows[i]!)) return
    const before = chosen()
    if (select) select.selectedIndex = able.indexOf(rows[i]!) + 1 - blank
    else at = i
    sync()
    if (i !== before) for (const type of ['input', 'change']) control.dispatchEvent(new Event(type, { bubbles: true }))
  }

  // letters typed one after another: the words that start with them; one letter again goes on to the next of them
  let typed = '', last = 0
  const match = (key: string, from: number) => {
    typed = Date.now() - last > 750 ? key : typed + key
    last = Date.now()
    const same = typed === typed[0]!.repeat(typed.length)
    const start = same ? from + 1 : max(from, 0)
    for (let n = 0; n < rows.length; n++) {
      const i = (start + n) % rows.length
      if (i >= blank && able.includes(rows[i]!) && lower(words(rows[i]!).textContent!).startsWith(lower(same ? typed[0]! : typed))) return i
    }
    return -1
  }
  const letter = (e: KeyboardEvent) => e.key.length === 1 && !(e.ctrlKey || e.metaKey || e.altKey) && (e.key !== ' ' || (typed && Date.now() - last <= 750))

  on(control, 'keydown', (e: KeyboardEvent) => {
    if (letter(e)) {
      halt(e)
      choose(match(e.key, chosen()))
    } else if (/^(Enter| |Arrow[DU])/.test(e.key)) {
      halt(e)
      show()
    }
  })
  const rowOf = (e: Event) => rows.find((r) => r.contains(e.target as Node))
  const pick = (row?: HTMLElement) => {
    if (!row || !able.includes(row)) return
    choose(rows.indexOf(row))
    hide()
  }
  let touch = false
  // shadcn's opens as the mouse goes down, so that press, drag and release choose
  let press: PointerEvent | undefined
  on(control, 'pointerdown', (e: PointerEvent) => {
    touch = e.pointerType === 'touch'
    if (e.pointerType !== 'mouse' || e.button || e.ctrlKey) return
    show()
    press = open() ? e : undefined
  })
  const release = (e: PointerEvent) => {
    const from = press
    press = undefined
    if (!from || e.type === 'pointercancel') return
    const x = abs(e.clientX - from.clientX), y = abs(e.clientY - from.clientY)
    const row = rowOf(e)
    if (row) {
      // the list may open under the pointer: a plain click chooses nothing (Radix asks for a drag, Base UI for a drag or 400 ms)
      if (ny ? x > 10 || y > 10 : y >= 8 || e.timeStamp - from.timeStamp >= 400) pick(row)
    } else if (e.target === veil || !list.contains(e.target as Node)) {
      const t = box(trigger)
      if (e.clientX < t.left || e.clientX > t.right || e.clientY < t.top || e.clientY > t.bottom) hide()
    }
  }
  const ends = ['pointerup', 'pointercancel']
  for (const type of ends) addEventListener(type, release as EventListener)
  // not light-dismissed: a popover opened as the mouse goes down is closed again as it comes up. The layer behind and the keys close it.
  // Android's Back does not close it, as it does not close shadcn's (no popover or CloseWatcher there)
  list.popover = 'manual'
  // a press on an arrow or a heading leaves the focus, and so Escape, in the list
  on(list, 'mousedown', halt)
  on(list, 'pointerdown', () => (press = undefined))
  on(veil, 'click', hide)
  // the popper leaves as it came but without the slide: fade and 95 % alone. Core's closed look is 8 px back, which would be a jump
  on(list, 'beforetoggle', (e: ToggleEvent) => {
    const closing = e.newState === 'closed'
    list.style.transform = closing ? 'scale(.95)' : ''
    // in the list only while it is open: nothing is added to the page at rest
    if (closing) veil.remove()
    else list.append(veil)
  })
  // the browser's own list of a native select stays shut
  on(control, 'mousedown', halt)
  on(control, 'click', () => {
    hold(control)
    if (open()) hide()
    else show(touch)
    touch = false
  })
  on(label, 'click', () => control.focus())
  on(list, 'toggle', closed)
  on(list, 'keydown', (e: KeyboardEvent) => {
    // Base UI's arrows stop on a struck item, Radix's pass it
    const keys = ny ? able : rows
    const i = keys.indexOf(lit!)
    const page = floor(height / rowHeight()) - 1 || 1
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: keys.length - 1, PageDown: i + page, PageUp: i - page }[e.key]
    if (to !== undefined) focus(keys[max(0, min(to, keys.length - 1))], true)
    else if (letter(e)) focus(rows[match(e.key, rows.indexOf(lit!))], true)
    else if (e.key === 'Enter' || e.key === ' ') pick(lit)
    else if (e.key === 'Escape' || e.key === 'Tab') hide()
    else return
    halt(e)
    e.stopPropagation()
  })
  on(panel, 'pointermove', (e: PointerEvent) => {
    const row = rowOf(e)
    if (row && row !== lit && able.includes(row)) focus(row)
  })
  on(panel, 'pointerleave', (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    light()
    hold(panel)
  })
  // the lit row is the one with the focus
  on(panel, 'focusout', (e: FocusEvent) => {
    if (!panel.contains(e.relatedTarget as Node)) light()
  })
  on(panel, 'click', (e) => pick(rowOf(e)))
  // scrolling an aligned list makes it taller, up to the window, before the items move
  on(panel, 'scroll', () => {
    if (anchored && height < room) {
      const top = anchored === 'top'
      const grow = min(top ? reach() - panel.scrollTop : panel.scrollTop, room - height)
      if (grow > 1) {
        height += grow
        if (!top) y -= grow
        put()
        panel.scrollTop = top ? panel.scrollHeight : 0
      }
    }
    arrows()
  })
  let timer: ReturnType<typeof setInterval> | undefined
  const stop = () => clearInterval(timer)
  for (const [arrow, way] of [[up, -1], [down, 1]] as const) {
    on(arrow, 'pointerenter', () => {
      stop()
      light()
      timer = setInterval(() => (panel.scrollTop += way * (rowHeight())), 40)
    })
    on(arrow, 'pointerleave', stop)
  }
  addEventListener('resize', hide)
  const reset = () => setTimeout(sync)
  on(select?.form, 'reset', reset)
  on(select, 'change', sync)
  sync()
  return () => {
    removeEventListener('resize', hide)
    for (const type of ends) removeEventListener(type, release as EventListener)
    select?.form?.removeEventListener('reset', reset)
    stop()
    lock(false)
    veil.remove()
    select?.removeAttribute('role')
  }
}

export default mount
