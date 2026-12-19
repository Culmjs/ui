import { menubarFocusPins, menubarSuite } from './exact-menubar.ts'

// Nova's menubar against packages/base/gate/reference/shadcn-nova/menubar-open.html and menubar.html (Base UI's files; the CLI's default menu is opaque and animated).
menubarSuite('nova', menubarFocusPins({ file: 304, edit: 316 }))
