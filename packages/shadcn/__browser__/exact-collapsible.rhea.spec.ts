import test from 'node:test'
import { compositionSuite } from './exact-style.ts'

// The rhea collapsible against packages/base/gate/reference/shadcn-rhea/collapsible.html: 1 closed, 2 open (a real click on the trigger, then the 150 ms fade is over before the shot). The trigger is shot alone at rest, hover and focus-visible.
// gap collapsible-open-dark-hover: in dark, hovering the open trigger is `dark:hover:bg-muted/50`, which Tailwind orders after `aria-expanded:bg-muted`; core's `when` layer is written after every state layer, so the kit keeps the solid muted fill (the other five open states and every closed state are exact).
test.todo('gap collapsible-open-dark-hover: the open trigger on hover in dark shows muted at half strength in shadcn, the kit keeps the solid muted fill (a `when` layer wins over `darkHover`)')
compositionSuite('rhea', {
  gap: (label, cell) => (label === 'open the trigger' && cell.state === 'hover' && cell.scheme === 'dark' ? 718 : undefined),
  block: 'shadcn.collapsible',
  page: 'collapsible',
  cells: [
    { name: 'closed', look: 'default', parts: [{ name: 'the trigger', sel: 'button', states: ['rest', 'hover', 'focus-visible'] }] },
    { name: 'open', look: 'default', click: ['main > div > :nth-child(2) button'], parts: [{ name: 'the trigger', sel: 'button', states: ['rest', 'hover', 'focus-visible'] }] },
  ],
})
