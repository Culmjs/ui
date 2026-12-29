// The active option of a list whose focus stays in an input (`aria-activedescendant`). It knows nothing of filtering: it moves over the items
// that are drawn and not off. The look is the block's own state `mark`, set on the item alone (core writes its `when` layer for it).

export const off = (item: HTMLElement) => item.hasAttribute('data-off') || item.matches(':disabled')

/** It sets the mark and `aria-activedescendant` only: what `selected` means is the block's (`moved`). */
export function activeList(owner: HTMLElement, items: () => HTMLElement[], mark: string, moved?: (to?: HTMLElement, from?: HTMLElement) => void) {
  let current: HTMLElement | undefined
  const reachable = () => items().filter((i) => !off(i) && i.style.display !== 'none')
  const set = (item: HTMLElement | undefined, scroll = false) => {
    if (current !== item) {
      // 'no', not removed: a row that the tree draws as active (Command's first) has a look for it
      current?.setAttribute(mark, 'no')
      current?.style.removeProperty('outline')
      moved?.(item, current)
      current = item
      item?.setAttribute(mark, 'on')
      // unseen on the accent fill, and what forced colours draw in its place
      if (item) item.style.outline = '1px solid transparent'
    }
    if (item) owner.setAttribute('aria-activedescendant', item.id)
    else owner.removeAttribute('aria-activedescendant')
    if (scroll) item?.scrollIntoView({ block: 'nearest' })
  }
  return {
    set,
    get: () => current,
    first: () => set(reachable()[0]),
    /** ArrowUp, ArrowDown, Home, End (and Ctrl+P, Ctrl+N, as cmdk's): true when the key was one of them. It stops at the ends, as cmdk does. */
    key(e: KeyboardEvent): boolean {
      const step = e.ctrlKey && e.key === 'n' ? 'ArrowDown' : e.ctrlKey && e.key === 'p' ? 'ArrowUp' : e.key
      const all = reachable()
      const at = all.indexOf(current!)
      const to =
        step === 'Home' || (step === 'ArrowUp' && e.metaKey) ? 0
        : step === 'End' || (step === 'ArrowDown' && e.metaKey) ? all.length - 1
        : step === 'ArrowDown' ? Math.min(at + 1, all.length - 1)
        : step === 'ArrowUp' ? Math.max(at - 1, 0)
        : undefined
      if (to === undefined) return false
      e.preventDefault()
      set(all[to], true)
      return true
    },
  }
}
