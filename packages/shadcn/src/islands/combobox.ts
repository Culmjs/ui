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
  // Base UI's `multiple`: a chip for each row, shown while chosen
  const chips = [...box.querySelectorAll<HTMLElement>('[id*=".chip"]')].filter((c) => /\.chip\d+$/.test(c.id))
  const many = chips.length > 0
  const chipWords = (c: HTMLElement) => c.querySelector('[id$="t"]')!.textContent!
  let values = chips.filter((c) => getComputedStyle(c).display !== 'none').map(chipWords)
  // the words of the button (its icon stays); the typed control's chevron holds them for a screen reader
  const words = [...trigger.querySelectorAll('span'), trigger].flatMap((e) => [...e.childNodes]).find((n) => n.nodeType === 3 && n.textContent!.trim())!
  const placeholder = words.textContent!
  // the dropdown-menu demo: the choice is written on the card's label, the opener keeps its words, and a choice closes the menu too
  const badge = el.querySelector<HTMLElement>('[id$=".badge"]')
  const menu = badge && list.parentElement!.closest<HTMLElement>('[popover]')
  // rows stand in the list or in its groups (a heading, then rows); a rule holds nothing
  const parts = [...options.children].filter((c) => c !== empty) as HTMLElement[]
  const groups = parts.filter((c) => /\.group\d+$/.test(c.id))
  const rules = parts.filter((c) => /\.sep\d+$/.test(c.id))
  const items = parts.filter((c) => !rules.includes(c)).flatMap((c) => (groups.includes(c) ? ([...c.children].slice(1) as HTMLElement[]) : [c]))
  // a row's words are its title: a description under it is not searched or chosen
  const wordsOf = (i: HTMLElement) => (i.querySelector('[id$="t"]') ?? i).textContent!
  const optionOf = (words: string) => [...(select?.options ?? [])].find((o) => o.value && o.textContent === words)
  const chosen = () => (select!.value ? select!.selectedOptions[0].textContent! : '')
  // what the tree shows as chosen, when its words are a row's
  // a popup's button may already say a row's words: that row is the chosen one
  let value = select ? chosen() : popup ? (items.map(wordsOf).find((w) => w === (badge?.textContent ?? placeholder)) ?? '') : (items.map(wordsOf).find((w) => w === ph.textContent) ?? '')

  const input = document.createElement('input')
  const attrs = { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': options.id, 'aria-label': select?.labels?.[0]?.firstChild?.textContent?.trim() || el.querySelector('[id$=".lb"]')?.textContent || (popup ? ph.textContent! : placeholder) }
  for (const [k, v] of Object.entries(attrs)) input.setAttribute(k, v)
  if (settings.invalid) input.setAttribute('aria-invalid', 'true')
  input.disabled = off
  // over the words the tree draws, in their type
  input.style.cssText = `position:absolute;inset:0;width:100%;box-sizing:border-box;margin:0;border:0;background:transparent;color:inherit;outline:none;padding:0`
  input.style.font = getComputedStyle(ph).font
  input.dir = ph.dir
  input.style.paddingInlineStart = getComputedStyle(field).paddingInlineStart
  field.append(input)
  // beside the chips the input takes the rest of the line
  if (many) field.style.flex = '1 1 50px'
  // right to left: the line runs backwards, so the order of choosing is read from the right
  // On a site that itself runs right to left core has turned every row, so the look's own turning is taken off.
  const turned = ph.dir === 'rtl' && getComputedStyle(box).direction === 'rtl'
  if (turned) for (const e of el.querySelectorAll<HTMLElement>('*')) e.style.order = '0'
  if (many && ph.dir === 'rtl') {
    Object.assign(box.style, { flexDirection: turned ? 'row' : 'row-reverse', justifyContent: 'flex-start' })
    for (const e of [...chips, field]) e.style.order = '0'
  }
  if (popup && !badge) {
    trigger.setAttribute('role', 'combobox')
    trigger.setAttribute('aria-label', placeholder)
  }
  // core draws a button's icon in the words' colour; shadcn's chevron after the words is grey in both schemes
  const chevron = popup && trigger.querySelector<SVGElement>('svg')
  if (chevron) chevron.style.opacity = settings.command ? '.5' : '.6'
  // the list hangs from the control, as Base UI's: core names the chevron (every button that opens a layer) as its anchor
  if (!popup) {
    box.style.setProperty('anchor-name', getComputedStyle(list).getPropertyValue('position-anchor'))
    trigger.style.setProperty('anchor-name', 'none')
  }
  if (many) options.setAttribute('aria-multiselectable', 'true')
  if (!popup && !off) {
    // disabled keeps the tree's words: at half opacity a placeholder's muted colour is under check's 3:1 floor
    ph.style.visibility = 'hidden'
    // beside chips the words show only where the tree shows them
    input.placeholder = many ? (getComputedStyle(ph).opacity === '0' ? '' : ph.textContent!) : placeholder
  }

  items.forEach((item) => item.setAttribute('role', 'option'))
  for (const g of groups) {
    g.setAttribute('role', 'group')
    g.setAttribute('aria-labelledby', g.children[0].id)
  }
  for (const r of rules) r.setAttribute('aria-hidden', 'true')
  options.setAttribute('role', 'listbox')
  options.setAttribute('aria-label', input.getAttribute('aria-label')!)

  const shown = () => items.filter((i) => i.style.display !== 'none')
  const active = activeList(input, shown, 'data-s-cbx')
  const open = () => list.matches(':popover-open')
  const match = settings.command ? inOrder : contains
  const filter = (query: string) => {
    for (const i of items) i.style.display = (!select || optionOf(wordsOf(i))) && match(wordsOf(i), query) ? 'flex' : 'none'
    for (const g of groups) g.style.display = ([...g.children].slice(1) as HTMLElement[]).some((i) => i.style.display !== 'none') ? '' : 'none'
    for (const r of rules) r.style.display = query ? 'none' : ''
    empty.style.display = shown().length ? 'none' : 'block'
    // the chosen one is marked on opening; the first match only when asked (Base UI's `autoHighlight`), and always as a Command
    const first = settings.command || (settings.auto && query) ? shown()[0] : undefined
    const at = many ? values[0] : value
    active.set((!query && at && shown().find((i) => wordsOf(i) === at)) || first, true)
  }
  const sync = () => {
    for (const i of items) {
      const on = many ? values.includes(wordsOf(i)) : wordsOf(i) === value
      i.setAttribute('aria-selected', String(on))
      ;(i.lastElementChild as HTMLElement).style.opacity = on ? '1' : '0'
    }
    // after a chip the words start at the input's edge, as shadcn's
    if (many) {
      field.style.paddingLeft = field.style.paddingRight = input.style.paddingLeft = input.style.paddingRight = '0'
      const side = ph.dir === 'rtl' ? 'paddingRight' : 'paddingLeft'
      field.style[side] = input.style[side] = values.length ? '0' : '6px'
    }
    for (const c of chips) c.style.display = values.includes(chipWords(c)) ? 'flex' : 'none'
    for (const v of values) box.insertBefore(chips.find((c) => chipWords(c) === v)!, field)
    if (badge) badge.textContent = value
    else if (popup) words.textContent = value || placeholder
    else if (many) input.value = ''
    else input.value = value
    // the X stands in the chevron's place while something is chosen
    if (clear) {
      clear.style.display = value ? 'inline-flex' : 'none'
      trigger.style.display = value ? 'none' : 'inline-flex'
    }
  }
  const drop = (words: string) => {
    values = values.filter((v) => v !== words)
    sync()
  }
  const choose = (next: string) => {
    // with chips a choice is added or taken back, and the list stays
    if (many) {
      if (values.includes(next)) values = values.filter((v) => v !== next)
      else values.push(next)
      sync()
      filter('')
      return
    }
    value = next
    if (select) {
      select.value = optionOf(next)?.value ?? ''
      select.dispatchEvent(new Event('input', { bubbles: true }))
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    sync()
  }
  const close = () => {
    list.hidePopover()
    menu?.hidePopover()
  }
  const show = () => {
    if (!open() && !off) list.showPopover({ source: popup ? trigger : box } as never)
  }

  list.addEventListener('toggle', () => {
    // the menu's row stays lit while the focus is in the list (`:focus-within` stops at a popover)
    if (menu) trigger.parentElement!.setAttribute('data-s-cbx', list.matches(':popover-open') ? 'on' : 'off')
    input.setAttribute('aria-expanded', String(open()))
    // shadcn's responsive demo is a Drawer under 768 px: the same list, at the bottom edge over a dimmed page
    if (settings.sheet) {
      list.style.cssText = ''
      if (open() && matchMedia('(max-width: 767px)').matches) Object.assign(list.style, { position: 'fixed', positionArea: 'none', inset: 'auto 0 0 0', margin: '0', width: '100%', borderRadius: '10px 10px 0 0', boxShadow: '0 0 0 100vmax rgb(0 0 0 / 0.5)' })
    }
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
    if (!popup && !many && !input.value) choose('')
    filter(popup || input.value !== value ? input.value : '')
  })
  if (!popup) input.addEventListener('click', show)
  else if (!badge)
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
        choose(wordsOf(item))
        if (!many) close()
      }
    } else if (e.key === 'Tab' && open()) list.hidePopover()
    else if (e.key === 'Backspace' && many && !input.value && values.length) drop(values[values.length - 1])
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
    choose(wordsOf(item))
    if (!many) close()
  })
  for (const c of chips)
    c.querySelector('button')!.addEventListener('click', () => {
      drop(chipWords(c))
      input.focus()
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
