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
  const chipWords = (c: HTMLElement) => c.querySelector('p')!.textContent!
  // a row an owner added or renamed has no chip of its own: the first one's shape, with the row's words
  const chipOf = (words: string) => {
    let c = chips.find((c) => chipWords(c) === words)
    if (c) return c
    c = chips[0].cloneNode(true) as HTMLElement
    for (const e of c.querySelectorAll('[id]')) e.removeAttribute('id')
    const cross = c.querySelector('button')!
    const name = cross.querySelector('span')!
    name.textContent = name.textContent!.replace(chipWords(c), () => words)
    c.querySelector('p')!.textContent = words
    c.id = `${chips[0].id}-${chips.length}`
    cross.id = `${c.id}x`
    cross.dataset.added = ''
    chips.push(c)
    return c
  }
  let values = chips.filter((c) => getComputedStyle(c).display !== 'none').map(chipWords)
  // the words of the button (its icon stays); the typed control's chevron holds them for a screen reader
  const words = [...trigger.querySelectorAll('span'), trigger].flatMap((e) => [...e.childNodes]).find((n) => n.nodeType === 3 && n.textContent!.trim())!
  const placeholder = words.textContent!
  // the dropdown-menu demo: the choice is written on the card's label, the opener keeps its words, and a choice closes the menu too
  const badge = el.querySelector<HTMLElement>('[id$=".badge"]')
  const menu = badge && list.parentElement!.closest<HTMLElement>('[popover]')
  // rows stand in the list or in its groups (a heading, then rows); a rule holds nothing
  const parts = [...options.children].filter((c) => c !== empty) as HTMLElement[]
  // a group is a heading and then rows, whatever its id
  const groups = parts.filter((c) => c.querySelector(':scope > p:first-child + div'))
  const rules = parts.filter((c) => !c.textContent!.trim())
  const items = parts.filter((c) => !rules.includes(c)).flatMap((c) => (groups.includes(c) ? ([...c.children].slice(1) as HTMLElement[]) : [c]))
  // a row's words are its title: a description under it is not searched or chosen
  const wordsOf = (i: HTMLElement) => (i.querySelector('p') ?? i).textContent!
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
  // rings and the list's edge are shadows, which forced colours drop: an outline no one sees otherwise
  const edge = (e: HTMLElement, on: boolean) => (e.style.outline = on ? '1px solid transparent' : '')
  input.onfocus = input.onblur = () => edge(box, document.activeElement === input)
  // the placeholder is the tree's own words under the input, so nothing changes as the script starts
  if (!popup && !off) {
    input.setAttribute('aria-placeholder', placeholder)
    if (!many) {
      // the `clear` look's tree says its chosen words there, in their colour
      if (value) ph.style.color = 'var(--s-c-shadcn-muted-foreground)'
      ph.textContent = placeholder
    }
  }
  const hint = () => (ph.style.visibility = input.value ? 'hidden' : '')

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
  const filter = (query: string, keep?: HTMLElement) => {
    for (const i of items) i.style.display = (!select || optionOf(wordsOf(i))) && match(wordsOf(i), query) ? 'flex' : 'none'
    for (const g of groups) g.style.display = ([...g.children].slice(1) as HTMLElement[]).some((i) => i.style.display !== 'none') ? '' : 'none'
    for (const r of rules) r.style.display = query ? 'none' : ''
    empty.style.display = shown().length ? 'none' : 'block'
    // the chosen one is marked on opening; the first match only when asked (Base UI's `autoHighlight`), and always as a Command
    const first = settings.command || (settings.auto && query) ? shown()[0] : undefined
    const at = many ? values[0] : value
    // a Command marks its first row on opening, a combobox the chosen one
    active.set(keep ?? ((!query && !settings.command && at && shown().find((i) => wordsOf(i) === at)) || first), true)
  }
  const sync = () => {
    for (const i of items) {
      const on = many ? values.includes(wordsOf(i)) : wordsOf(i) === value
      i.setAttribute('aria-selected', String(on))
      const check = i.querySelector<SVGElement>(':scope > svg')
      if (check) check.style.opacity = on ? '1' : '0'
    }
    // after a chip the words start at the input's edge, as shadcn's
    if (many) {
      field.style.paddingLeft = field.style.paddingRight = input.style.paddingLeft = input.style.paddingRight = '0'
      const side = ph.dir === 'rtl' ? 'paddingRight' : 'paddingLeft'
      field.style[side] = input.style[side] = values.length ? '0' : '6px'
    }
    if (many) for (const v of values) box.insertBefore(chipOf(v), field)
    for (const c of chips) c.style.display = values.includes(chipWords(c)) ? 'flex' : 'none'
    if (badge) badge.textContent = value
    else if (popup) words.textContent = value || placeholder
    else if (many) input.value = ''
    else input.value = value
    // the X stands in the chevron's place while something is chosen
    if (clear) {
      clear.style.display = value ? 'inline-flex' : 'none'
      trigger.style.display = value ? 'none' : 'inline-flex'
    }
    hint()
  }
  const drop = (words: string) => {
    values = values.filter((v) => v !== words)
    sync()
  }
  const choose = (next: string, row?: HTMLElement) => {
    // with chips a choice is added or taken back, and the list stays
    if (many) {
      if (values.includes(next)) values = values.filter((v) => v !== next)
      else values.push(next)
      sync()
      // the mark and the list stay on the row just chosen
      filter('', row)
      return
    }
    // New York's Command takes the choice back when the chosen row is chosen again
    value = settings.toggle && next === value ? '' : next
    if (select) {
      select.value = optionOf(value)?.value ?? ''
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
  // a choice after typing closes even with chips, as Base UI's
  const pick = (row: HTMLElement) => {
    const typed = !!input.value
    choose(wordsOf(row), row)
    if (!many || (typed && !popup)) close()
  }

  list.addEventListener('toggle', () => {
    edge(list, open())
    // the menu's row stays lit while the focus is in the list (`:focus-within` stops at a popover)
    if (menu) trigger.parentElement!.setAttribute('data-s-cbx', list.matches(':popover-open') ? 'on' : 'off')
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
  // shadcn's responsive demo is a Drawer under 768 px: the same list, at the bottom edge over a dimmed page, sliding up and down.
  // Placed before it shows, and the place is cleared only when the way down has ended.
  if (settings.sheet) {
    const shade = (a: number) => `0 0 0 100vmax rgb(0 0 0/${a})`
    const at = (y: string, a: number) => ({ translate: y, transform: 'none', scale: '1', opacity: 1, boxShadow: shade(a) })
    const down = at('0 100%', 0)
    const up = at('0 0', 0.5)
    const slide = (from: Keyframe, to: Keyframe) => list.animate([from, to], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, easing: 'cubic-bezier(.32,.72,0,1)' })
    list.addEventListener('beforetoggle', (e) => {
      if ((e as ToggleEvent).newState === 'open') {
        for (const a of list.getAnimations()) a.cancel()
        list.style.cssText = ''
        if (!matchMedia('(max-width: 767px)').matches) return
        Object.assign(list.style, { position: 'fixed', positionArea: 'none', inset: 'auto 0 0 0', margin: '0', width: '100%', borderRadius: '10px 10px 0 0', boxShadow: shade(0.5), transition: 'overlay .5s allow-discrete, display .5s allow-discrete' })
        slide(down, up)
      } else if (list.style.position) slide(up, down).onfinish = () => !open() && (list.style.cssText = '')
    })
  }
  // in a low window the list is as high as the room above or below the control, so it never lies over it
  if (!menu && !el.querySelector('[id$=".status"]')) {
    const fit = () => {
      if (!open() || list.style.position === 'fixed') return
      const r = (popup ? trigger : box).getBoundingClientRect()
      list.style.maxHeight = `${Math.max(r.top, innerHeight - r.bottom) - 10}px`
    }
    list.addEventListener('toggle', fit)
    addEventListener('resize', fit)
    addEventListener('scroll', fit, { capture: true, passive: true })
  }
  input.addEventListener('input', () => {
    hint()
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
      if (item) pick(item)
      else if (!many) close()
    } else if (e.key === 'Escape' && !open() && !popup && !many && input.value) {
      // Base UI: Escape on a closed control empties it
      e.preventDefault()
      choose('')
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
    if (item) pick(item)
  })
  // the chips' crosses, those made later too
  if (many)
    box.addEventListener('click', (e) => {
      const chip = chips.find((c) => c.querySelector('button')!.contains(e.target as Node))
      if (!chip) return
      drop(chipWords(chip))
      input.focus()
    })
  q('more')?.setAttribute('aria-label', 'Open menu')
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
    // a refused empty form puts the focus on the unseen select: the control shows the ring for it
    select.onfocus = select.onblur = () => {
      const on = document.activeElement === select
      box.style.boxShadow = on ? '0 0 0 3px color-mix(in oklab,var(--s-c-shadcn-ring) 50%,#0000)' : ''
      edge(box, on)
    }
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
