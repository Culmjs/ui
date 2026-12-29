import type { Mount } from './types.ts'

// shadcn.scroll-fade: the island beside a box that scrolls. It does what shadcn's css does: two custom properties that the box's own scroll timeline
// grows from 0 to the depth over the first 96 px and takes back over the last 96 px, in a mask. No scroll listener: a box that cannot scroll has an
// inactive timeline and no fade, also after its content or size changes. Without ScrollTimeline both ends fade, as shadcn's own fallback does.
// It draws the focus ring on the frame too, for the box reached by keyboard only (a mask cuts the box's own).
const mount: Mount = (el, s) => {
  const frame = el.parentElement!
  const view = [...frame.children].find((k): k is HTMLElement => k !== el && /auto|scroll/.test(getComputedStyle(k).overflow))
  if (!view) return
  // the wheel passes on to the page, as on shadcn's; core keeps a scroll box to itself
  view.style.overscrollBehavior = 'auto'
  // one focus ring, on the frame
  view.style.outline = 'none'
  const abort = new AbortController()
  const on = (type: string, fn: () => void) => view.addEventListener(type, fn, { signal: abort.signal })
  on('focus', () => {
    if (!view.matches(':focus-visible')) return
    frame.style.boxShadow = '0 0 0 2px var(--s-c-shadcn-ring,currentColor)'
    // forced colours drop the shadow: a transparent outline is painted there, and only there
    frame.style.outline = '2px solid transparent'
  })
  on('blur', () => (frame.style.boxShadow = frame.style.outline = ''))
  // the rtl look is drawn mirrored (core's flip), which would turn the wheel and the arrows round too: the same picture by `dir` instead
  if (s.flip) {
    const left = view.scrollLeft
    for (const n of [frame, ...frame.querySelectorAll<HTMLElement>(':scope > *, :scope > * > *, :scope > * > * > *')]) n.style.transform = 'none'
    if (getComputedStyle(view).direction !== 'rtl') view.dir = 'rtl'
    view.scrollLeft = -Math.abs(left)
  }
  // in a row, a block that fills its width squeezes its neighbours: none goes under its content's width, as shadcn's `shrink-0` buttons
  if (s.x) {
    const kids = [...(view.firstElementChild?.children ?? [])] as HTMLElement[], was = kids.map((k) => k.offsetWidth)
    for (const k of kids) if (getComputedStyle(k).minWidth === '0px') k.style.minWidth = 'fit-content'
    // one with no width of its own (a progress, a separator, a code block) then takes all the squeeze: it gets the box's width and keeps it
    kids.forEach((k, i) => k.offsetWidth < 48 && k.offsetWidth < was[i]! && (k.style.flex = `0 0 ${view.clientWidth - 12}px`))
  }
  const anims: Animation[] = []
  if (s.edges !== 'keep') {
    const x = !!s.x
    const len = s.size === '4' ? '16px' : s.size === '24' ? '96px' : 'min(12%,40px)'
    const start = s.edges !== 'end', end = s.edges !== 'start'
    const way = !x ? 'bottom' : getComputedStyle(view).direction === 'rtl' ? 'left' : 'right'
    view.style.animation = 'none'
    view.style.maskImage = s.size === 'none' ? 'none' : `linear-gradient(to ${way},${start ? '#0000,#000 var(--cfa)' : '#000'},${end ? '#000 calc(100% - var(--cfb)),#0000' : '#000'})`
    for (const name of ['--cfa', '--cfb'])
      try {
        CSS.registerProperty({ name, syntax: '<length-percentage>', inherits: false, initialValue: '0px' })
      } catch {
        // already there (another scroller), or no registered properties: then the static fade below still shows
      }
    const Timeline = (window as { ScrollTimeline?: new (o: object) => AnimationTimeline }).ScrollTimeline
    const run = (name: string, from: string, to: string, range: object) =>
      anims.push(view.animate([{ [name]: from }, { [name]: to }], { timeline: new Timeline!({ source: view, axis: x ? 'inline' : 'block' }), easing: 'ease-in-out', fill: 'both', ...range }))
    if (Timeline) {
      if (start) run('--cfa', '0px', len, { rangeStart: '0px', rangeEnd: '96px' })
      if (end) run('--cfb', len, '0px', { rangeStart: 'calc(100% - 96px)', rangeEnd: '100%' })
      // Firefox can paint before a new timeline's first sample: the rest picture's far fade until then (the animation wins over it)
      if (end && (x ? view.scrollWidth > view.clientWidth : view.scrollHeight > view.clientHeight)) {
        view.style.setProperty('--cfb', len)
        requestAnimationFrame(() => requestAnimationFrame(() => view.style.removeProperty('--cfb')))
      }
    } else for (const name of ['--cfa', '--cfb']) view.style.setProperty(name, len)
  }
  return () => {
    abort.abort()
    for (const a of anims) a.cancel()
  }
}

export default mount
