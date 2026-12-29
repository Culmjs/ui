import picker from './date-picker.ts'
import type { Mount } from './types.ts'

/** The date picker with New York's select of preset days over the month: a module of its own, so only its page carries it. */
const mount: Mount = (el, settings, api) => {
  const off = picker(el, settings, api)
  const $ = (part: string) => el.querySelector<HTMLElement>(`[id$=".${part}"]`)!
  const preset = $('preset')
  const face = preset.querySelector('button')!
  // the browser's own select, clear over the drawn face, as the calendar's dropdowns are
  const select = document.createElement('select')
  select.ariaLabel = face.textContent
  select.style.cssText = 'position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;background:var(--s-c-shadcn-popover);color:var(--s-c-shadcn-popover-foreground)'
  for (let i = 0, b; (b = $(`pre${i}`)); i++) select.add(new Option(b.textContent!, String(i)))
  select.selectedIndex = -1
  select.onchange = () => {
    $(`pre${select.value}`).click()
    // the words only: the button's icon stays
    for (const n of face.childNodes) if (n.nodeType === 3) n.textContent = select.selectedOptions[0].text
  }
  select.onfocus = () => select.matches(':focus-visible') && (face.style.boxShadow = '0 0 0 3px color-mix(in oklab, var(--s-c-shadcn-ring) 50%, transparent)')
  select.onblur = () => (face.style.boxShadow = '')
  face.tabIndex = -1
  face.ariaHidden = 'true'
  preset.append(select)
  // the focus on opening is the select's, not the month's
  $('m0prev').autofocus = false
  select.autofocus = true
  return off
}
export default mount
