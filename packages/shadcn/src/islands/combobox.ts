// shadcn.combobox (blocks/combobox.ts): over the drawn control and list, an input that filters as Base UI does, the keys, and the choice shown in the control. The list is core's popover: Escape and a press outside close it there.
// With a native select (the form look) the choice is the select's, which posts, validates and resets; else it is held here.
import { activeList } from './lib/active.ts'
import { contains, inOrder } from './lib/match.ts'
import type { Mount } from './types.ts'

const mount: Mount = (el, settings) => {
  const q = (n: string) => el.querySelector<HTMLElement>(`[id$=".${n}"]`)!
  const [box, list, options, empty, trigger, field, ph] = ['box', 'list', 'options', 'empty', 'trigger', 'field', 'ph'].map(q)
  const clear = q('clear') as HTMLElement | null
  if (!list || !box) return
  const popup = list.contains(field)
  const select = el.querySelector('select')
  const off = (trigger as HTMLButtonElement).disabled || !!select?.disabled
  // the words of the button (its icon stays); the typed control's chevron holds them for a screen reader
  const words = [...trigger.querySelectorAll('span'), trigger].flatMap((e) => [...e.childNodes]).find((n) => n.nodeType === 3 && n.textContent!.trim())!
  const placeholder = words.textContent!
  const items = [...options.children].filter((c) => c !== empty) as HTMLElement[]
  const optionOf = (words: string) => [...(select?.options ?? [])].find((o) => o.value && o.textContent === words)
  const chosen = () => (select!.value ? select!.selectedOptions[0].textContent! : '')
  // what the tree shows as chosen, when its words are a row's
  let value = select ? chosen() : popup ? '' : (items.find((i) => i.textContent === ph.textContent)?.textContent ?? '')

  const input = document.createElement('input')
  const attrs = { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': options.id, 'aria-label': select?.labels?.[0]?.firstChild?.textContent?.trim() || (popup ? ph.textContent! : placeholder) }
  for (const [k, v] of Object.entries(attrs)) input.setAttribute(k, v)
  if (settings.invalid) input.setAttribute('aria-invalid', 'true')
  input.disabled = off
  // over the words the tree draws, in their type
  input.style.cssText = `position:absolute;inset:0;width:100%;box-sizing:border-box;margin:0;border:0;background:transparent;color:inherit;outline:none;padding:0`
  input.style.font = getComputedStyle(ph).font
  input.style.paddingInlineStart = getComputedStyle(field).paddingInlineStart
  field.append(input)
  if (popup) {
    trigger.setAttribute('role', 'combobox')
    trigger.setAttribute('aria-label', placeholder)
  } else if (!off) {
    // disabled keeps the tree's words: at half opacity a placeholder's muted colour is under check's 3:1 floor
    ph.style.visibility = 'hidden'
    input.placeholder = placeholder
  }

  items.forEach((item) => item.setAttribute('role', 'option'))
  options.setAttribute('role', 'listbox')
  options.setAttribute('aria-label', input.getAttribute('aria-label')!)

  const shown = () => items.filter((i) => i.style.display !== 'none')
  const active = activeList(input, shown, 'data-s-cbx')
  const open = () => list.matches(':popover-open')
  const match = settings.command ? inOrder : contains
  const filter = (query: string) => {
    for (const i of items) i.style.display = (!select || optionOf(i.textContent!)) && match(i.textContent!, query) ? 'flex' : 'none'
    empty.style.display = shown().length ? 'none' : 'block'
    // the chosen one is marked on opening; the first match only when asked (Base UI's `autoHighlight`), and always as a Command
    const first = settings.command || (settings.auto && query) ? shown()[0] : undefined
    active.set((!query && value && shown().find((i) => i.textContent === value)) || first, true)
  }
  const sync = () => {
    for (const i of items) {
      const on = i.textContent === value
      i.setAttribute('aria-selected', String(on))
      ;(i.lastElementChild as HTMLElement).style.opacity = on ? '1' : '0'
    }
    if (popup) words.textContent = value || placeholder
    else input.value = value
    // the X stands in the chevron's place while something is chosen
    if (clear) {
      clear.style.display = value ? 'inline-flex' : 'none'
      trigger.style.display = value ? 'none' : 'inline-flex'
    }
  }
  const choose = (next: string) => {
    value = next
    if (select) {
      select.value = optionOf(next)?.value ?? ''
      select.dispatchEvent(new Event('input', { bubbles: true }))
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    sync()
  }
  const show = () => {
    if (!open() && !off) list.showPopover({ source: popup ? trigger : box } as never)
  }

  list.addEventListener('toggle', () => {
    input.setAttribute('aria-expanded', String(open()))
    if (open()) {
      if (popup) input.value = ''
      input.focus()
      // the event is queued: what the keys did meanwhile stays
      if (!active.get()) filter(input.value !== value ? input.value : '')
    } else {
      active.set(undefined, false)
      sync()
      if (popup && list.contains(document.activeElement)) trigger.focus()
    }
  })
  input.addEventListener('input', () => {
    show()
    // emptying the typed control clears the choice, as Base UI does
    if (!popup && !input.value) choose('')
    filter(popup || input.value !== value ? input.value : '')
  })
  if (!popup) input.addEventListener('click', show)
  else
    trigger.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      show()
    })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open()) {
        e.preventDefault()
        show()
        return
      }
    }
    if (e.key === 'Enter' && open()) {
      e.preventDefault()
      const item = active.get()
      if (item) {
        choose(item.textContent!)
        list.hidePopover()
      }
    } else if (e.key === 'Tab' && open()) list.hidePopover()
    else if (open()) active.key(e)
  })
  options.addEventListener('pointermove', (e) => {
    const item = items.find((i) => i.contains(e.target as Node))
    if (item) active.set(item, false)
  })
  options.addEventListener('mousedown', (e) => e.preventDefault())
  options.addEventListener('click', (e) => {
    const item = items.find((i) => i.contains(e.target as Node))
    if (!item) return
    choose(item.textContent!)
    list.hidePopover()
  })
  clear?.addEventListener('click', () => {
    choose('')
    input.focus()
  })
  box.addEventListener('mousedown', (e) => {
    // a press beside the words is a press in the field
    if (!popup && !off && !(e.target as Element).closest('input, button')) {
      e.preventDefault()
      input.focus()
      show()
    }
  })
  if (select) {
    // over the select, which stays in its place unseen: it posts, and the browser's "choose one" message points at it
    const wrap = select.parentElement!
    wrap.querySelector<HTMLElement>(':scope > svg')?.style.setProperty('display', 'none')
    wrap.style.position = 'relative'
    wrap.append(box)
    Object.assign(select.style, { opacity: '0', pointerEvents: 'none' })
    select.tabIndex = -1
    Object.assign(box.style, { display: 'flex', position: 'absolute', inset: '0' })
    const read = () => {
      value = chosen()
      sync()
    }
    select.addEventListener('change', read)
    select.form?.addEventListener('reset', () => setTimeout(read))
    // the label's words put the focus in the control, not in the select under it
    select.labels?.[0]?.addEventListener('click', (e) => {
      if (box.contains(e.target as Node)) return
      e.preventDefault()
      input.focus()
    })
  }
  sync()
}

export default mount
