/** Run in a page: wait until what moves has arrived (a scheme switch, a panel, a sheet, a toast), so that no colour or place is read part-way (a fixed wait did, under load). Frames run, then every animation that ends is finished, until a round finds none: finishing a parent's colour can start a child's transition. */
export const SETTLE = `(async () => {
  const frame = () => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no frame in 10 s')), 10000); requestAnimationFrame(() => { clearTimeout(t); ok() }) })
  for (let round = 0; round < 20; round++) {
    await frame()
    await frame()
    const running = document.getAnimations().filter((a) => a.playState !== 'finished' && a.effect.getComputedTiming().endTime !== Infinity)
    if (!running.length) return true
    for (const a of running) a.finish()
  }
  throw new Error('the page still animates after 20 rounds')
})()`