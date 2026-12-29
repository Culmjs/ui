// The slots of shadcn.input-otp: the block's one text field, unseen over a row of boxes, each box showing one character (the `input-otp` library's way).
// The box at the caret is lit and draws a blinking caret; a full code keeps its last box selected, so typing replaces it. `data-s-chars` says what a character may be, `data-s-bad` that the code is wrong, `data-s-rtl` that it reads right to left.
const PATTERN: Record<string, RegExp> = { digits: /^\d*$/, alphanumeric: /^[a-zA-Z0-9]*$/ }

export default function mount(el: HTMLElement) {
  const stack = el.querySelector<HTMLElement>('[data-s-ready]')!
  const input = stack.querySelector('input')!
  const field = input.closest<HTMLElement>('label') ?? input.parentElement!
  const slots = [...el.querySelectorAll<HTMLElement>('[data-s-at]')]
  const row = slots[0].parentElement!.parentElement!
  const stop = new AbortController()
  const on = (t: EventTarget, type: string, f: (e: any) => void) => t.addEventListener(type, f, { signal: stop.signal })
  const length = slots.length
  const allowed = PATTERN[stack.dataset.sChars ?? ''] ?? /^/
  const bad = stack.dataset.sBad === 'yes'
  // the number keyboard, as on shadcn's page; where the code holds letters it would lock them out
  for (const [name, value] of Object.entries({ maxlength: String(length), autocomplete: 'one-time-code', inputmode: stack.dataset.sChars === 'alphanumeric' ? 'text' : 'numeric', spellcheck: 'false', autocapitalize: 'off' })) input.setAttribute(name, value)
  const words = (e: Element | null) => e?.textContent?.trim()
  const name = words(stack.querySelector('p')) || input.placeholder
  if (name) input.setAttribute('aria-label', name)
  const note = stack.lastElementChild!
  if (note.tagName === 'P' && words(note)) input.setAttribute('aria-describedby', (note.id ||= `s-otp-${Math.random().toString(36).slice(2)}`))
  if (bad) input.setAttribute('aria-invalid', 'true')
  if (input.value.length > length) input.value = input.value.slice(0, length)
  input.placeholder = ''
  // the slots repeat the field's value for the eye
  row.setAttribute('aria-hidden', 'true')
  // shadcn's rtl preview on a left-to-right site: the row is mirrored as a whole, each character turned back. On a right-to-left site core has mirrored it already.
  const rtl = () => getComputedStyle(row).direction === 'rtl'
  const flip = stack.dataset.sRtl === 'yes' && !rtl()
  if (flip) for (const e of [row, ...slots.map((s) => s.firstElementChild as HTMLElement)]) e.style.transform = 'scaleX(-1)'
  const back = flip || rtl()
  if (back) input.dir = 'rtl'
  stack.dataset.sReady = 'yes'
  // unseen, not hidden: it still takes the pointer, the keys, a paste and the browser's code suggestion
  Object.assign(field.style, { gap: '0', opacity: '0', zIndex: '2', display: 'flex' })
  Object.assign(input.style, { width: '100%', height: '100%', minHeight: '0', padding: '0', cursor: input.disabled ? 'default' : 'text' })
  let caret: Animation | undefined
  let good = input.value
  const draw = () => {
    const value = input.value
    const focused = document.activeElement === input
    const [from, to] = [input.selectionStart ?? 0, input.selectionEnd ?? 0]
    caret?.cancel()
    slots.forEach((slot, i) => {
      const active = focused && (from === to ? i === from : i >= from && i < to)
      slot.dataset.sAt = !active ? 'off' : bad ? 'bad' : 'on'
      // forced colours drop the ring: a transparent outline is painted there, and only there
      slot.style.outline = active ? '2px solid transparent' : ''
      slot.firstElementChild!.textContent = value[i] ?? '\u00a0'
      const bar = slot.lastElementChild as HTMLElement
      bar.style.opacity = active && !value[i] ? '1' : ''
      if (active && !value[i] && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        // shadcn's caret-blink: 1 s, on for the first and last three tenths
        caret = bar.animate([{ opacity: 1 }, { opacity: 0, offset: 0.2 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], { duration: 1000, iterations: Infinity, easing: 'ease-out' })
    })
  }
  /** A collapsed caret inside the code takes the character after it (after a delete, the one before), and a full code its last: typing then overwrites, as in shadcn. */
  const hold = (deleted = false) => {
    const at = input.selectionStart ?? 0
    if (document.activeElement === input && at === input.selectionEnd) {
      const size = input.value.length
      const i = deleted && at > 0 ? at - 1 : at
      if (at < size) input.setSelectionRange(i, i + 1)
      else if (size === length) input.setSelectionRange(length - 1, length)
    }
    draw()
  }
  on(input, 'input', (e: InputEvent) => {
    // a character or a paste that does not match is refused whole
    if (!allowed.test(input.value)) input.value = good
    else good = input.value
    hold(e.inputType?.startsWith('delete'))
  })
  const toEnd = () => {
    input.setSelectionRange(input.value.length, input.value.length)
    hold()
  }
  on(input, 'focus', toEnd)
  on(input, 'blur', draw)
  // as on shadcn's page: a click or a tap goes to the end of the code, a double click takes it whole
  on(input, 'click', toEnd)
  on(input, 'dblclick', () => {
    input.select()
    draw()
  })
  if (input.form) on(input.form, 'reset', () => setTimeout(() => {
    good = input.value
    draw()
  }))
  on(input, 'keydown', (e: KeyboardEvent) => {
    const at = input.selectionStart ?? 0
    const to = e.key === (back ? 'ArrowRight' : 'ArrowLeft') ? at - 1 : e.key === (back ? 'ArrowLeft' : 'ArrowRight') ? at + 1 : e.key === 'Home' || e.key === 'ArrowUp' ? 0 : e.key === 'End' || e.key === 'ArrowDown' ? input.value.length : undefined
    if (to === undefined || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    const next = Math.max(0, Math.min(to, input.value.length))
    input.setSelectionRange(next, next)
    hold()
  })
  on(document, 'selectionchange', () => document.activeElement === input && draw())
  draw()
  return () => stop.abort()
}
