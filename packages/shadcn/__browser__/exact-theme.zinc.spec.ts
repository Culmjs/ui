import { themeSuite } from './exact-theme.ts'

// shadcn's zinc base colour (base-colors.ts, its own variables) against its reference page (packages/base/gate/reference/shadcn-themes/zinc.theme.css under cells.html). No cell is pinned: every cell is inside the gate.
themeSuite('zinc')
