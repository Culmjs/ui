import { drawerSuite } from './exact-drawer.ts'

// Rhea's drawer against packages/base/gate/reference/shadcn-rhea/drawer-open.html. Rhea's capsules are `rounded-4xl border border-transparent bg-clip-padding`, which core draws (`bgClip: 'padding'`): every cell is exact.
drawerSuite('rhea')
