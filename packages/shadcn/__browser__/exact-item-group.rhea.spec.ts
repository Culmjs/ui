import { compositionSuite } from './exact-style.ts'

// The rhea item group against packages/base/gate/reference/shadcn-rhea/item-group.html: 1 three items, 2 the same with a separator between each two, 3 three outline items at size sm (the group's gap is 10 then).
compositionSuite('rhea', {
  block: 'shadcn.item-group',
  page: 'item-group',
  cells: [
    { name: 'three items', look: 'default' },
    { name: 'three items with separators', look: 'separated' },
    { name: 'three outline items at size sm', look: 'default', set: [['variant', 'outline'], ['size', 'sm']], alone: true },
  ],
})
