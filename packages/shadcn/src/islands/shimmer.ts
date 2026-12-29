import type { Mount } from './types.ts'

// shadcn.shimmer: what core's `animate: 'shimmer'` cannot be told, set on each text inside that is shimmering (core's rule is off under reduced motion
// and forced colours, so those are left alone). The colours are css (`light-dark()`, relative colour, the theme's variables), so a change of scheme or
// theme needs nothing here; a browser that does not take a value keeps core's.
const PROPS = ['animation-name', 'animation-duration', 'animation-iteration-count', 'animation-direction', 'background-image', 'background-size', '-webkit-text-fill-color']
const mount: Mount = (el, s) => {
  const { color = '', duration: d = 0, spread: sp = 0, angle: an, once, reverse, wide } = s as { color?: string; duration?: number; spread?: number; angle?: number; once?: boolean; reverse?: boolean; wide?: boolean }
  const abort = new AbortController()
  const texts = () => [...el.querySelectorAll<HTMLElement>('p, span, button, h1, h2, h3, h4')]
  // page JSON reaches this module past the block's settings: hold the numbers to their ranges, and write no free text into a style
  const hold = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
  const duration = d && hold(d, 200, 20000), spread = hold(sp, 0, 400), angle = an === undefined ? an : hold(an, 0, 80)
  const [, name, alpha] = /^(#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z][a-z\d-]*)(?:\/(100|[1-9]?\d))?$/.exec(color) ?? []
  const theme = name && `--s-${['brand', 'ink', 'bg', 'line'].includes(name) ? name : `c-shadcn-${name}`}`
  // a name no theme has is no colour: the default light
  const set = !name ? '' : name[0] === '#' ? name : getComputedStyle(el).getPropertyValue(theme) && `var(${theme},currentColor)`
  const own = set && alpha ? `color-mix(in oklch,${set} ${alpha}%,transparent)` : set
  const band = spread ? `${spread}px` : '3ch + 40px'
  const gradient = (hi: string) => {
    const mid = `color-mix(in oklch,${hi},currentColor)`
    return `linear-gradient(${90 + (angle ?? 20)}deg,currentColor calc(50% - (${band})),${mid} calc(50% - (${band}) / 2),${hi} 50%,${mid} calc(50% + (${band}) / 2),currentColor calc(50% + (${band})))`
  }
  const media = ['(prefers-reduced-motion: reduce)', '(forced-colors: active)', ...(wide ? ['(min-width: 768px)'] : [])].map((q) => matchMedia(q))
  const restart = (t: HTMLElement) => {
    t.style.animationName = 'none'
    void t.offsetWidth
    t.style.animationName = ''
  }
  const apply = () => {
    for (const t of texts()) {
      for (const p of PROPS) t.style.removeProperty(p)
      const css = getComputedStyle(t)
      if (!css.animationName.includes('s-lp-shimmer')) continue
      if (wide && media[2].matches) {
        t.style.animationName = 'none'
        t.style.backgroundImage = 'none'
        t.style.setProperty('-webkit-text-fill-color', 'currentColor')
        continue
      }
      if (duration) t.style.animationDuration = `${duration}ms`
      if ((css.direction === 'rtl') !== !!reverse) t.style.animationDirection = 'reverse'
      if (own || spread || angle !== undefined) {
        t.style.backgroundImage = gradient(own || 'light-dark(oklch(from currentColor l c h / calc(alpha * .2)),oklch(from currentColor max(.8,calc(l + .4)) c h / calc(alpha + .4)))')
        t.style.backgroundSize = `calc(200% + (${band}) * 2) 100%`
      }
      if (once) {
        t.style.animationIterationCount = '1'
        restart(t)
      }
    }
  }
  apply()
  for (const m of media) m.addEventListener('change', apply, { signal: abort.signal })
  el.querySelector('[id$=".replay"]')?.addEventListener('click', () => texts().forEach((t) => t.style.animationIterationCount && restart(t)), { signal: abort.signal })
  return () => abort.abort()
}

export default mount
