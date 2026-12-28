// The probe the foundation spec builds: what a `keep` island can do with the block's own nodes, and whether its clean-up runs.
import type { Mount } from '../../src/islands/types.ts'

const mount: Mount = (el) => {
  const seen = ((window as any).__probe ??= { mounts: 0, cleans: 0, keys: 0, kids: [] as string[] })
  seen.mounts++
  const items = [...el.querySelectorAll<HTMLElement>('[id]')].filter((e) => /it\d$/.test(e.id))
  seen.kids = items.map((e) => e.textContent)
  items[1].setAttribute('data-s-mark', 'on')
  const onClick = (e: Event) => {
    if ((e.target as Element).closest('button[id$="open"]')) el.querySelector<HTMLElement>('[popover]')!.showPopover()
  }
  const onKey = () => seen.keys++
  el.addEventListener('click', onClick)
  document.addEventListener('keydown', onKey)
  return () => {
    seen.cleans++
    el.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKey)
  }
}

export default mount
