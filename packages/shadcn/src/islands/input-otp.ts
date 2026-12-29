// The slots of shadcn.input-otp: the block's one text field, unseen over a row of boxes, each box showing one character (the `input-otp` library's way).
// The box at the caret is lit and draws a blinking caret; a full code keeps its last box selected, so typing replaces it. `data-s-chars` says what a character may be.
const PATTERN: Record<string, RegExp> = { digits: /^\d*$/, alphanumeric: /^[a-zA-Z0-9]*$/ }

export default function mount(el: HTMLElement) {
  const stack = el.querySelector<HTMLElement>('[data-s-ready]')!
  const input = stack.querySelector('input')!
  const field = input.closest<HTMLElement>('label') ?? input.parentElement!
  const slots = [...el.querySelectorAll<HTMLElement>('[data-s-at]')]
  const stop = new AbortController()
  const on = (t: EventTarget, type: string, f: (e: any) => void) => t.addEventListener(type, f, { signal: stop.signal })
  const length = slots.length
  const digits = stack.dataset.sChars === 'digits'
  const allowed = PATTERN[stack.dataset.sChars ?? ''] ?? /^/
  for (const [name, value] of Object.entries({ maxlength: String(length), autocomplete: 'one-time-code', inputmode: digits ? 'numeric' : 'text', spellcheck: 'false', autocapitalize: 'off' })) input.setAttribute(name, value)
  input.setAttribute('aria-label', stack.querySelector(':scope > p')?.textContent?.trim() || input.placeholder || 'One-time password')
  if (stack.dataset.sBad === 'yes') input.setAttribute('aria-invalid', 'true')
  input.placeholder = ''
  stack.dataset.sReady = 'yes'
  // unseen, not hidden: it still takes the pointer, the keys, a paste and the browser's code suggestion
  Object.assign(field.style, { position: 'absolute', inset: '0', margin: '0', gap: '0', opacity: '0', zIndex: '2', display: 'flex' })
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
      slot.dataset.sAt = !active ? 'off' : value[i] ? 'full' : 'caret'
      slot.firstElementChild!.textContent = value[i] ?? '\u00a0'
      if (active && !value[i] && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        // shadcn's caret-blink: 1 s, on for the first and last three tenths
        caret = slot.lastElementChild!.animate([{ opacity: 1 }, { opacity: 0, offset: 0.2 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], { duration: 1000, iterations: Infinity, easing: 'ease-out' })
    })
  }
  /** A collapsed caret inside the code takes the character after it, and a full code its last: typing then overwrites, as in shadcn. */
  const hold = () => {
    const at = input.selectionStart ?? 0
    if (document.activeElement === input && at === input.selectionEnd) {
      const size = input.value.length
      if (at < size) input.setSelectionRange(at, at + 1)
      else if (size === length) input.setSelectionRange(length - 1, length)
    }
    draw()
  }
  on(input, 'input', () => {
    // a character or a paste that does not match is refused whole
    if (!allowed.test(input.value)) input.value = good
    else good = input.value
    hold()
  })
  on(input, 'focus', () => {
    input.setSelectionRange(input.value.length, input.value.length)
    hold()
  })
  on(input, 'blur', draw)
  // where the pointer lands says which box: the unseen text is not drawn where the boxes are
  on(input, 'pointerup', (e: PointerEvent) => {
    const i = slots.findIndex((s) => e.clientX < s.getBoundingClientRect().right)
    const at = Math.min(i < 0 ? length : i, input.value.length)
    input.setSelectionRange(at, at)
    hold()
  })
  on(input, 'keydown', (e: KeyboardEvent) => {
    const at = input.selectionStart ?? 0
    const to = e.key === 'ArrowLeft' ? at - 1 : e.key === 'ArrowRight' ? at + 1 : e.key === 'Home' || e.key === 'ArrowUp' ? 0 : e.key === 'End' || e.key === 'ArrowDown' ? input.value.length : undefined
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
