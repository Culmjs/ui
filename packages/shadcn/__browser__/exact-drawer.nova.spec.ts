import { drawerSuite } from './exact-drawer.ts'

// Nova's drawer against packages/base/gate/reference/shadcn-nova/drawer-open.html. Every button is Nova's `border border-transparent bg-clip-padding`, which core draws (`bgClip: 'padding'`): every cell is exact.
drawerSuite('nova')
