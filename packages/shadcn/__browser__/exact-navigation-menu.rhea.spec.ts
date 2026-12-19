import { navigationMenuSuite, navPins } from './exact-navigation-menu.ts'

// Rhea's navigation menu against packages/base/gate/reference/shadcn-rhea/navigation-menu-open.html and navigation-menu.html.
navigationMenuSuite('rhea', navPins({ chevron: 14, open: [15, 15], hover: [4234, 4300] }))
