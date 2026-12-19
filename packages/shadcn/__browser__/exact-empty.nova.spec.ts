import { compositionSuite } from './exact-style.ts'

// The nova empty against packages/base/gate/reference/shadcn-nova/empty.html: 1 the default media with the action, 2 the icon media with the action, 3 the icon media without it.
compositionSuite('nova', {
  block: 'shadcn.empty',
  page: 'empty',
  cells: [
    { name: 'default media with the action', look: 'default' },
    { name: 'icon media with the action', look: 'icon' },
    { name: 'icon media without the action', look: 'icon', set: [['showAction', '']] },
  ],
})
