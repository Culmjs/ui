import type { Mount } from './types.ts'
import scroller from './lib/scroller.ts'

// The previews of shadcn's message scroller page that replay a conversation written in the block: a press shows the next hidden message, a reply follows its question and is
// streamed (timing read from the live page), the turn is anchored under the top, Restart starts over. The hidden `cfg0` node says which kind of replay, `cfg1..` the words at its end.
const WAIT = 1090 // ms before a reply starts
const TICK = 52 // ms a step of three words
// the live page's entrances of a sent message, in the preset menu's order: shift x px, shift y px, scale, blur px, ms
const ENTER = [[0, 0, 1, 0, 220], [0, 10, 1, 0, 270], [18, 0, 1, 0, 290], [0, 6, 0.94, 0, 240], [0, 12, 0.96, 0, 260], [0, 6, 1, 4, 350], [0, 0, 0.98, 0, 250]]

const mount: Mount = (el) => {
  const mode = el.querySelector('[id$=".cfg0"]')?.textContent ?? ''
  const t = scroller(el, mode === 'stream')
  const { $, words, view, still, items, shown, isUser } = t
  const done = [1, 2].map((i) => $(`cfg${i}`)?.textContent ?? '')
  const rtl = getComputedStyle(view).direction === 'rtl'
  const hidden = items().filter((m) => !shown(m))
  const queue = mode === 'history' ? [] : hidden
  const older = mode === 'history' ? hidden : []
  let next = 0
  let timer = 0
  let preset = $('preset') ? 0 : 1 // without a preset menu a sent message slides up, as shadcn's
  let role = 1 // anchoring: whose turns settle, 1 the user's
  // the preset menu's chosen row lies over its select, as shadcn's (a margin turns with the menu when room runs out below)
  const lift = () => {
    const menu = $('presetmenu')
    if (menu) menu.style.marginTop = `${-36 - 32 * preset}px`
  }
  lift()
  // core turns a block's margin and padding right to left, not its inset: the check mark's side is turned here
  if (rtl && $('presetcheck')) Object.assign($('presetcheck')!.style, { right: 'auto', left: '8px' })
  // shadcn's select is a combobox over a list of options; its name is the card's title, its value its words
  $('preset')?.setAttribute('role', 'combobox')
  $('preset')?.setAttribute('aria-label', $('title')!.textContent!)
  $('presetmenu')?.setAttribute('role', 'listbox')
  $('presetmenu')?.querySelectorAll('button').forEach((b, i) => (b.setAttribute('role', 'option'), b.setAttribute('aria-selected', String(i === preset))))
  // where a turn settles below the top: 64 px of the one before, more in the preview with the slider
  let peek = $('track') ? 108 - t.PAD : 64

  // the draft, the queue's end and what each button can still do
  const off = (id: string, is: boolean) => {
    const b = $(id) as HTMLButtonElement | null
    if (!b) return
    b.disabled = is
    b.style.opacity = is ? '.5' : '1'
  }
  // demo and previous context draw Restart enabled, as shadcn's: it stays so
  const restarts = $('reload') && getComputedStyle($('reload')!).opacity === '1'
  const draft = $('draft')
  const first = draft?.textContent ?? ''
  const act = $('act')
  const actWords = [act?.textContent ?? '', $('note')?.textContent ?? '']
  const state = (busy = false) => {
    view.setAttribute('aria-busy', String(busy))
    const left = mode === 'history' ? !!older[0] && !shown(older[0]) : next < queue.length
    off('reload', busy || (!restarts && (mode === 'history' ? left : !next)))
    off('send', busy || !left)
    off('act', !left)
    words(draft, left ? (queue[next]?.textContent ?? first) : done[0])
    if (mode === 'marker') (words(act, next ? done[0] : actWords[0]), words($('note'), next ? done[1] : actWords[1]))
    if (mode === 'history') words(act, left ? actWords[0] : done[0])
    const empty = $('empty')
    if (empty) empty.style.display = items().some(shown) ? 'none' : ''
  }

  const isMark = (m: HTMLElement) => getComputedStyle(m).gridTemplateColumns !== 'none'
  const show = (m: HTMLElement, enter: boolean) => {
    m.style.display = isMark(m) ? 'grid' : 'flex' // the marker is a grid: its two lines are its side columns
    if (!enter || still) return
    const [x, y, scale, blur, ms] = ENTER[preset]
    m.style.transformOrigin = rtl ? 'left bottom' : 'right bottom'
    m.animate([{ opacity: 0, translate: `${rtl ? -x : x}px ${y}px`, scale, filter: `blur(${blur}px)` }, { opacity: 1, translate: '0 0', scale: 1, filter: 'blur(0)' }], { duration: ms, easing: preset === 4 ? 'cubic-bezier(.34,1.4,.64,1)' : 'ease-out' })
  }
  // the reply is written into its own text nodes, so its links and bold words stay; a picture waits for the words above it
  const kept = new Map<Text, string>()
  const held = new Set<HTMLElement>()
  const stream = (m: HTMLElement) => {
    const parts: (Text | HTMLElement)[] = []
    const words: string[][] = []
    const walk = document.createTreeWalker(m, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n instanceof Text) {
        const full = kept.get(n) ?? n.data
        kept.set(n, full)
        n.data = ''
        parts.push(n)
        words.push(full.match(/\s*\S+\s*/g) ?? [full])
      } else if ((n as Element).matches('img, video, iframe')) {
        const media = n as HTMLElement
        held.add(media)
        media.style.visibility = 'hidden'
        parts.push(media)
        words.push([])
      }
    }
    show(m, false)
    let at = 0
    let n = 0
    const step = () => {
      for (; at < parts.length && !words[at].length; at++) (parts[at] as HTMLElement).style.visibility = ''
      if (at < parts.length) {
        n += 3
        ;(parts[at] as Text).data = words[at].slice(0, n).join('')
        if (n >= words[at].length) (at++, (n = 0))
      }
      if (at < parts.length) timer = window.setTimeout(step, TICK)
      else state()
    }
    step()
  }
  const send = () => {
    const m = queue[next++]
    if (!m) return
    // the gutter is kept from the first press, so that no line rewraps once the transcript overflows
    view.style.scrollbarGutter = 'stable'
    if (mode === 'anchor') {
      show(m, false)
      state()
      if (isUser(m) === (role === 1)) t.settle(m, peek)
      else (t.space(), t.sync())
      return
    }
    show(m, mode !== 'marker')
    // group chat: the marker is the turn; what is said under it leaves it where it is
    if (mode === 'marker' && !isMark(m)) {
      state()
      t.space()
      t.sync()
      return
    }
    const reply = mode !== 'marker' && isUser(m) ? queue[next] : undefined
    if (reply) next++
    // the draft's new words resize the transcript: write them before the turn is placed
    state(!!reply)
    t.settle(m, peek)
    if (reply) timer = window.setTimeout(() => stream(reply), WAIT)
  }
  const reset = () => {
    clearTimeout(timer)
    for (const [node, text] of kept) node.data = text
    for (const media of held) media.style.visibility = ''
    for (const m of [...queue, ...older]) m.style.display = 'none'
    next = 0
    t.free()
    state()
    t.open(mode === 'history' || thumb ? 'end' : 'last-anchor', peek)
  }

  // previous-context's slider
  const thumb = $('thumb')
  if (thumb) {
    const track = $('track')!
    let value = 64
    const slide = (to: number) => {
      value = Math.round(Math.min(128, Math.max(64, to)))
      const x = ((value - 64) / 64) * 59
      thumb.style.insetInlineStart = `${x}px`
      // (a block's inset is the left one: the module puts the fill at the start side)
      Object.assign($('fill')!.style, { left: 'auto', insetInlineStart: '0', display: x ? 'flex' : 'none', width: `${x + 8}px` })
      thumb.setAttribute('aria-valuenow', String(value))
      words($('extra'), `${value}px`)
      peek = value + 44 - t.PAD
    }
    for (const [k, v] of Object.entries({ role: 'slider', tabindex: '0', 'aria-label': $('peek')?.textContent ?? '', 'aria-valuemin': '64', 'aria-valuemax': '128' })) thumb.setAttribute(k, v)
    track.style.touchAction = 'none'
    slide(64)
    const at = (e: PointerEvent) => {
      const r = track.getBoundingClientRect()
      slide(64 + (((rtl ? r.right - e.clientX : e.clientX - r.left) - 8) / 59) * 64)
    }
    track.addEventListener('pointerdown', (e) => (track.setPointerCapture(e.pointerId), at(e), thumb.focus()))
    track.addEventListener('pointermove', (e) => e.buttons && at(e))
    thumb.addEventListener('keydown', (e) => {
      const by = ({ ArrowLeft: rtl ? 1 : -1, ArrowDown: -1, ArrowRight: rtl ? -1 : 1, ArrowUp: 1, Home: -64, End: 64 } as Record<string, number>)[e.key]
      if (!by) return
      e.preventDefault()
      slide(value + by)
    })
  }

  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button')
    if (!b) return
    const id = b.id.slice(b.id.lastIndexOf('.') + 1)
    const chip = /^role(\d)(on)?$/.exec(id)
    const menu = b.closest<HTMLElement>('[popover]')
    if (id === 'send' || (id === 'act' && mode !== 'history')) send()
    else if (id === 'act') {
      const before = view.scrollHeight - view.scrollTop
      older.forEach((m) => show(m, false))
      view.scrollTop = view.scrollHeight - before
      state()
      t.sync()
    } else if (id === 'reload') reset()
    else if (chip) {
      const other = role !== Number(chip[1])
      t.pick('role', (role = Number(chip[1])), 2)
      // as shadcn's: the other role starts the conversation over, so the two are compared from the same point
      if (other && next) reset()
    }
    else if (menu?.id.endsWith('.presetmenu')) {
      preset = [...menu.querySelectorAll('button')].indexOf(b)
      lift()
      const select = $('preset')!
      select.lastChild!.textContent = b.textContent!.trim() // the chevron is the button's other child
      // as wide as its words and the chevron after them, never under the 80 px it is drawn at
      select.style.width = 'max-content'
      const width = Math.max(80, select.offsetWidth + 22)
      select.style.width = `${width}px`
      $('preseti')!.style.insetInlineStart = `${width - 28}px`
      for (const o of menu.querySelectorAll('button')) o.setAttribute('aria-selected', String(o === b))
      // the one check mark moves to the chosen row
      b.parentElement!.append($('presetcheck')!)
    }
  })
  state()
  t.open(mode === 'history' || thumb ? 'end' : 'last-anchor', peek)
  return () => (clearTimeout(timer), t.stop())
}

export default mount
