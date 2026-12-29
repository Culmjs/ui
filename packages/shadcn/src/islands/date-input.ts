import { iso, parseIso } from './lib/dates.ts'
import picker from './date-picker.ts'
import type { Mount } from './types.ts'

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
/** shadcn reads English with chrono-node; this reads today, tomorrow, yesterday, "in 3 days", "next week", a weekday, and a date written with its year. */
function spoken(text: string): Date | undefined {
  const t = text.trim().toLowerCase()
  const now = new Date()
  const at = (days: number, months = 0) => new Date(now.getFullYear(), now.getMonth() + months, now.getDate() + days, 12)
  const fixed = ['yesterday', 'today', 'tomorrow'].indexOf(t)
  if (fixed >= 0) return at(fixed - 1)
  const m = /^(?:in (\d+|an?) |next )(day|week|month|year)s?$/.exec(t)
  if (m) {
    const n = +m[1] || 1
    return m[2] === 'day' ? at(n) : m[2] === 'week' ? at(7 * n) : at(0, m[2] === 'month' ? n : 12 * n)
  }
  const day = DAYS.indexOf(t.replace(/^next /, ''))
  if (day >= 0) return at((day - now.getDay() + 7) % 7 || 7)
  const written = /\d{4}/.test(t) ? new Date(text) : undefined
  return written && +written ? written : undefined
}

/** The date picker beside or behind a field: shadcn's input, natural-language and time examples. The block draws each field's words, and the browser's own field takes their place. */
const mount: Mount = (el, settings, api) => {
  const $ = (part: string) => el.querySelector<HTMLElement>(`[id$=".${part}"]`)!
  const time = $('timev')
  const note = $('note')
  const drawn = time || $('value')
  const trigger = $('pick')
  const input = document.createElement('input')
  if (time) Object.assign(input, { type: 'time', step: '1', name: `${el.parentElement!.querySelector<HTMLInputElement>('input[type=date]')?.name || ''}-time` })
  else input.placeholder = String(settings.pick).split('|')[0]
  input.defaultValue = drawn.textContent!.trim()
  input.style.cssText = 'all:unset;width:100%;min-width:0'
  drawn.replaceWith(input)
  const box = input.parentElement!
  box.style.opacity = '1'
  input.onfocus = () => input.matches(':focus-visible') && (box.style.boxShadow = '0 0 0 3px color-mix(in oklab, var(--s-c-shadcn-ring) 50%, transparent)')
  input.onblur = () => (box.style.boxShadow = '')
  const long = (d: Date) => d.toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' })
  let choose: (day?: string) => void
  let typing = false
  // the field is rewritten only when another day is chosen, not when the panel opens on the typed one
  let said = ''
  const off = picker(el, settings, api, (picked, go) => {
    choose = go
    const d = parseIso(picked)
    if (time || !d || picked === said) return
    said = picked
    if (!typing) input.value = long(d)
    if (note) note.querySelector('span')!.textContent = long(d)
  })
  const read = () => {
    const d = spoken(input.value)
    typing = true
    if (d) choose(iso(d))
    typing = false
  }
  // the words name the field (the time look: its button and its field), and a press on them goes there
  const name = (words: HTMLElement, control: HTMLElement) => {
    control.ariaLabel = words.textContent
    words.onclick = () => (control === trigger ? control.click() : control.focus())
  }
  name($('cap'), time ? trigger : input)
  if (time) name($('timecap'), input)
  else {
    input.oninput = read
    input.onkeydown = (e) => {
      if (e.key !== 'ArrowDown') return
      e.preventDefault()
      trigger.click()
    }
    // after a day the focus goes to shadcn's place, not back to where the panel was opened from: the field of natural language, else the button
    el.addEventListener('click', (e) => (e.target as HTMLElement).closest('td[data-day]') && (note ? input : trigger).focus())
    if (note) {
      // its words at the start are read at once
      note.style.opacity = '1'
      read()
    }
  }
  return off
}
export default mount
