import type { Mount } from './types.ts'

// shadcn.data-table: TanStack's sort by email, filter by email, select all, the count and pages of 10, over the block's own rows.
// Ticks and hidden columns are core states and work without this; a tick here is a click on the row's own button.
const PAGE = 10

const mount: Mount = (el) => {
  const $ = <T = HTMLElement>(id: string) => el.querySelector(`[id$=".${id}"]`) as T
  const body = $<HTMLTableElement>('tbl').tBodies[0]
  const none = $<HTMLTableRowElement | null>('none')
  // a row is what holds its own tick state, wherever a site has put it and however many there are
  const rows = [...body.rows].filter((r) => r.hasAttribute('data-s-sel'))
  // the rows after the first page, a line each in `later`: copies of the first row, so its style and columns hold for them
  const local = (e: Element) => e.id.slice(e.id.lastIndexOf('.') + 1)
  // the row with the most of its buttons, so a copy is whole where a site took one out of a row
  const model = (rows.find((r) => r.querySelectorAll('button').length > 1) ?? rows[0])?.cloneNode(true) as HTMLTableRowElement | undefined
  let k = Math.max(rows.length, ...rows.map((r) => Number(local(r).slice(1)) || 0))
  for (const line of model ? ($<HTMLElement | null>('later')?.textContent ?? '').split('\n').filter((l) => l.trim()) : []) {
    const row = model!.cloneNode(true) as HTMLTableRowElement
    k++
    for (const e of [row, ...row.querySelectorAll('[id]')]) {
      const name = local(e)
      const next = name.replace(/^(r|box|mark|hold|acts|more|pid)\d+/, `$1${k}`)
      e.id = e.id.slice(0, -name.length) + (next === name ? `${name}-${k}` : next)
    }
    // core wired the rows it found: a copy's tick is this module's to flip, told by having no trigger
    row.querySelectorAll('[data-s-on]').forEach((e) => e.removeAttribute('data-s-on'))
    row.setAttribute('data-s-sel', 'off')
    // the block's own four values by name, then a site's own columns as they stand; text, never markup
    const texts = [...row.querySelectorAll('p,h1,h2,h3,h4,h5,h6,span')]
    const known = [/status$/, /email$/, /amount$/, /^pid/].map((re) => texts.find((e) => re.test(local(e))))
    const values = line.split('|')
    ;[...known, ...texts.filter((e) => !known.includes(e))].forEach((e, i) => e && (e.textContent = values[i]?.trim() ?? ''))
    body.insertBefore(row, none)
    rows.push(row)
  }
  // not the form's hidden fields. A site may take any control out, to stay under core's css ceiling: the rest still works
  const input = $<HTMLElement | null>('filter')?.querySelector('input')
  const count = $<HTMLElement | null>('count')
  const words = $<HTMLElement | null>('counttpl')?.textContent ?? ''
  // the site's digits, if the page says its language
  const lang = document.documentElement.lang
  const digits = lang ? new Intl.NumberFormat(lang) : null
  const num = (n: number) => digits?.format(n) ?? String(n)
  // no pager, no pages: every row stays in reach
  const size = $('next') ? PAGE : Infinity
  const frame = $('frame')
  // drawn from the right on a left-to-right page: its frame is flipped
  const turned = getComputedStyle(frame).transform.startsWith('matrix(-1')
  // the filter's own direction, which the block's styles cannot say: its placeholder's "..." and what is typed read from the right
  if (turned && input) {
    input.dir = 'rtl'
    input.style.textAlign = 'start'
  }
  const wrap = $('wrap')
  // a site may take either menu out (they are a third of the css): the rest still works
  const panel = $<HTMLElement | null>('colpanel')
  const boxAll = $<HTMLButtonElement | null>('boxall')
  const boxes = rows.flatMap((r) => r.querySelector<HTMLButtonElement>('button[id*=".box"]') ?? [])
  const ticked = (r: HTMLElement) => r.getAttribute('data-s-sel') === 'on'
  const email = (r: HTMLElement) => r.querySelector('[id$="email"]')?.textContent!.trim().toLowerCase() ?? ''
  const found = () => order.filter((r) => email(r).includes(input?.value.toLowerCase() ?? ''))
  let order = rows.slice()
  let asc: boolean | undefined
  let page = 0
  let shown: HTMLTableRowElement[] = []

  // an attribute set to what it holds is still a mutation, and the observer below would call this for ever
  const set = (e: Element, name: string, value: string) => e.getAttribute(name) !== value && e.setAttribute(name, value)
  const marks = () => {
    const all = found()
    const next = words.replace('{selected}', num(all.filter(ticked).length)).replace('{total}', num(all.length))
    const p = count?.querySelector('p') ?? count
    if (p && p.textContent !== next) p.textContent = next
    const on = shown.filter(ticked).length
    const state = on && on === shown.length ? 'true' : on ? 'mixed' : 'false'
    set(frame, 'data-s-all', state === 'true' ? 'on' : 'off')
    set(frame, 'data-s-some', state === 'mixed' ? 'on' : 'off')
    if (boxAll) set(boxAll, 'aria-checked', state)
    boxes.forEach((b) => set(b, 'aria-checked', String(ticked(b.closest('tr')!))))
    for (const b of panel?.querySelectorAll('button') ?? []) set(b, 'aria-checked', String(wrap.getAttribute(`data-s-c${b.id.slice(b.id.lastIndexOf('.') + 2)}`) === 'on'))
  }
  const draw = () => {
    const all = found()
    page = Math.min(page, Math.max(0, Math.ceil(all.length / size) - 1))
    shown = size === Infinity ? all : all.slice(page * size, (page + 1) * size)
    order.forEach((r) => {
      body.insertBefore(r, none)
      r.style.display = shown.includes(r) ? '' : 'none'
      set(r, 'data-s-last', r === shown[shown.length - 1] ? 'on' : 'off')
    })
    if (none) none.cells[0].style.display = all.length ? '' : 'table-cell'
    for (const [id, off] of [['prev', page === 0], ['next', (page + 1) * size >= all.length]] as const) {
      const b = $<HTMLButtonElement | null>(id)
      if (!b) continue
      b.disabled = off
      b.style.opacity = off ? '' : '1'
    }
    marks()
  }

  for (const b of [boxAll, ...boxes]) b?.setAttribute('role', 'checkbox')
  panel?.setAttribute('role', 'menu')
  for (const b of panel?.querySelectorAll('button') ?? []) b.setAttribute('role', 'menuitemcheckbox')
  // a button is named once: the drawn icon's words become its own
  for (const icon of el.querySelectorAll('button [role="img"]')) {
    icon.closest('button')!.setAttribute('aria-label', icon.getAttribute('aria-label')!)
    icon.removeAttribute('role')
    icon.setAttribute('aria-hidden', 'true')
  }
  // one menu for every row: the pressed button says where it stands and whose ID Copy takes
  const menu = $<HTMLElement | null>('rowmenu')
  const pid = $('pid')
  let owner: HTMLButtonElement | undefined
  const more = (r: HTMLElement) => r.querySelector<HTMLButtonElement>('[command]')
  const expanded = () => rows.forEach((r) => {
    const open = !!menu?.matches(':popover-open') && r.contains(owner!)
    set(r, 'data-s-menued', open ? 'on' : 'off')
    const b = more(r)
    if (b) set(b, 'aria-expanded', String(open))
  })
  const place = () => {
    const at = owner!.getBoundingClientRect()
    Object.assign(menu!.style, { position: 'absolute', inset: 'auto', margin: '0', top: `${at.bottom + scrollY + 4}px` })
    // its end under the button's end, and never past a side of the screen
    const w = menu!.offsetWidth
    // a right-to-left page, or a table drawn from the right
    const x = turned || getComputedStyle(owner!).direction === 'rtl' ? at.left : at.right - w
    menu!.style.left = `${Math.max(4, Math.min(x, document.documentElement.clientWidth - w - 4)) + scrollX}px`
    // no room under the button: over it
    const h = menu!.offsetHeight
    if (at.bottom + 4 + h > innerHeight && at.top > h + 4) menu!.style.top = `${at.top + scrollY - 4 - h}px`
  }
  // the menus grow from their other corner: the one style the setting cannot write (core refuses a path through `origin`)
  if (turned) for (const m of [panel, menu]) if (m) m.style.transformOrigin = 'top left'
  menu?.setAttribute('role', 'menu')
  for (const b of menu?.querySelectorAll('button') ?? []) b.setAttribute('role', 'menuitem')
  menu?.addEventListener('toggle', () => (menu.matches(':popover-open') && place(), expanded()))
  // drawn off, so that nothing looks ready without the script
  for (const b of [input, boxAll, ...boxes, $('sort'), ...(panel?.querySelectorAll('button') ?? [])]) b?.removeAttribute('disabled')
  // a site may have taken a row's button out
  if (menu) for (const r of rows) more(r)?.removeAttribute('disabled')
  // the table scrolls sideways on a phone: the open menu goes with its button
  el.addEventListener('scroll', () => menu?.matches(':popover-open') && place(), true)
  el.addEventListener('input', () => ((page = 0), draw()))
  el.addEventListener('submit', (e) => e.preventDefault())
  el.addEventListener('click', (e) => {
    let b = (e.target as Element).closest('button')
    // the 16 px box takes a press anywhere in its cell, as shadcn's `after:-inset-x-3 after:-inset-y-2`
    if (!b) {
      const c = (e.target as Element).closest('th,td')
      b = c && c.querySelector('button')
      if (b && (b === boxAll || boxes.includes(b))) b.click()
      return
    }
    if (boxes.includes(b as HTMLButtonElement) && !b.hasAttribute('data-s-on')) {
      const r = b.closest('tr')!
      r.setAttribute('data-s-sel', ticked(r) ? 'off' : 'on')
      return
    }
    const row = rows.find((r) => more(r) === b)
    if (row && menu) {
      // open on another row: stay open and move, where the button's own toggle would close it
      if (menu.matches(':popover-open') && owner !== b) e.preventDefault()
      owner = b as HTMLButtonElement
      const id = row.querySelector('[id*=".pid"]')?.textContent ?? ''
      ;(pid.querySelector('p') ?? pid).textContent = id
      if (menu.matches(':popover-open')) (place(), expanded())
      return
    }
    if (b === boxAll) {
      // read before the states script has stepped `all`: the rows decide
      // a row whose box a site took out cannot be ticked, and does not count
      const on = !shown.every((r) => ticked(r) || !r.querySelector('button[id*=".box"]'))
      shown.forEach((r) => ticked(r) !== on && r.querySelector<HTMLButtonElement>('button[id*=".box"]')?.click())
    } else if (b.id.endsWith('.sort')) {
      asc = asc !== true
      // by the visitor's language, numbers inside the words as numbers
      order.sort((x, y) => email(x).localeCompare(email(y), undefined, { numeric: true, sensitivity: 'base' }) * (asc ? 1 : -1))
      page = 0
      draw()
    } else if (b.id.endsWith('.prev')) (page--, draw())
    else if (b.id.endsWith('.next')) (page++, draw())
  })
  const seen = new MutationObserver(marks)
  seen.observe(el, { subtree: true, attributes: true, attributeFilter: ['data-s-sel', 'data-s-all', 'data-s-cstatus', 'data-s-cemail', 'data-s-camount'] })
  draw()
  return () => seen.disconnect()
}

export default mount
