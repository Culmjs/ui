import type { Mount } from './types.ts'

// shadcn.data-table: TanStack's sort by email, filter by email, select all, the count and pages of 10, over the block's own rows.
// Ticks and hidden columns are core states and work without this; a tick here is a click on the row's own button.
const PAGE = 10

const mount: Mount = (el) => {
  const $ = <T = HTMLElement>(id: string) => el.querySelector(`[id$=".${id}"]`) as T
  const body = $<HTMLTableElement>('tbl').tBodies[0]
  const all = [...body.rows]
  const none = all.pop()!
  const rows = all.slice(1)
  // the last row draws no line under it: the classes of a middle row and of the last one, as core wrote them
  const mid = rows[0].className
  const end = rows[rows.length - 1].className
  // not the form's hidden fields
  const input = $<HTMLInputElement>('filter').querySelector('input')!
  const count = $('count')
  const words = count.textContent!
  const frame = $('frame')
  const boxAll = $<HTMLButtonElement>('boxall')
  const boxOf = (r: HTMLElement) => r.querySelector('button')!
  const ticked = (b: HTMLElement) => frame.getAttribute(`data-s-${b === boxAll ? 'all' : 's' + b.id.split('.box').pop()}`) === 'on'
  const email = (r: HTMLTableRowElement) => r.cells.item(2)!.textContent!.toLowerCase()
  let order = rows.slice()
  let asc: boolean | undefined
  let page = 0
  let shown: HTMLTableRowElement[] = []

  const marks = () => {
    const found = order.filter((r) => email(r).includes(input.value.toLowerCase()))
    const n = found.filter((r) => ticked(boxOf(r))).length
    const nums = [n, found.length]
    let i = 0
    const next = words.replace(/\d+/g, (d) => String(nums[i++] ?? d))
    const p = count.querySelector('p') ?? count
    if (p.textContent !== next) p.textContent = next
    const on = shown.filter((r) => ticked(boxOf(r))).length
    const state = on && on === shown.length ? 'true' : on ? 'mixed' : 'false'
    // an attribute set to what it holds is still a mutation, and the observer below would call this for ever
    const word = state === 'true' ? 'on' : 'off'
    if (frame.getAttribute('data-s-all') !== word) frame.setAttribute('data-s-all', word)
    frame.setAttribute('data-s-some', state === 'mixed' ? 'on' : 'off')
    boxAll.setAttribute('aria-checked', state)
    rows.forEach((r) => boxOf(r).setAttribute('aria-checked', String(ticked(boxOf(r)))))
  }
  const draw = () => {
    const found = order.filter((r) => email(r).includes(input.value.toLowerCase()))
    page = Math.min(page, Math.max(0, Math.ceil(found.length / PAGE) - 1))
    shown = found.slice(page * PAGE, (page + 1) * PAGE)
    order.forEach((r) => {
      body.insertBefore(r, none)
      r.style.display = shown.includes(r) ? '' : 'none'
      r.className = r === shown[shown.length - 1] ? end : mid
    })
    none.cells[0].style.display = found.length ? '' : 'table-cell'
    for (const [id, off] of [['prev', page === 0], ['next', (page + 1) * PAGE >= found.length]] as const) {
      const b = $<HTMLButtonElement>(id)
      b.disabled = off
      b.style.opacity = off ? '' : '1'
    }
    marks()
  }

  for (const b of [boxAll, ...rows.map(boxOf)]) b.setAttribute('role', 'checkbox')
  el.addEventListener('input', () => ((page = 0), draw()))
  el.addEventListener('submit', (e) => e.preventDefault())
  el.addEventListener('click', (e) => {
    let b = (e.target as Element).closest('button')
    // the 16 px box takes a press anywhere in its cell, as shadcn's `after:-inset-x-3 after:-inset-y-2`
    if (!b) {
      const c = (e.target as Element).closest('th,td')
      b = c && c.querySelector('button')
      if (b && (b === boxAll || /\.box\d+$/.test(b.id))) b.click()
      return
    }
    if (b === boxAll) {
      // read before the states script has stepped `all`: the rows decide
      const on = !shown.every((r) => ticked(boxOf(r)))
      shown.forEach((r) => ticked(boxOf(r)) !== on && boxOf(r).click())
    } else if (b.id.endsWith('.sort')) {
      asc = asc !== true
      order.sort((x, y) => email(x).localeCompare(email(y)) * (asc ? 1 : -1))
      page = 0
      draw()
    } else if (b.id.endsWith('.prev')) (page--, draw())
    else if (b.id.endsWith('.next')) (page++, draw())
  })
  const seen = new MutationObserver(marks)
  seen.observe(frame, { attributes: true, attributeFilter: ['data-s-all', ...rows.map((_, i) => `data-s-s${i + 1}`)] })
  draw()
  return () => seen.disconnect()
}

export default mount
