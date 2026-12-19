import { compositionSuite } from './exact-style.ts'

// The rhea item group against packages/base/gate/reference/shadcn-rhea/item-group.html: 1 three items, 2 the same with a separator between each two, 3 three outline items at size sm (the group's gap is 10 then); 4 three items whose first title is 92 characters (it wraps); 5 three outline items at size xs (gap 8).
compositionSuite('rhea', {
  block: 'shadcn.item-group',
  page: 'item-group',
  cells: [
    { name: 'three items', look: 'default' },
    { name: 'three items with separators', look: 'separated' },
    { name: 'three outline items at size sm', look: 'default', set: [['variant', 'outline'], ['size', 'sm']], alone: true },
    { name: 'a long title', look: 'default', edit: (n) => { n.children!.find((k) => k.id === 'i1')!.children!.find((k) => k.id === 'i1content')!.children!.find((k) => k.id === 'i1title')!.props = { level: 'p', runs: [{ text: 'A very long project update title that goes on and on until it has to wrap onto a second line' }] } }, alone: true },
    { name: 'three outline items at size xs', look: 'default', set: [['variant', 'outline'], ['size', 'xs']], alone: true },
  ],
})
