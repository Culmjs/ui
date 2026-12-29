// The behaviour of the calendar the blocks draw (blocks/calendar.ts): it finds the drawn nodes by id and writes their words, classes and `display`. The keyboard is react-day-picker's.
import { add, addMonths, dayKind, day, digits, format, grid, iso, label, localeOf, mark, monthName, monthStart, parseIso, parsePicked, pick, pickedText, pickerText, same, shiftMonths, startOfWeek, title, weekNumber, yearName, type Cal, type Mode, type Picked } from './dates.ts'

/** Returns what takes its listeners back. */
const colour = (name: string) => `var(--s-c-shadcn-${name})`

export function calendar(el: HTMLElement, s: Record<string, unknown>): () => void {
  // `today`, `12` (of this month) and `02-12` (of this year) stand for the visitor's own dates, by their clock; a day the month lacks chooses nothing
  const now = iso(new Date())
  for (const k of ['selected', 'month', 'booked', 'min', 'max'])
    if (s[k]) s[k] = String(s[k]).replace(/today|(?<![-\d])(\d\d-)?\d\d(?![-\d])/g, (m) => (m === 'today' ? now : now.slice(0, 10 - m.length) + m)).slice(0, k === 'month' ? 7 : undefined)
  const $ = <T extends HTMLElement = HTMLElement>(part: string) => el.querySelector<T>(`[id$=".${part}"]`)!
  const calendar = String(s.calendar || 'gregory')
  const locale = localeOf(s.locale) ?? (calendar === 'persian' ? 'fa-IR' : 'en-US')
  const c: Cal = { calendar, locale, weekStart: s.weekStart === undefined || s.weekStart === '' ? (calendar === 'persian' ? 6 : 0) : Number(s.weekStart) }
  const mode = (s.mode || 'single') as Mode
  let count = 0
  while ($(`m${count}t`)) count++
  const dropdown = !!$('m0mm')
  const monthStyle = s.longMonth ? 'long' : 'short'
  const booked = new Set(String(s.booked || '').split(','))
  const thisYear = new Date().getFullYear()
  // with dropdowns react-day-picker runs from a hundred years back to the end of this year, and draws no day outside that
  const min = parseIso(s.min) ?? (dropdown ? parseIso(`${thisYear - 100}-01-01`) : undefined)
  const max = parseIso(s.max) ?? (dropdown ? parseIso(`${thisYear}-12-31`) : undefined)
  const out = (d: Date) => (!!min && iso(d) < iso(min)) || (!!max && iso(d) > iso(max))
  const disabled = (d: Date) => out(d) || booked.has(iso(d))

  const first = parsePicked(mode, s.selected)
  let chosen = first
  const chosenDay = () => (mode === 'range' ? chosen.from : chosen.dates[0])
  // no month set: the month of the chosen day, else this month
  const home = () => monthStart(parseIso(s.month) ? add(parseIso(s.month)!, 14) : (chosenDay() ?? new Date()), c)
  let month = home()
  let active: Date | undefined

  const visible = (d: Date) => Array.from({ length: count }, (_, i) => addMonths(month, i, c)).some((m) => same(m, monthStart(d, c)))
  /** The one day in the Tab order. */
  const stop = () => {
    for (const d of [active, chosenDay(), new Date()]) if (d && visible(d) && !disabled(d)) return d
    let d = month
    while (disabled(d) && same(monthStart(add(d, 1), c), month)) d = add(d, 1)
    return d
  }

  // the ring the kit's fields have, on the box drawn around a control of the browser's
  const ring = (control: HTMLElement, box: HTMLElement) => {
    control.onfocus = () => control.matches(':focus-visible') && (box.style.boxShadow = `0 0 0 3px color-mix(in oklab, ${colour('ring')} 50%, transparent)`)
    control.onblur = () => (box.style.boxShadow = '')
  }
  // the dropdowns are the browser's own selects, clear over the drawn words, as shadcn has them
  const selects: HTMLSelectElement[] = []
  if (dropdown)
    for (let i = 0; i < count; i++)
      for (const [part, name] of [['mm', s.monthLabel], ['yy', s.yearLabel]] as [string, string][]) {
        const pill = $(`m${i}${part}`)
        const select = document.createElement('select')
        select.ariaLabel = name
        select.style.cssText = 'position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;background:' + colour('popover') + ';color:' + colour('popover-foreground')
        select.onchange = () => {
          month = addMonths(month, part === 'mm' ? +select.value - monthNumber(addMonths(month, i, c)) : (+select.value - yearNumber(addMonths(month, i, c))) * 12, c)
          render()
        }
        ring(select, pill)
        pill.append(select)
        selects.push(select)
      }
  const number = (d: Date, part: 'month' | 'year') => parseInt(format(d, 'en-US-u-nu-latn', calendar, { [part]: 'numeric' }), 10)
  const monthNumber = (d: Date) => number(d, 'month')
  const yearNumber = (d: Date) => number(d, 'year')
  const options = (select: HTMLSelectElement, all: [number, string][], value: number) => {
    select.replaceChildren(...all.map(([v, t]) => new Option(t, String(v), false, v === value)))
  }

  // the block's own date field is what the form posts: out of sight and of the Tab order, and words where it holds several days
  const posted = el.parentElement!.querySelector(':scope > label > input') as HTMLInputElement | null
  if (posted) {
    if (mode !== 'single') posted.type = 'text'
    posted.defaultValue = pickedText(mode, first)
    posted.tabIndex = -1
    Object.assign(posted.closest('label')!.style, { opacity: '0', pointerEvents: 'none' })
  }

  // a date picker: the month stands in a popover, under a button that says what is chosen
  const trigger = $('pick')
  // a date picker's words before a date, its form of date, whether a chosen day shuts it, the words after each day
  const [blank, form, close, ends] = String(s.pick).split('|')
  const panel = $('panel')
  if (panel) {
    // opened: the month of the chosen day again, and the focus on the first control, as shadcn's popover has it
    $('m0prev').autofocus = true
    panel.ontoggle = () => ((month = home()), render())
  }

  function render() {
    const tab = stop()
    const today = new Date()
    for (let i = 0; i < count; i++) {
      const start = addMonths(month, i, c)
      const { weeks, used } = grid(start, c)
      const text = title(start, c)
      const table = $(`m${i}t`)
      table.role = 'grid'
      table.ariaLabel = text
      table.ariaMultiSelectable = String(mode !== 'single')
      const cap = $(`m${i}cap`)
      cap.ariaLive = 'polite'
      if (dropdown) {
        $(`m${i}mmt`).textContent = monthName(start, c, monthStyle)
        $(`m${i}yyt`).textContent = yearName(start, c)
        const jan = addMonths(start, 1 - monthNumber(start), c)
        options(selects[i * 2], Array.from({ length: 12 }, (_, m) => [m + 1, monthName(addMonths(jan, m, c), c, monthStyle)]), monthNumber(start))
        const [a, b] = [yearNumber(min!), yearNumber(max!)]
        options(selects[i * 2 + 1], Array.from({ length: b - a + 1 }, (_, y) => [a + y, (a + y).toLocaleString(digits(c), { useGrouping: false })]), yearNumber(start))
      } else $(`m${i}capt`).textContent = text
      // the heads' letters are drawn already; 1 January 2023 was a Sunday
      for (let k = 0; k < 7; k++) $(`m${i}h${k}`).ariaLabel = format(day(2023, 0, 1 + ((c.weekStart + k) % 7)), locale, calendar, { weekday: 'long' })
      weeks.forEach((week, w) => {
        const show = w < used || !!s.fixedWeeks
        const n = $(`m${i}w${w}n`)
        if (n) {
          n.style.display = show ? 'table-cell' : 'none'
          $(`m${i}w${w}nt`).textContent = String(weekNumber(week[0], c)).padStart(2, '0')
        }
        week.forEach((d, k) => {
          const id = `m${i}w${w}`
          const cell = $(`${id}c${k}`)
          const box = $(`${id}x${k}`)
          const button = $<HTMLButtonElement>(`${id}d${k}`)
          const outside = !same(monthStart(d, c), start)
          const kind = dayKind(mark(d, mode, chosen), { column: k, today: same(d, today), outside, off: out(d), booked: booked.has(iso(d)), gone: outside && out(d) })
          cell.style.display = show ? 'table-cell' : 'none'
          // the block draws only the looks its settings can lead to (and none for a day not drawn). Today, a grey day of the next month, stays grey
          const grey = kind === 'today' && outside
          const look = $(`sw${kind}x`) ? kind : 'plain'
          box.className = $(`sw${look}x`).className
          box.style.color = grey ? colour('muted-foreground') : ''
          button.style.display = kind === 'gone' ? 'none' : ''
          button.className = $(`sw${look}d`).className
          button.textContent = label(d, c)
          const price = $(`${id}p${k}`)
          if (price) {
            price.textContent = outside || out(d) ? '' : String(d.getDay() % 6 === 0 ? s.weekendPrice || s.price : s.price)
            price.className = $(`sw${look}p`).className
          }
          button.disabled = disabled(d) || kind === 'gone'
          button.tabIndex = same(d, tab) && !outside ? 0 : -1
          button.ariaLabel = (same(d, today) ? `${s.todayWord}, ` : '') + format(d, locale, calendar, { dateStyle: 'full' }) + (/^(on|from|to$|mid)/.test(kind) ? `, ${s.selectedWord}` : '')
          cell.ariaSelected = String(show && mark(d, mode, chosen) !== 'plain')
          cell.dataset.day = iso(d)
        })
      })
    }
    const nav = (part: string, off: boolean) => {
      const b = $<HTMLButtonElement>(part)
      // aria-disabled, not disabled: the button keeps the focus it was pressed with
      b.ariaDisabled = String(off)
      b.style.opacity = off ? '0.5' : '1'
    }
    nav('m0prev', !!min && iso(add(month, -1)) < iso(min))
    nav(`m${count - 1}next`, !!max && iso(addMonths(month, count, c)) > iso(max))
    const picked = pickedText(mode, chosen)
    if (posted) posted.value = picked
    if (trigger) {
      const words = pickerText(picked, c, form, ends)
      // the words only: the button's icon stays
      for (const n of trigger.childNodes) if (n.nodeType === 3) n.textContent = words || blank
      trigger.style.color = words ? 'inherit' : ''
    }
  }

  function choose(p: Picked) {
    chosen = p
    render()
  }

  /** Bring `d` into view and put the focus on it. */
  function go(d: Date) {
    active = d
    if (!visible(d)) month = d < month ? monthStart(d, c) : addMonths(monthStart(d, c), 1 - count, c)
    render()
    el.querySelector<HTMLElement>(`[data-day="${iso(d)}"] button[tabindex="0"]`)?.focus()
  }

  const onClick = (e: Event) => {
    const t = e.target as HTMLElement
    const nav = t.closest<HTMLElement>('[id$="prev"],[id$="next"]')
    if (nav) {
      if (nav.ariaDisabled !== 'true') {
        month = addMonths(month, nav.id.endsWith('prev') ? -1 : 1, c)
        render()
      }
      return
    }
    const preset = /\.pre(\d+)$/.exec(t.closest('[id]')?.id ?? '')
    if (preset) {
      const d = add(new Date(), Number(String(s.presets ?? '0,1,3,7,14').split(',')[+preset[1]]))
      month = monthStart(d, c)
      return choose(mode === 'range' ? { dates: [], from: d, to: d } : { dates: [d] })
    }
    // the cell, not the button: the price over a button is pressed too
    const d = parseIso(t.closest<HTMLElement>('td[data-day]')?.dataset.day)
    if (!d || disabled(d)) return
    // a grey day of another month is chosen where it stands: the month does not turn
    if (visible(d)) active = d
    choose(pick(mode, chosen, d))
    t.closest<HTMLElement>('td[data-day]')!.querySelector('button')!.focus()
    // the browser hands the focus back to the button that opened it
    if (close) panel.hidePopover()
  }

  const onKey = (e: KeyboardEvent) => {
    const d = parseIso((e.target as HTMLElement).closest<HTMLElement>('td[data-day]')?.dataset.day)
    if (!d || e.altKey || e.ctrlKey || e.metaKey) return
    // which way the week runs on screen: drawn mirrored, or a right-to-left page
    const x = (k: number) => $(`m0w0c${k}`).getBoundingClientRect().x
    const flip = x(1) < x(0) ? -1 : 1
    const steps: Record<string, () => Date> = {
      ArrowLeft: () => add(d, -flip),
      ArrowRight: () => add(d, flip),
      ArrowUp: () => add(d, -7),
      ArrowDown: () => add(d, 7),
      Home: () => startOfWeek(d, c),
      End: () => add(startOfWeek(d, c), 6),
      PageUp: () => shiftMonths(d, e.shiftKey ? -12 : -1, c),
      PageDown: () => shiftMonths(d, e.shiftKey ? 12 : 1, c),
    }
    if (!(e.key in steps)) return
    e.preventDefault()
    let next = steps[e.key]()
    // a day that cannot be chosen is passed over, the way the key was going
    const way = next < d ? -1 : 1
    for (let i = 0; i < 366 && disabled(next) && !out(next); i++) next = add(next, way)
    if (!disabled(next)) go(next)
  }

  const onReset = (e: Event) => {
    if (posted && e.target === posted.form) choose(first)
  }

  // shadcn's time fields have no picker button of the browser's: their own clock stands at the start
  if (s.footer === 'time') {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('[data-i] [type=time]::-webkit-calendar-picker-indicator{display:none}')
    document.adoptedStyleSheets.push(sheet)
    ;['start', 'end'].forEach((end, i) => {
      const drawn = $(`tm${i}v`)
      const input = document.createElement('input')
      Object.assign(input, { type: 'time', step: '1', defaultValue: drawn.textContent!.slice(0, 8), name: posted ? `${posted.name}-${end}` : '' })
      input.ariaLabel = $(`tl${i}`).textContent
      input.style.cssText = 'font:inherit;color:inherit;background:none;border:0;padding:0;outline:none;min-width:0'
      ring(input, $(`tm${i}`))
      drawn.replaceWith(input)
    })
  }

  const listening = new AbortController()
  el.addEventListener('click', onClick, listening)
  el.addEventListener('keydown', onKey, listening)
  document.addEventListener('reset', onReset, listening)
  render()
  // a calendar with no date of its own is drawn unseen, five weeks tall, until the visitor's month stands in it
  el.style.opacity = '1'
  return () => listening.abort()
}
