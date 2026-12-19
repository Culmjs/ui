import { compositionSuite } from './exact-style.ts'

// The rhea pagination against packages/base/gate/reference/shadcn-rhea/pagination.html: 1 Previous, 1, 2 (active), 3, ellipsis, Next; 2 the numbers 1, 2 (active), 3.
// Previous and Next are two buttons per item here (the word's, from 601 px, and the icon's, on a phone: one is display none), so a part that is focused and shot alone is given a copy of the page with the hidden one removed (visibleOnly, STYLES.md).
const link = (li: number) => `li:nth-child(${li}) > a`
const STATES = ['rest', 'hover', 'focus-visible'] as const
compositionSuite('rhea', {
  block: 'shadcn.pagination',
  page: 'pagination',
  visibleOnly: true,
  cells: [
    {
      name: 'default look',
      look: 'default',
      parts: [
        { name: 'Previous', sel: link(1), states: [...STATES] },
        { name: 'page 1', sel: link(2), states: [...STATES] },
        { name: 'the active page 2', sel: link(3), states: [...STATES] },
        { name: 'Next', sel: link(6), states: [...STATES] },
      ],
    },
    { name: 'numbers look', look: 'numbers', parts: [{ name: 'page 1', sel: link(1), states: [...STATES] }] },
  ],
})
