import type { Mount } from './types.ts'

// shadcn.message-scroller: @shadcn/react's MessageScroller over the block's own transcript. It opens at the newest message (a look with a status line at the top,
// one with position buttons at the last turn), follows new text while at the end, keeps the place when history is put above, and offers the jump to the end.
const PEEK = 64

const mount: Mount = (el) => {
  const $ = (id: string) => el.querySelector<HTMLElement>(`[id$=".${id}"]`)
  const view = $('body')!
  const latest = $('latest')!
  const status = $('status')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const atEnd = () => view.scrollHeight - view.clientHeight - view.scrollTop < 2
  let follow = true
  let height = 0
  let first = view.firstElementChild
  const sync = () => {
    follow = atEnd()
    height = view.scrollHeight
    latest.style.opacity = follow ? '0' : '1'
    latest.style.scale = follow ? '.95' : '1'
    latest.style.translate = follow ? '0 100%' : '0 0'
    latest.style.visibility = follow ? 'hidden' : 'visible'
    const words = follow ? 'You are at the bottom. You can only scroll up.' : view.scrollTop < 2 ? 'You are at the top. You can only scroll down.' : 'You can scroll both ways.'
    const p = status && (status.querySelector('p') ?? status)
    if (p && p.textContent !== words) p.textContent = words
  }
  const to = (where: string) => {
    // the last turn is the last user message: a user's bubble sits at the end of its row
    const turns = [...view.children].filter((m) => m.querySelector('[id$="u"]'))
    const turn = turns[turns.length - 1]
    view.scrollTop = where === 'start' ? 0 : where === 'last-anchor' && turn ? view.scrollTop + turn.getBoundingClientRect().top - view.getBoundingClientRect().top - PEEK - 20 : view.scrollHeight
    sync()
  }

  view.tabIndex = 0
  view.setAttribute('role', 'log')
  view.setAttribute('aria-label', $('title')!.textContent!)
  view.style.overflowAnchor = 'none'
  view.addEventListener('scroll', sync, { passive: true })
  latest.style.display = 'inline-flex'
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button')
    if (!b) return
    if (b === latest) {
      view.scrollTo({ top: view.scrollHeight, behavior: still ? 'auto' : 'smooth' })
      view.focus({ preventScroll: true })
    } else if (/\.pos\d$/.test(b.id)) to(b.textContent!.trim())
  })
  const seen = new MutationObserver(() => {
    if (view.firstElementChild !== first) view.scrollTop += view.scrollHeight - height
    else if (follow) view.scrollTop = view.scrollHeight
    first = view.firstElementChild
    sync()
  })
  seen.observe(view, { childList: true, subtree: true, characterData: true })
  to(status ? 'start' : $('pos1') ? 'last-anchor' : 'end')
  if (!still) latest.style.transition = 'opacity .2s, translate .2s, scale .2s'
  return () => seen.disconnect()
}

export default mount
