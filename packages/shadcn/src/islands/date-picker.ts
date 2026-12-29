import { calendar, type Painted } from './lib/calendar.ts'
import { pickerText } from './lib/dates.ts'
import type { Mount } from './types.ts'

/** The calendar (lib/calendar.ts) in a popover, under a button that says what is chosen. */
const mount = (el: HTMLElement, settings: Record<string, unknown>, _?: unknown, heard?: (picked: string, choose: (day?: string) => void) => void) => {
  const $ = (part: string) => el.querySelector<HTMLElement>(`[id$=".${part}"]`)!
  const trigger = $('pick')
  const panel = $('panel')
  // the words before a date, the form of a date, whether a chosen day shuts the panel, the words after each day
  const [blank, form, close, ends] = String(settings.pick).split('|')
  let back: (day?: string) => void
  const painted: Painted = (picked, c, goBack) => {
    back = goBack
    const words = pickerText(picked, c, form, ends)
    // the words only: the button's icon stays
    for (const n of trigger.childNodes) if (n.nodeType === 3) n.textContent = words || blank
    trigger.style.color = words ? 'inherit' : ''
    heard?.(picked, goBack)
  }
  const off = calendar(el, { ...settings, painted })
  // drawn unseen where only the visitor's clock names the month
  for (const n of panel.children) (n as HTMLElement).style.opacity = '1'
  // opened: the month of the chosen day again, and the focus on the first control, as shadcn's popover has it
  $('m0prev').autofocus = true
  panel.ontoggle = () => back()
  const listening = new AbortController()
  // after the calendar's own listener, so the day is chosen by now
  el.addEventListener('click', (e) => close && (e.target as HTMLElement).closest('td[data-day]')?.querySelector('button:not(:disabled)') && panel.hidePopover(), listening)
  // shadcn's label is the button's own: a press on it presses the button (ours is words beside the island)
  const label = el.parentElement!.querySelector<HTMLElement>(':scope > span')
  if (label?.textContent?.trim()) {
    label.addEventListener('click', () => trigger.click(), listening)
    // and it names the button to a screen reader, as a label of the button does
    trigger.ariaLabel = label.textContent
  }
  return () => (listening.abort(), off())
}
export default mount satisfies Mount
