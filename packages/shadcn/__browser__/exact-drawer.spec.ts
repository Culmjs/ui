import { drawerSuite } from './exact-drawer.ts'

// New York's drawer against packages/base/gate/reference/shadcn/drawer-open.html. Every cell is exact but the keyboard-focus ones of the buttons: shadcn's New York button is `outline-none` and the kit's keeps core's outline, the existing gap `outline-none` of the button (exact-button.spec.ts), pinned at the counts measured here.
const FOCUS: Record<string, number> = { decrease: 357, increase: 359, submit: 1638, cancel: 1638, trigger: 712 }
drawerSuite('new-york', {
  gap: (part, cell) => (cell.state === 'focus-visible' ? FOCUS[part] : undefined),
  todos: ['gap outline-none: New York\'s buttons (the stepper\'s two, Submit, Cancel and the trigger) are `outline-none` in shadcn and show core\'s outline at keyboard focus in the kit; the focus-visible cells are pinned, rest is exact (the same gap as the button)'],
})
