// shadcn.combobox (blocks/combobox.ts): over the drawn control and list, an input that filters as Base UI does, the keys, and the choice shown in the control. The list is core's popover: Escape and a press outside close it there.
// With a native select (the form look) the choice is the select's, which posts, validates and resets; else it is held here.
import { activeList } from './lib/active.ts'
import { contains } from './lib/match.ts'
import type { Mount } from './types.ts'

const mount: Mount = (el, settings) => {
  const q = (n: string) => el.querySelector<HTMLElement>(`[id$=".${n}"]`)!
  const [box, list, options, empty, trigger] = ['box', 'list', 'options', 'empty', 'trigger'].map(q)
  const field = q('field') as HTMLElement | null
  const clear = q('clear') as HTMLElement | null
  if (!list || !box) return
  const select = el.querySelector('select')
  const off = (trigger as HTMLButtonElement).disabled || !!select?.disabled
  // the words of the button (its icon stays)
  const words = [...trigger.childNodes].find((n) => n.nodeType === 3)!
  const placeholder = words.textContent!
  const items = [...options.children].filter((c) => c !== empty) as HTMLElement[]
  const optionOf = (words: string) => [...(select?.options ?? [])].find((o) => o.value && o.textContent === words)
  const chosen = () => (select!.value ? select!.selectedOptions[0].textContent! : '')
  let value = select ? chosen() : ''

  const input = document.createElement('input')
  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-autocomplete', 'list')
  input.setAttribute('aria-expanded', 'false')
  input.setAttribute('aria-controls', options.id)
  input.setAttribute('aria-label', select?.labels?.[0]?.firstChild?.textContent?.trim() || placeholder)
  input.autocomplete = 'off'
  input.disabled = off
  // over the placeholder (the search in the list), or over the button, clear of its icon
  input.style.cssText = `position:absolute;inset:0;width:100%;box-sizing:border-box;margin:0;border:0;background:transparent;color:inherit;font:inherit;outline:none;padding:0`
  if (field) {
    field.append(input)
  } else {
    input.style.insetBlock = '1px'
    input.style.insetInline = '1px 56px'
    input.style.width = 'calc(100% - 57px)'
    input.style.paddingInlineStart = '10px'
    input.style.fontSize = '14px'
    input.placeholder = placeholder
    box.append(input)
    // a space, so the icon stays at the end of the button
    words.textContent = '\u00a0'
    trigger.tabIndex = -1
    trigger.setAttribute('aria-hidden', 'true')
  }

  items.forEach((item) => item.setAttribute('role', 'option'))
  options.setAttribute('role', 'listbox')

  const shown = () => items.filter((i) => i.style.display !== 'none')
  const active = activeList(input, shown, 'data-s-cbx')
  const open = () => list.matches(':popover-open')
  const filter = (query: string) => {
    for (const i of items) i.style.display = (!select || optionOf(i.textContent!)) && contains(i.textContent!, query) ? 'flex' : 'none'
    empty.style.display = shown().length ? 'none' : 'block'
    // Base UI marks the first match only when asked (`autoHighlight`); the chosen one is marked on opening
    active.set(settings.auto && query ? shown()[0] : !query && value ? shown().find((i) => i.textContent === value) : undefined, true)
  }
  const sync = () => {
    for (const i of items) {
      const on = i.textContent === value
      i.setAttribute('aria-selected', String(on))
      ;(i.lastElementChild as HTMLElement).style.opacity = on ? '1' : '0'
    }
    if (field) words.textContent = value || placeholder
    else input.value = value
    // drawn clear until there is something to clear
    if (clear) clear.style.opacity = value ? '1' : '0'
    clear?.toggleAttribute('inert', !value)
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
    if (!open() && !off) list.showPopover({ source: trigger } as never)
  }

  list.addEventListener('toggle', () => {
    input.setAttribute('aria-expanded', String(open()))
    if (open()) {
      if (field) {
        input.value = ''
        input.focus()
      }
      // the event is queued: what the keys did meanwhile stays
      if (!active.get()) filter(input.value !== value ? input.value : '')
    } else {
      active.set(undefined, false)
      sync()
      if (field && list.contains(document.activeElement)) trigger.focus()
    }
  })
  input.addEventListener('input', () => {
    show()
    // emptying the typed control clears the choice, as Base UI does
    if (!field && !input.value) choose('')
    filter(field || input.value !== value ? input.value : '')
  })
  if (!field) input.addEventListener('click', show)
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
  if (select) {
    // over the select, which stays in its place unseen: it posts, and the browser's "choose one" message points at it
    const wrap = select.parentElement!
    wrap.querySelector<HTMLElement>(':scope > svg')?.style.setProperty('display', 'none')
    wrap.style.position = 'relative'
    wrap.append(box)
    Object.assign(select.style, { opacity: '0', pointerEvents: 'none' })
    select.tabIndex = -1
    Object.assign(box.style, { display: 'block', position: 'absolute', inset: '0' })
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
