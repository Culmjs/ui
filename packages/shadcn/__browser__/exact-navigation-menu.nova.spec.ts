import { navigationMenuSuite, navPins } from './exact-navigation-menu.ts'

// Nova's navigation menu against packages/base/gate/reference/shadcn-nova/navigation-menu-open.html and navigation-menu.html.
navigationMenuSuite('nova', navPins({ chevron: 14, open: [24, 22], hover: [4404, 4474] }))
