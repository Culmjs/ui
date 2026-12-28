import type { Mount } from './types.ts'

// shadcn.message-scroller: @shadcn/react's MessageScroller over the block's own transcript, and the replay each preview of shadcn's page runs: a press shows the next hidden message,
// a reply follows its question and is streamed (timing read from the live page), the turn is anchored under the top, Restart starts over. The hidden `cfg0` node says which kind.
// A transcript without one (a real source later) opens at the newest message, follows new text while at the end, keeps the place when history is put above and offers the jump.
const WAIT = 1090 // ms before a reply starts
const TICK = 52 // ms a step of three words
// the live page's entrances of a sent message: [from, ms, easing]
const ENTER: Record<string, [Keyframe, number, string?]> = {
  Fade: [{}, 220],
  'Slide Up': [{ translate: '0 10px' }, 270],
  'Slide Side': [{ translate: '18px 0' }, 290],
  Pop: [{ translate: '0 6px', scale: 0.94 }, 240],
  'Spring Bounce': [{ translate: '0 12px', scale: 0.96 }, 260, 'cubic-bezier(.34,1.4,.64,1)'],
  'Blur Fade': [{ translate: '0 6px', filter: 'blur(4px)' }, 350],
  'Scale Fade': [{ scale: 0.98 }, 250],
}

const mount: Mount = (el) => {
  const $ = (id: string) => el.querySelector<HTMLElement>(`[id$=".${id}"]`)
  const all = (re: RegExp) => [...el.querySelectorAll<HTMLElement>('[id]')].filter((e) => re.test(e.id))
  const view = $('body')!
  const latest = $('latest')!
  const status = $('status')
  const mode = $('cfg0')?.textContent ?? ''
  const done = all(/\.cfg[1-9]$/).map((e) => e.textContent!)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const items = () => [...view.children].filter((m): m is HTMLElement => !m.id.endsWith('.empty'))
  const queue = items().filter((m) => getComputedStyle(m).display === 'none' && mode !== 'history')
  const older = mode === 'history' ? items().filter((m) => getComputedStyle(m).display === 'none') : []
  const isUser = (m: Element) => !!m.querySelector('[id$="u"]')
  const PAD = parseFloat(getComputedStyle(view).paddingTop)
  let follow = true
  let height = 0
  let extra = 0
  let anchor: number | undefined
  let next = 0
  let timer = 0
  let preset = 'Fade'
  let peek = mode === 'turns' && $('track') ? 108 - PAD : 64

  const atEnd = () => view.scrollHeight - view.clientHeight - view.scrollTop < 2
  const words = (e: HTMLElement | null | undefined, text: string) => {
    const p = e && (e.querySelector('p') ?? e)
    if (p && p.textContent !== text) p.textContent = text
  }
  const sync = () => {
    follow = atEnd()
    height = view.scrollHeight
    const end = follow || (extra > 0 && content() - view.clientHeight - view.scrollTop < 2)
    latest.style.opacity = end ? '0' : '1'
    latest.style.scale = end ? '.95' : '1'
    latest.style.translate = end ? '0 100%' : '0 0'
    latest.style.visibility = end ? 'hidden' : 'visible'
    // scroll-fade-b: the last 40 px fade while there is more below
    view.style.maskImage = end ? '' : 'linear-gradient(#000 calc(100% - 40px), #0000)'
    words(status, end ? 'You are at the bottom. You can only scroll up.' : view.scrollTop < 2 ? 'You are at the top. You can only scroll down.' : 'You can scroll both ways.')
    outline()
  }
  // the room under the transcript that lets a turn reach the top
  const top = (m: Element) => view.scrollTop + m.getBoundingClientRect().top - view.getBoundingClientRect().top
  const shown = (m: HTMLElement) => getComputedStyle(m).display !== 'none'
  // the text's own height: scrollHeight is never less than the box
  const content = () => {
    const last = items().filter(shown).at(-1)
    return last ? top(last) + last.offsetHeight + PAD : 0
  }
  const space = () => {
    const want = anchor === undefined ? 0 : Math.max(0, anchor + view.clientHeight - content())
    if (Math.abs(want - extra) > 0.5) view.style.paddingBottom = `${PAD + (extra = want)}px`
  }
  const settle = (m: Element) => {
    anchor = Math.max(0, top(m) - PAD - (items().filter(shown)[0] === m ? 0 : peek))
    space()
    view.scrollTop = anchor
    sync()
  }
  const turns = () => items().filter((m) => isUser(m) && shown(m))
  const jump = (m?: Element) => {
    if (!m) return
    anchor = undefined
    space()
    view.scrollTop = top(m) - PAD
    sync()
  }
  const outline = () => {
    const list = turns()
    const current = list.filter((m) => top(m) - view.scrollTop < view.clientHeight / 2).length || 1
    all(/\.bar\d$/).forEach((b, i) => (b.style.opacity = i === current - 1 ? '1' : '.4'))
  }

  // the draft, the queue's end and what each button can still do
  const button = (id: string) => $(id) as HTMLButtonElement | null
  const off = (id: string, is: boolean) => {
    const b = button(id)
    if (!b) return
    b.disabled = is
    b.style.opacity = is ? '.5' : ''
  }
  const draft = $('draft')
  const first = draft?.textContent ?? ''
  const act = button('act')
  const actWords = [act?.textContent ?? '', $('note')?.textContent ?? '']
  const state = (busy = false) => {
    const left = mode === 'history' ? (older[0] && !shown(older[0]) ? 1 : 0) : queue.length - next
    off('reload', mode !== '' && !busy && (mode === 'history' ? !!left : !next))
    off('send', mode !== '' && (busy || !left))
    off('act', mode !== '' && !left)
    if (draft) words(draft, left ? queue[next].textContent! : mode ? (done[0] ?? first) : first)
    if (act && mode === 'marker') (words(act, next ? done[0] : actWords[0]), words($('note'), next ? done[1] : actWords[1]))
    if (act && mode === 'history') words(act, left ? actWords[0] : done[0])
    const empty = $('empty')
    if (empty) empty.style.display = items().some(shown) ? 'none' : ''
  }

  const show = (m: HTMLElement, enter: boolean) => {
    m.style.display = 'flex'
    if (!enter || still) return
    const [from, ms, easing] = ENTER[preset]
    m.style.transformOrigin = 'right bottom'
    m.animate([{ opacity: 0, ...from }, { opacity: 1, translate: '0 0', scale: 1, filter: 'blur(0)' }], { duration: ms, easing: easing ?? 'ease-out' })
  }
  const texts = new Map<HTMLElement, string>()
  const stream = (m: HTMLElement) => {
    const ps = [...m.querySelectorAll('p')]
    const full = ps.map((p) => (texts.get(p) ?? p.textContent!).split(' '))
    ps.forEach((p, i) => (texts.set(p, full[i].join(' ')), (p.textContent = '')))
    show(m, false)
    let at = 0
    let n = 0
    const step = () => {
      n += 3
      ps[at].textContent = full[at].slice(0, n).join(' ')
      if (n >= full[at].length) (at++, (n = 0))
      if (at < ps.length) timer = window.setTimeout(step, TICK)
      else state()
    }
    step()
  }
  const send = () => {
    const m = queue[next++]
    if (!m) return
    if (mode === 'anchor') {
      const role = view.closest('[data-s-role]')?.getAttribute('data-s-role') ?? 'user'
      show(m, false)
      state()
      if (isUser(m) === (role === 'user')) settle(m)
      else (space(), sync())
      return
    }
    show(m, mode !== 'marker')
    const reply = mode !== 'marker' && isUser(m) ? queue[next] : undefined
    if (reply) next++
    // the draft's new words resize the transcript: write them before the turn is placed
    state(!!reply)
    settle(m)
    if (reply) timer = window.setTimeout(() => stream(reply), WAIT)
  }
  const reset = () => {
    clearTimeout(timer)
    for (const [p, text] of texts) p.textContent = text
    for (const m of [...queue, ...older]) m.style.display = 'none'
    next = 0
    anchor = undefined
    space()
    state()
    open(mode === 'history' ? 'end' : 'last-anchor')
  }
  const open = (where: string) => {
    anchor = undefined
    space()
    const list = turns()
    const turn = list[list.length - 1]
    if (where === 'last-anchor' && turn) settle(turn)
    else ((view.scrollTop = where === 'start' ? 0 : view.scrollHeight), sync())
  }

  // previous-context's slider
  const thumb = $('thumb')
  const slide = (to: number) => {
    const v = Math.round(Math.min(128, Math.max(64, to)))
    const x = ((v - 64) / 64) * 59
    thumb!.style.left = `${x}px`
    $('fill')!.style.width = `${x ? x + 8 : 0}px`
    thumb!.setAttribute('aria-valuenow', String(v))
    words($('extra'), `${v}px`)
    peek = v + 108 - PAD - 64
  }
  if (thumb) {
    const track = $('track')!
    thumb.setAttribute('role', 'slider')
    thumb.setAttribute('tabindex', '0')
    thumb.setAttribute('aria-label', 'Previous message peek')
    thumb.setAttribute('aria-valuemin', '64')
    thumb.setAttribute('aria-valuemax', '128')
    thumb.setAttribute('aria-valuenow', '64')
    track.style.touchAction = 'none'
    const at = (e: PointerEvent) => slide(64 + ((e.clientX - track.getBoundingClientRect().left - 8) / 59) * 64)
    track.addEventListener('pointerdown', (e) => (track.setPointerCapture(e.pointerId), at(e), thumb.focus()))
    track.addEventListener('pointermove', (e) => e.buttons && at(e))
    thumb.addEventListener('keydown', (e) => {
      const by = ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -64, End: 64 } as Record<string, number>)[e.key]
      if (!by) return
      e.preventDefault()
      slide(Number(thumb.getAttribute('aria-valuenow')) + by)
    })
  }

  const rail = $('rail')
  view.tabIndex = 0
  view.setAttribute('role', 'log')
  view.setAttribute('aria-label', $('title')!.textContent!)
  view.style.overflowAnchor = 'none'
  view.addEventListener('scroll', sync, { passive: true })
  latest.style.display = 'inline-flex'
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button')
    if (!b) return
    const id = b.id.slice(b.id.lastIndexOf('.') + 1)
    const menu = b.closest<HTMLElement>('[popover]')
    if (b === latest) {
      anchor = undefined
      space()
      view.scrollTo({ top: view.scrollHeight, behavior: still ? 'auto' : 'smooth' })
      view.focus({ preventScroll: true })
    } else if (id === 'send' || (id === 'act' && mode !== 'history')) send()
    else if (id === 'act') {
      const before = view.scrollHeight - view.scrollTop
      older.forEach((m) => show(m, false))
      view.scrollTop = view.scrollHeight - before
      state()
      sync()
    } else if (b === rail) {
      // the pointer already opened it: the click must not close it
      e.preventDefault()
      $('railmenu')?.showPopover()
    } else if (id === 'reload') reset()
    else if (/^pos\d$/.test(id)) open(b.textContent!.trim())
    else if (menu?.id.endsWith('.presetmenu')) {
      preset = b.textContent!.trim()
      words($('preset'), preset)
    } else if (menu) jump(turns()[[...menu.querySelectorAll('button')].indexOf(b)])
  })
  // the outline opens under a pointer, as shadcn's hover card
  rail?.addEventListener('pointerenter', () => $('railmenu')?.showPopover())

  // one observer: text put in above keeps the place (a live source), new text is followed while it streams
  let top0 = view.firstElementChild
  const seen = new MutationObserver(() => {
    if (view.firstElementChild !== top0) view.scrollTop += view.scrollHeight - height
    top0 = view.firstElementChild
    space()
    if (follow && (mode === 'stream' || mode === '')) view.scrollTop = anchor === undefined || content() - view.clientHeight > anchor ? view.scrollHeight : anchor
    sync()
  })
  seen.observe(view, { childList: true, subtree: true, characterData: true })
  state()
  open(status ? 'start' : $('pos1') ? 'last-anchor' : 'end')
  if (!still) latest.style.transition = 'opacity .2s, translate .2s, scale .2s'
  return () => (clearTimeout(timer), seen.disconnect())
}

export default mount
