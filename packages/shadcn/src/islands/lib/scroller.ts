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
  // in a closed tab, dialog or accordion the view has no height and nothing can be measured: its place is kept and nothing is touched until it is back
  let tall = view.clientHeight
  let said = 0 // the transcript's words when last looked at: a reply that went on while hidden is followed
  let at = 0 // where the reader was when it was last measured
  let pending: [string, number] | undefined // asked to open while it had no height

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
    bars.forEach((b, i) => {
      b.dataset.fill ??= b.style.fill
      const lit = i === Math.min(current, bars.length) - 1
      b.style.opacity = lit ? '1' : '.4'
      b.style.fill = lit ? 'currentColor' : b.dataset.fill! // the others are muted, as core painted them
    })
    $('railmenu')?.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-current', String(i === current - 1))
      b.style.fontWeight = i === current - 1 ? '600' : ''
    })
  }
  const sync = () => {
    if (!view.clientHeight) return // a scroll event left from before it was hidden
    at = view.scrollTop
    follow = atEnd()
    height = view.scrollHeight
    size = content()
    said = view.textContent!.length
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
    pending = view.clientHeight ? undefined : [where, peek]
    if (pending) return
    tall = view.clientHeight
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
  // a word too wide for the card wraps, so that the card does not cut it and the lines around it with it: the draft's too
  for (const e of [...view.querySelectorAll<HTMLElement>('p, a'), ...($('draft') ? [$('draft')!] : [])]) e.style.overflowWrap = 'anywhere'
  // shadcn's outline lies over its button's edge, where core's place keeps a gap: the start side's margin, mirrored with the page
  $('railmenu')?.style.setProperty('margin-inline-end', '-28px')
  // and cuts a row inside a word, where core's button breaks between words only
  for (const b of el.querySelectorAll<HTMLElement>('[id$=jumpmenu] button, [id$=railmenu] button')) b.style.wordBreak = 'break-all'
  // text put in above keeps the place (a live source); what grows at the end is followed, be it words or a picture
  let first = view.firstElementChild
  function changed() {
    const back = view.clientHeight !== tall
    tall = view.clientHeight
    if (!tall) return
    if (pending) return open(...pending)
    const above = view.firstElementChild !== first ? view.scrollHeight - height : 0
    first = view.firstElementChild
    // the reader may have gone up with the scroll event still to come: what arrives in between must not take them back
    if (!back && view.scrollTop < at - 1 && !atEnd()) follow = false
    space()
    tall = view.clientHeight // a view that grows with its own padding must not call this again
    if (above) view.scrollTop = (back ? at : view.scrollTop) + above
    if (taken) toEnd()
    // a reader at the anchored turn stays at it when the view is shown again or changes height, though that is no longer the end
    else if (back && anchor !== undefined && Math.abs(at - anchor) < 2 && (view.textContent!.length === said || !follow)) view.scrollTop = anchor
    else if (follow && follows) view.scrollTop = anchor === undefined || content() - view.clientHeight > anchor ? view.scrollHeight : anchor
    else if (back) view.scrollTop = at + above
    sync()
  }
  // the view too: shown, hidden, or the window's height
  const sized = new ResizeObserver(() => (view.clientHeight !== tall || content() !== size) && changed())
  sized.observe(view)
  const watch = () => items().forEach((m) => sized.observe(m, { box: 'border-box' }))
  const seen = new MutationObserver(() => (watch(), changed()))
  seen.observe(view, { childList: true, subtree: true, characterData: true })
  watch()
  if (!still) latest.style.transition = 'opacity .2s, translate .2s, scale .2s'
  return { $, PAD, pick, words, view, still, items, shown, isUser, turns, sync, space, free, settle, jump, open, stop: () => (seen.disconnect(), sized.disconnect()) }
}
