// shadcn.command's behaviour (cmdk's documented model) on the block's own nodes: `.field` (with its placeholder text `.ph`), `.list` of `.empty`, groups
// (a heading, then items) and separators. The input is the one node it adds: core draws a field only inside a form, which would post without script.
import { activeList, off } from './lib/active.ts'
import { contains, inOrder, plain } from './lib/match.ts'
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

  const input = document.createElement('input')
  const attrs = { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-autocomplete': 'list', 'aria-controls': list.id, 'aria-label': ph.textContent! }
  for (const [k, v] of Object.entries(attrs)) input.setAttribute(k, v)
  Object.assign(input.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0', padding: '0', margin: '0', background: 'transparent', color: 'inherit', outline: 'none' })
  input.style.font = getComputedStyle(ph).font
  input.dir = ph.dir
  // Nova's and Rhea's dialog stands a third down, as shadcn's: the field stays where it is while the list shortens. Set while the dialog is closed, so nothing moves.
  const modal = el.querySelector('dialog')
  if (modal && settings.top) {
    // shortcut: 400 px is the tallest palette (44 px of search, 300 of list, its padding), so a low window keeps all of it
    const top = 'max(16px, min(33.333dvh, 100dvh - 400px))'
    Object.assign(modal.style, { marginTop: top, marginBottom: 'auto', maxHeight: `calc(100dvh - ${top} - 16px)` })
  }
  field.append(input)

  list.setAttribute('role', 'listbox')
  list.setAttribute('aria-label', ph.textContent!)
  list.tabIndex = -1
  for (const g of groups) {
    g.setAttribute('role', 'group')
    g.setAttribute('aria-labelledby', (g.children[0] as HTMLElement).id)
  }
  for (const s of separators) s.setAttribute('aria-hidden', 'true')
  for (const i of items()) {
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
    const starts = (i: HTMLElement) => i.textContent!.split(/\s+/).some((_, n, words) => plain(words.slice(n).join('')).startsWith(plain(q)))
    const best = can.find(starts) ?? can.find((i) => contains(i.textContent!, q))
    if (best) active.set(best)
    else active.first()
  }
  // the tree draws the first item as active, as cmdk marks it on mount
  items()[0]?.setAttribute('data-s-cmd', 'no')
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

  const dialog = el.querySelector('dialog')
  if (!dialog) return
  dialog.addEventListener('close', () => {
    input.value = ''
    filter()
  })
  const key = String(settings.hotkey ?? '').toLowerCase()
  if (!key) return
  const onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== key || !(e.metaKey || e.ctrlKey) || e.altKey) return
    e.preventDefault()
    if (dialog.open) dialog.close()
    else dialog.showModal()
  }
  document.addEventListener('keydown', onKey)
  return () => document.removeEventListener('keydown', onKey)
}

export default mount
