// shadcn.command's behaviour (cmdk's documented model) on the block's own nodes: `.field` (with its placeholder text `.ph`), `.list` of `.empty`, groups
// (a heading, then items) and separators. The input is the one node it adds: core draws a field only inside a form, which would post without script.
import { activeList, off } from './lib/active.ts'
import { inOrder, plain } from './lib/match.ts'
import type { Mount } from './types.ts'

const mount: Mount = (el, settings) => {
  const part = (p: string) => el.querySelector<HTMLElement>(`[id$=".${p}"]`)!
  const field = part('field')
  const ph = part('ph')
  const list = part('list')
  const empty = part('empty')
  const parts = [...list.children].filter((c) => c !== empty) as HTMLElement[]
  // a group holds its heading and items; a separator holds nothing
  const groups = parts.filter((c) => c.children.length)
  const separators = parts.filter((c) => !c.children.length)
  const items = () => groups.flatMap((g) => [...g.children].slice(1) as HTMLElement[])

  // a site may empty the placeholder: the dialog's title or the empty state's words name the field then
  const name = ph.textContent || el.querySelector('h2')?.textContent || empty.textContent!
  const input = document.createElement('input')
  const attrs = { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-autocomplete': 'list', 'aria-controls': list.id, 'aria-label': name }
  for (const [k, v] of Object.entries(attrs)) input.setAttribute(k, v)
  Object.assign(input.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0', padding: '0', margin: '0', background: 'transparent', color: 'inherit', outline: 'none' })
  input.style.font = getComputedStyle(ph).font
  input.dir = ph.dir
  // the right-to-left look turns its own rows for a left-to-right page; on a site that runs right to left core has turned them already
  if (ph.dir === 'rtl' && getComputedStyle(list).direction === 'rtl') for (const e of el.querySelectorAll<HTMLElement>('*')) e.style.order = '0'
  // Nova's and Rhea's dialog stands a third down, as shadcn's: the field stays where it is while the list shortens. Set while the dialog is closed, so nothing moves.
  const dialog = el.querySelector('dialog')
  // an edge forced colours draw, where Nova's and Rhea's is a shadow
  ;(dialog ?? el).style.outline = '1px solid transparent'
  // the inline list does not keep the wheel or a swipe from the page
  if (!dialog) list.style.overscrollBehavior = 'auto'
  list.style.overflowX = 'hidden'
  // a low window keeps the whole dialog: core lifts the browser's own clamp
  if (dialog && !settings.top) dialog.style.maxHeight = 'calc(100dvh - 32px)'
  if (dialog && settings.top) {
    // shortcut: 400 px is the tallest palette (44 px of search, 300 of list, its padding), so a low window keeps all of it
    const top = 'max(16px, min(33.333dvh, 100dvh - 400px))'
    Object.assign(dialog.style, { marginTop: top, marginBottom: 'auto', maxHeight: `calc(100dvh - ${top} - 16px)` })
  }
  field.append(input)

  list.setAttribute('role', 'listbox')
  list.setAttribute('aria-label', name)
  list.tabIndex = -1
  for (const g of groups) {
    g.setAttribute('role', 'group')
    g.setAttribute('aria-labelledby', (g.children[0] as HTMLElement).id)
  }
  for (const s of separators) s.setAttribute('aria-hidden', 'true')
  for (const i of items()) {
    // the tree draws one row as marked, and a site may since have disabled or moved it: every row starts unmarked
    i.setAttribute('data-s-cmd', 'no')
    i.setAttribute('role', 'option')
    i.setAttribute('aria-selected', 'false')
    // the list is walked from the input, not by Tab
    for (const control of i.querySelectorAll<HTMLElement>('a, button')) control.tabIndex = -1
    if (i.matches('a')) i.tabIndex = -1
    if (off(i)) i.setAttribute('aria-disabled', 'true')
  }

  // cmdk's marked row is the selected one
  const active = activeList(input, items, 'data-s-cmd', (to, from) => {
    from?.setAttribute('aria-selected', 'false')
    to?.setAttribute('aria-selected', 'true')
  })
  const filter = () => {
    const q = input.value
    ph.style.visibility = q ? 'hidden' : ''
    let found = 0
    for (const g of groups) {
      let shown = 0
      for (const item of [...g.children].slice(1) as HTMLElement[]) {
        const keep = inOrder(item.textContent!, q)
        item.style.display = keep ? '' : 'none'
        if (keep) shown++
      }
      g.style.display = shown ? '' : 'none'
      found += shown
    }
    for (const s of separators) s.style.display = q ? 'none' : ''
    empty.style.display = found ? '' : 'block'
    list.scrollTop = 0
    // Enter runs the marked row: one where a word starts with what was typed, else one that holds it whole, else the first with its letters in order
    const can = q ? items().filter((i) => !off(i) && i.style.display !== 'none') : []
    const p = plain(q)
    const starts = (i: HTMLElement) => i.textContent!.split(/\s+/).some((_, n, words) => plain(words.slice(n).join('')).startsWith(p))
    const best = can.find(starts) ?? can.find((i) => plain(i.textContent!).includes(p))
    if (best) active.set(best, true)
    else active.first()
  }
  active.first()

  const itemOf = (e: Event) => items().find((i) => i.contains(e.target as Node) && !off(i))
  input.addEventListener('input', filter)
  input.addEventListener('keydown', (e) => {
    if (e.isComposing || active.key(e)) return
    if (e.key === 'Enter') {
      e.preventDefault()
      // a link item is followed; an item that sets a state holds a button (core puts a click only on a button or a link)
      const item = active.get()
      const control = item?.querySelector<HTMLElement>('a, button')
      ;(control ?? item)?.click()
    }
  })
  list.addEventListener('pointermove', (e) => {
    const item = itemOf(e)
    if (item) active.set(item)
  })
  // the focus stays in the input while the list is pressed
  list.addEventListener('mousedown', (e) => e.preventDefault())

  if (!dialog) return
  dialog.addEventListener('close', () => {
    input.value = ''
    filter()
  })
  const key = String(settings.hotkey ?? '').toLowerCase()
  if (!key) return
  el.dataset.cmdKey = key
  const onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== key || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return
    // of two commands with one key, the first on the page answers; if either is open the key closes it
    const all = [...document.querySelectorAll<HTMLElement>(`[data-cmd-key="${CSS.escape(key)}"]`)]
    if (all[0] !== el) return
    e.preventDefault()
    const open = all.map((c) => c.querySelector('dialog')).find((d) => d?.open)
    if (open) open.close()
    else dialog.showModal()
  }
  document.addEventListener('keydown', onKey)
  return () => document.removeEventListener('keydown', onKey)
}

export default mount
