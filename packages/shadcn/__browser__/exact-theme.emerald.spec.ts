import { themeSuite } from './exact-theme.ts'

// shadcn's emerald colour theme (themes.ts: primary, primary-foreground, secondary and secondary-foreground over neutral; its chart and sidebar variables are a gap, see themes.spec.ts) against its reference page (packages/base/gate/reference/shadcn-themes/emerald.theme.css under cells.html). No cell is pinned: every cell is inside the gate.
themeSuite('emerald')
