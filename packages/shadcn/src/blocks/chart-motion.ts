import type { Motion, Step } from '@culmjs/core'

// The charts' motion: recharts animates on load with CSS `ease` (cubic-bezier(.25, .1, .25, 1)), 1.5 s for an area, a line, a pie, a radar and a radial bar, 0.4 s for a bar (read live). Core has `linear`, `ease-out` and `expo-out` only, but one motion may have up to 16 steps and linear and ease-out steps in a row are plain CSS (tier 1, no script): the curve is followed by a few steps, each linear or ease-out, with the knots and the kinds found by search (the largest error of each plan below is asserted by __tests__/chart-motion.spec.ts). Every step is a keyframes rule and an entry of the animation list, about 150 B of css: the page ceiling is 16,000 B, so a chart takes the cheapest plan that is close enough (`PLAN3` 2.0% of the travel, `PLAN4` 1.5%; core's `ease-out` alone is up to 9.8% off).
type Frame = Step['from']
type Plan = { knots: number[]; kinds: ('linear' | 'ease-out')[] }
/** Two steps, 6.1% off `ease` at the worst (3 steps: 2.0%): a step is about 0.2 KB of css, so the charts that move many things at once (rings, radars, bars) use it. */
export const PLAN2: Plan = { knots: [0, 0.535, 1], kinds: ['linear', 'ease-out'] }
export const PLAN3: Plan = { knots: [0, 0.108, 0.852, 1], kinds: ['linear', 'ease-out', 'linear'] }
export const PLAN4: Plan = { knots: [0, 0.093, 0.368, 0.873, 1], kinds: ['linear', 'linear', 'ease-out', 'linear'] }

const bez = (x1: number, y1: number, x2: number, y2: number) => (t: number): number => {
  let lo = 0
  let hi = 1
  let u = t
  for (let i = 0; i < 50; i++) {
    const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3
    if (x < t) lo = u
    else hi = u
    u = (lo + hi) / 2
  }
  return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3
}
/** CSS `ease`, the curve recharts plays. */
export const ease = bez(0.25, 0.1, 0.25, 1)
/** Core's `ease-out` (cubic-bezier(.333, .667, .667, 1)). */
export const easeOut = bez(1 / 3, 2 / 3, 2 / 3, 1)
/** The time (0 to 1) at which the curve has reached progress `p`. */
export const easeInv = (p: number): number => {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2
    if (ease(m) < p) lo = m
    else hi = m
  }
  return (lo + hi) / 2
}
/** What a plan reaches at time `t` (0 to 1): the curve it stands for. */
export function planAt(plan: Plan, t: number): number {
  let i = 1
  while (i < plan.knots.length - 1 && plan.knots[i] < t) i++
  const [a, b] = [plan.knots[i - 1], plan.knots[i]]
  const local = (t - a) / (b - a)
  return ease(a) + (ease(b) - ease(a)) * (plan.kinds[i - 1] === 'ease-out' ? easeOut(local) : local)
}

/** Frame values to 2 decimals (3 for a scale): every digit is css bytes in a keyframe. */
const rounded = (f: Frame): Frame => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(k === 'scale' || k === 'scaleX' || k === 'opacity' ? 3 : 2) : v])) as Frame

/** The steps of `plan` that take `frame(0)` to `frame(1)` over `ms` (whole milliseconds, summing to `ms`). `frame(p)` is the frame at progress p of the curve. `at`: times (0 to 1) where `frame` bends too (a wedge that stops at half a turn): the step that holds one is cut there, the cut pieces linear. */
export function easeSteps(frame: (p: number) => Frame, ms: number, o: { plan?: Plan; at?: number[] } = {}): Step[] {
  const plan = o.plan ?? PLAN3
  const cuts = (o.at ?? []).map((t) => +t.toFixed(5)).filter((t) => t > 0.001 && t < 0.999)
  const segs: { a: number; b: number; kind: 'linear' | 'ease-out' }[] = []
  plan.kinds.forEach((kind, i) => {
    const [a, b] = [plan.knots[i], plan.knots[i + 1]]
    const inside = cuts.filter((t) => t > a + 0.001 && t < b - 0.001).sort((x, y) => x - y)
    if (!inside.length) return void segs.push({ a, b, kind })
    const pts = [a, ...inside, b]
    // a cut inside a piece: the piece is replaced by short linear ones (a slice of an ease-out cannot be played as one: its own curve starts at full speed)
    // the frame holds still until the first cut: that part is one piece; after it the piece is replaced by short linear ones
    pts.slice(1).forEach((t, k) => {
      const [x, n] = [pts[k], k === 0 && inside.length ? 1 : Math.max(1, Math.ceil((t - pts[k]) / 0.25))]
      for (let j = 0; j < n; j++) segs.push({ a: x + ((t - x) * j) / n, b: x + ((t - x) * (j + 1)) / n, kind: 'linear' })
    })
  })
  let spent = 0
  const all = segs.map((g, i): Step => {
    const end = i === segs.length - 1 ? ms : Math.max(spent + 1, Math.round(ms * g.b))
    const step: Step = { target: 'self', from: rounded(frame(ease(g.a))), to: rounded(frame(ease(g.b))), durationMs: end - spent, ease: g.kind }
    spent = end
    return step
  })
  // a step that holds (from = to) is a keyframe and a clause of css for nothing: the step after it waits instead (`delayMs`), the ones at the end are dropped
  const kept: Step[] = []
  let wait = 0
  for (const st of all) {
    if (JSON.stringify(st.from) === JSON.stringify(st.to)) { wait += st.durationMs; continue }
    kept.push(wait ? { ...st, delayMs: wait } : st)
    wait = 0
  }
  return kept.length ? kept : all.slice(0, 1)
}
export const play = (steps: Step[]): Motion => ({ trigger: 'load', steps })
