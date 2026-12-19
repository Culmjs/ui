import { compositionSuite } from './exact-style.ts'

// The nova collapsible against packages/base/gate/reference/shadcn-nova/collapsible.html: 1 closed, 2 open (a real click on the trigger, then the 150 ms fade is over before the shot). The trigger is shot alone at rest, hover and focus-visible.
compositionSuite('nova', {
  block: 'shadcn.collapsible',
  page: 'collapsible',
  cells: [
    { name: 'closed', look: 'default', parts: [{ name: 'the trigger', sel: 'button', states: ['rest', 'hover', 'focus-visible'] }] },
    { name: 'open', look: 'default', click: ['main > div > :nth-child(2) button'], parts: [{ name: 'the trigger', sel: 'button', states: ['rest', 'hover', 'focus-visible'] }] },
  ],
})
