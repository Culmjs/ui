// @shadcn/react's MessageScroller over the block's own transcript: opens where asked, says where the reader is, offers the end, keeps the place when text goes above
// and follows new text at the end. Both message scroller modules start here. Every word it writes is read from the block's hidden nodes.
export default function scroller(el: HTMLElement, follows: boolean) {
  const $ = (id: string) => el.querySelector<HTMLElement>(`[id$=".${id}"]`)
  const all = (re: RegExp) => [...el.querySelectorAll<HTMLElement>('[id]')].filter((e) => re.test(e.id))
  const view = $('body')!
  const latest = $('latest')!
  const status = $('status')
  const says = [1, 2, 3].map((i) => $(`say${i}`)?.textContent ?? '') // at the top, at the bottom, between
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const PAD = parseFloat(getComputedStyle(view).paddingTop)
  let follow = true
  let height = 0
  let extra = 0
  let anchor: number | undefined
  let taken = false // the reader asked for the end: held until they scroll, whatever grows meanwhile
  let size = 0

  const items = () => [...view.children].filter((m): m is HTMLElement => !m.id.endsWith('.empty'))
  const shown = (m: HTMLElement) => getComputedStyle(m).display !== 'none'
  // a user's message is one that stands at the end side: what an owner adds is known the same way, whatever its id
  const isUser = (m: Element) => [...m.children].some((c) => getComputedStyle(c).alignSelf.endsWith('end'))
  const turns = () => items().filter((m) => isUser(m) && shown(m))
  const top = (m: Element) => view.scrollTop + m.getBoundingClientRect().top - view.getBoundingClientRect().top
  // the text's own height: scrollHeight is never less than the box
  const content = () => {
    const last = items().filter(shown).at(-1)
    return last ? top(last) + last.offsetHeight + PAD : 0
  }
  const words = (e: HTMLElement | null | undefined, text = '') => {
    const p = e && (e.querySelector('p') ?? e)
    if (p && text && p.textContent !== text) p.textContent = text
  }
  const atEnd = () => view.scrollHeight - view.clientHeight - view.scrollTop < 2
  const outline = () => {
    const current = turns().filter((m) => top(m) - view.scrollTop < view.clientHeight / 2).length || 1
    const bars = all(/\.bar\d+$/)
    bars.forEach((b, i) => (b.style.opacity = i === Math.min(current, bars.length) - 1 ? '1' : '.4'))
    $('railmenu')?.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-current', String(i === current - 1))
      b.style.fontWeight = i === current - 1 ? '600' : ''
    })
  }
  const sync = () => {
    follow = atEnd()
    height = view.scrollHeight
    size = content()
    const end = taken || follow || (extra > 0 && content() - view.clientHeight - view.scrollTop < 2)
    latest.style.opacity = end ? '0' : '1'
    latest.style.scale = end ? '.95' : '1'
    latest.style.translate = end ? '0 100%' : '0 0'
    latest.style.visibility = end ? 'hidden' : 'visible'
    // scroll-fade-b: the last 40 px fade while there is more below
    view.style.maskImage = end ? '' : 'linear-gradient(#000 calc(100% - 40px), #0000)'
    words(status, says[end ? 1 : view.scrollTop < 2 ? 0 : 2])
    outline()
  }
  // the room under the transcript that lets a turn reach the top
  const space = () => {
    const want = anchor === undefined ? 0 : Math.max(0, anchor + view.clientHeight - content())
    if (Math.abs(want - extra) > 0.5) view.style.paddingBottom = `${PAD + (extra = want)}px`
  }
  const free = () => {
    taken = false
    anchor = undefined
    space()
  }
  /** Put a turn under the top, `peek` px of what is before it showing. */
  const settle = (m: Element, peek: number) => {
    anchor = Math.max(0, top(m) - PAD - (items().filter(shown)[0] === m ? 0 : peek))
    space()
    view.scrollTop = anchor
    sync()
  }
  const jump = (m?: Element) => {
    if (!m) return
    free()
    view.scrollTo({ top: top(m) - PAD, behavior: still ? 'auto' : 'smooth' })
    sync()
  }
  const open = (where: string, peek = 64) => {
    free()
    const turn = turns().at(-1)
    // as shadcn's: last-anchor falls back to the end when the last turn fits
    if (where === 'last-anchor' && turn && content() - top(turn) + PAD > view.clientHeight) settle(turn, peek)
    else ((view.scrollTop = where === 'start' ? 0 : view.scrollHeight), sync())
  }

  /** Show the chosen pill of a row of `n`, and keep the focus on it. */
  const pick = (name: string, i: number, n: number) => {
    for (let k = 1; k <= n; k++) {
      $(`${name}${k}`)!.style.display = k === i ? 'none' : 'inline-flex'
      $(`${name}${k}on`)!.style.display = k === i ? 'inline-flex' : 'none'
    }
    $(`${name}${i}on`)!.focus({ preventScroll: true })
  }

  view.tabIndex = 0
  view.setAttribute('role', 'log')
  view.setAttribute('aria-relevant', 'additions')
  // a pill and its chosen twin are two buttons: a screen reader hears which is pressed
  for (const b of all(/\.(pos|role)\d(on)?$/)) b.setAttribute('aria-pressed', String(b.id.endsWith('on')))
  view.setAttribute('aria-label', $('title')!.textContent!)
  view.style.overflowAnchor = 'none'
  view.addEventListener('scroll', sync, { passive: true })
  latest.style.display = 'inline-flex'
  const toEnd = () => view.scrollTo({ top: view.scrollHeight, behavior: still ? 'auto' : 'smooth' })
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) view.addEventListener(type, () => (taken = false), { passive: true })
  latest.addEventListener('click', () => {
    free()
    taken = true
    toEnd()
    view.focus({ preventScroll: true })
  })
  // a word too wide for the card wraps, so that the card does not cut it and the lines around it with it
  for (const e of view.querySelectorAll<HTMLElement>('p, a')) e.style.overflowWrap = 'anywhere'
  // text put in above keeps the place (a live source); what grows at the end is followed, be it words or a picture
  let first = view.firstElementChild
  const changed = () => {
    if (view.firstElementChild !== first) view.scrollTop += view.scrollHeight - height
    first = view.firstElementChild
    space()
    if (taken) toEnd()
    else if (follow && follows) view.scrollTop = anchor === undefined || content() - view.clientHeight > anchor ? view.scrollHeight : anchor
    sync()
  }
  const sized = new ResizeObserver(() => content() !== size && changed())
  const watch = () => items().forEach((m) => sized.observe(m, { box: 'border-box' }))
  const seen = new MutationObserver(() => (watch(), changed()))
  seen.observe(view, { childList: true, subtree: true, characterData: true })
  watch()
  if (!still) latest.style.transition = 'opacity .2s, translate .2s, scale .2s'
  return { $, PAD, pick, words, view, still, items, shown, isUser, turns, sync, space, free, settle, jump, open, stop: () => (seen.disconnect(), sized.disconnect()) }
}
