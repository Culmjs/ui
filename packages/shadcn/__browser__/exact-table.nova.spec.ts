import { tableSuite } from './exact-style.ts'

// Nova's table against packages/base/gate/reference/shadcn-nova/table.html: the same numbers as New York's (styles/table.ts). Every cell is exact: nothing is pinned.
tableSuite('nova', {
  todos: [
    "gap table-row-expanded: every TableRow carries `has-aria-expanded:bg-muted/50` (a row that holds an open trigger takes the hover fill, as in the table-actions example); core has no state that reads a descendant's aria-expanded, so a row never takes it. No cell of this page has a trigger in a row, so no pixel shows it; the same in New York (exact-table.spec.ts)",
    "gap style-font: nova names Geist, and the gate draws both pages in the system stack, so the text widths are not the live site's",
  ],
})
