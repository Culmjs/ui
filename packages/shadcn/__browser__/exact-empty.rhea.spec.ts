import { compositionSuite } from './exact-style.ts'

// The rhea empty against packages/base/gate/reference/shadcn-rhea/empty.html: 1 the default media with the action, 2 the icon media with the action, 3 the icon media without it.
compositionSuite('rhea', {
  block: 'shadcn.empty',
  page: 'empty',
  cells: [
    { name: 'default media with the action', look: 'default' },
    { name: 'icon media with the action', look: 'icon' },
    { name: 'icon media without the action', look: 'icon', set: [['showAction', '']], alone: true },
  ],
})
