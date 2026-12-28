// shadcn.select (blocks/select.ts): places the drawn list as Base UI does (@base-ui/react SelectPopup: the chosen item over the trigger inside 10 px of the window, the list shortened, grown as it is
// scrolled, under or over the trigger when there is no room) and works it by mouse and keyboard. With a native select in the trigger that select holds the choice, so it posts, resets and validates itself.
import type { Mount } from './types.ts'

const EDGE = 10
const mount: Mount = (el, settings) => {
  const q = (n: string) => el.querySelector<HTMLElement>(`[id$=".${n}"]`)!
  const [list, panel, up, down, label, error, trigger] = ['list', 'panel', 'up', 'down', 'lb', 'err', 'trigger'].map(q)
  const select = el.querySelector('select')
  const control = (select ?? q('btn')) as HTMLSelectElement
  if (!list || !control) return
  const rows = [...panel.querySelectorAll<HTMLElement>('[id*=".r"]')].filter((r) => /\.r\d+$/.test(r.id))
  const blank = settings.blank ? 1 : 0
  let at = (settings.at as number) ?? -1
  const chosen = () => (select ? (select.selectedIndex > 0 ? select.selectedIndex - 1 + blank : -1) : at)
  const words = (row: HTMLElement) => row.firstElementChild as HTMLElement
  const open = () => list.matches(':popover-open')

  const sync = () => {
    const i = chosen()
    rows.forEach((row, n) => {
      row.setAttribute('aria-selected', String(n === i))
      ;(row.lastElementChild as HTMLElement).style.opacity = n === i ? '1' : '0'
    })
    if (!select) {
      const real = i >= blank
      q('ph').style.display = real ? 'none' : 'block'
      q('chosen').style.display = real ? 'block' : 'none'
      if (real) q('chosen').textContent = words(rows[i]!).textContent
      // the button is named by the label and what it shows
      const names = [settings.label ? label : undefined, real ? q('chosen') : q('ph')].filter((e) => e?.textContent!.trim())
      // a combobox is not named by its content: with nothing on the page to name it by, the button's own words do
      if (names.length) control.setAttribute('aria-labelledby', names.map((e) => e!.id).join(' '))
      else {
        control.removeAttribute('aria-labelledby')
        control.setAttribute('aria-label', control.textContent!.trim())
      }
    }
  }

  if (!select) control.setAttribute('role', 'combobox')
  else if (settings.label) control.setAttribute('aria-labelledby', label.id)
  control.setAttribute('aria-haspopup', 'listbox')
  control.setAttribute('aria-expanded', 'false')
  control.setAttribute('aria-controls', panel.id)
  if (settings.invalid) {
    control.setAttribute('aria-invalid', 'true')
    control.setAttribute('aria-describedby', error.id)
  }
  panel.setAttribute('role', 'listbox')
  panel.setAttribute('aria-labelledby', settings.label ? label.id : control.id || (control.id = `${panel.id}c`))
  panel.tabIndex = -1
  // a flex column shrinks its thin separators away once it scrolls
  for (const part of panel.children) (part as HTMLElement).style.flexShrink = '0'
  // shows in forced colours alone: the edge of a list drawn with a shadow, and the lit row
  panel.style.outline = '1px solid transparent'
  panel.style.boxSizing = 'border-box'
  panel.style.scrollbarWidth = 'none'
  panel.style.overscrollBehavior = 'contain'
  for (const row of rows) {
    row.setAttribute('role', 'option')
    row.tabIndex = -1
    row.style.outline = 'none'
    row.style.outlineOffset = '-2px'
    words(row).style.flexShrink = '0'
    if (settings.rtl) {
      // the list is this module's alone to show: the check's room and its place change sides here, whatever the page's direction
      const css = getComputedStyle(row), check = row.lastElementChild as HTMLElement
      const [end, start] = [css.paddingRight, css.paddingLeft].sort((a, b) => parseFloat(b) - parseFloat(a)) as [string, string]
      row.style.paddingLeft = end
      row.style.paddingRight = start
      check.style.left = '8px'
      check.style.right = 'auto'
    }
  }
  let lit: HTMLElement | undefined
  const light = (row?: HTMLElement) => {
    if (lit) {
      lit.removeAttribute('data-s-x-lit')
      lit.style.outline = 'none'
    }
    lit = row
    if (row) {
      row.setAttribute('data-s-x-lit', 'on')
      row.style.outline = '2px solid transparent'
    }
  }
  const focus = (row?: HTMLElement, scroll?: boolean) => {
    if (!row) return
    row.focus({ preventScroll: true })
    light(row)
    if (!scroll) return
    // clear of the arrows that lie over the list's ends
    const r = row.getBoundingClientRect(), p = panel.getBoundingClientRect()
    if (r.top < p.top + 24) panel.scrollTop -= p.top + (row === rows[0] ? p.height : 24) - r.top
    else if (r.bottom > p.bottom - 24) panel.scrollTop += r.bottom - p.bottom + (row === rows[rows.length - 1] ? p.height : 24)
  }

  let height = 0, y = 0, anchored: 'top' | 'bottom' | '' = '', room = 0
  let full = 0
  const put = () => {
    list.style.top = `${y}px`
    panel.style.height = `${height}px`
    // a list that fits keeps the tree's clip: a scroller rounds its corners otherwise
    panel.style.overflowY = height < full ? 'auto' : ''
  }
  const arrows = () => {
    up.style.display = panel.scrollTop > 1 ? 'flex' : 'none'
    down.style.display = panel.scrollTop < panel.scrollHeight - panel.clientHeight - 1 ? 'flex' : 'none'
  }
  const place = (touch: boolean) => {
    Object.assign(list.style, { position: 'fixed', inset: 'auto', margin: '0', left: '0', top: '0', width: 'max-content',
      // the popper's fade is a transition of everything, which would glide the list to its place
      transitionProperty: 'opacity, scale, translate, display, overlay' })
    panel.style.height = 'auto'
    const t = trigger.getBoundingClientRect()
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight
    list.style.minWidth = `${Math.max(t.width, 144)}px`
    const w = list.offsetWidth
    full = panel.offsetHeight
    const row = rows[chosen()] ?? rows[0]
    const left = (x: number) => (list.style.left = `${Math.max(5, Math.min(x, vw - 5 - w))}px`)
    room = vh - EDGE * 2
    anchored = ''
    if (settings.position !== 'popper' && !touch && row) {
      const p = panel.getBoundingClientRect(), r = words(row).getBoundingClientRect()
      // where the words in the trigger start
      const css = select && getComputedStyle(select)
      // right to left the words' right ends are laid over each other
      const side = settings.rtl && !css ? 'right' : 'left'
      const from = css ? select!.getBoundingClientRect().left + parseFloat(css.borderLeftWidth) + parseFloat(css.paddingLeft) : trigger.firstElementChild!.getBoundingClientRect()[side]
      const ideal = room - t.bottom + t.height + (r.top + r.height / 2 - p.top - t.height / 2) + EDGE
      height = Math.min(room, ideal)
      const scroll = ideal - height
      const max = Math.max(0, full - height)
      const top = scroll >= max - 1
      if (top) height = Math.min(room, full) - (scroll - max)
      if (t.top >= 20 && t.bottom <= room - 20 && Math.ceil(height) + 1 >= Math.min(full, 100)) {
        anchored = top ? 'top' : 'bottom'
        if (!top) height = Math.max(100, height)
        y = top ? EDGE + (full >= room ? 0 : Math.max(0, room - ideal)) : vh - EDGE - height
        left(from - (r[side] - p.left))
        put()
        panel.scrollTop = top ? full : scroll
      }
    }
    if (!anchored) {
      const below = vh - t.bottom - 9, above = t.top - 9
      const under = full <= below || below >= above
      height = Math.min(full, under ? below : above)
      y = under ? t.bottom + 4 : t.top - 4 - height
      left(t.left + t.width / 2 - w / 2)
      put()
    }
  }

  let was = ''
  const lock = (on: boolean) => {
    const root = document.documentElement
    if (on) {
      was = root.style.cssText
      const bar = innerWidth - root.clientWidth
      root.style.overflow = 'hidden'
      if (bar) root.style.paddingRight = `${bar}px`
    } else root.style.cssText = was
  }
  let shown = false
  const show = (touch = false) => {
    if (open() || control.disabled) return
    list.showPopover({ source: control } as never)
    shown = true
    lock(true)
    control.setAttribute('aria-expanded', 'true')
    sync()
    place(touch)
    const row = rows[chosen()] ?? rows[0]
    focus(row, !anchored)
    arrows()
  }
  const closed = () => {
    if (!shown || open()) return
    shown = false
    stop()
    light()
    lock(false)
    control.setAttribute('aria-expanded', 'false')
  }
  const hide = () => {
    if (!open()) return
    list.hidePopover()
    closed()
    control.focus({ preventScroll: true })
  }
  const choose = (i: number) => {
    if (i < 0 || !rows[i]) return
    const before = chosen()
    if (select) select.selectedIndex = i + 1 - blank
    else at = i
    sync()
    if (i !== before) for (const type of ['input', 'change']) control.dispatchEvent(new Event(type, { bubbles: true }))
  }

  // letters typed one after another: the words that start with them; one letter again goes on to the next of them
  let typed = '', last = 0
  const match = (key: string, from: number) => {
    typed = performance.now() - last > 750 ? key : typed + key
    last = performance.now()
    const same = [...typed].every((ch) => ch === typed[0])
    const start = same ? from + 1 : Math.max(from, 0)
    for (let n = 0; n < rows.length; n++) {
      const i = (start + n) % rows.length
      if (i >= blank && words(rows[i]!).textContent!.toLocaleLowerCase().startsWith((same ? typed[0]! : typed).toLocaleLowerCase())) return i
    }
    return -1
  }
  const letter = (e: KeyboardEvent) => e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key !== ' ' || (typed && performance.now() - last <= 750))

  control.addEventListener('keydown', (e) => {
    if (letter(e)) {
      e.preventDefault()
      choose(match(e.key, chosen()))
    } else if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      show()
    }
  })
  let touch = false
  control.addEventListener('pointerdown', (e) => (touch = e.pointerType === 'touch'))
  // the browser's own list of a native select stays shut
  control.addEventListener('mousedown', (e) => e.preventDefault())
  control.addEventListener('click', () => {
    control.focus({ preventScroll: true })
    if (open()) hide()
    else show(touch)
    touch = false
  })
  label.addEventListener('click', () => control.focus())
  list.addEventListener('toggle', closed)
  list.addEventListener('keydown', (e) => {
    const i = rows.indexOf(lit!)
    const page = Math.max(1, Math.floor(height / (rows[0]?.offsetHeight || 32)) - 1)
    const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? 0 : i - 1, Home: 0, End: rows.length - 1, PageDown: i + page, PageUp: i - page }[e.key]
    if (to !== undefined) focus(rows[Math.max(0, Math.min(to, rows.length - 1))], true)
    else if (letter(e)) focus(rows[match(e.key, i)], true)
    else if (e.key === 'Enter' || e.key === ' ') {
      choose(i)
      hide()
    } else if (e.key === 'Escape' || e.key === 'Tab') hide()
    else return
    e.preventDefault()
    e.stopPropagation()
  })
  const rowOf = (e: Event) => rows.find((r) => r.contains(e.target as Node))
  panel.addEventListener('pointermove', (e) => {
    const row = rowOf(e)
    if (row && row !== lit) focus(row)
  })
  panel.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return
    light()
    panel.focus({ preventScroll: true })
  })
  // the lit row is the one with the focus
  panel.addEventListener('focusout', (e) => {
    if (!panel.contains(e.relatedTarget as Node)) light()
  })
  panel.addEventListener('click', (e) => {
    const row = rowOf(e)
    if (!row) return
    choose(rows.indexOf(row))
    hide()
  })
  // scrolling an aligned list makes it taller, up to the window, before the items move
  panel.addEventListener('scroll', () => {
    if (anchored && height < room) {
      const top = anchored === 'top'
      const grow = Math.min(top ? panel.scrollHeight - panel.clientHeight - panel.scrollTop : panel.scrollTop, room - height)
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
    arrow.setAttribute('aria-hidden', 'true')
    arrow.addEventListener('pointerenter', () => {
      stop()
      light()
      timer = setInterval(() => (panel.scrollTop += way * (rows[0]?.offsetHeight || 32)), 40)
    })
    arrow.addEventListener('pointerleave', stop)
  }
  const resize = () => hide()
  addEventListener('resize', resize)
  const reset = () => setTimeout(sync)
  select?.form?.addEventListener('reset', reset)
  select?.addEventListener('change', sync)
  sync()
  return () => {
    removeEventListener('resize', resize)
    select?.form?.removeEventListener('reset', reset)
    stop()
    if (shown) lock(false)
  }
}

export default mount
