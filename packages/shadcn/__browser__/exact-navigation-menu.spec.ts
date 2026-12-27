import { navigationMenuSuite, navPins } from './exact-navigation-menu.ts'

// New York's navigation menu against packages/base/gate/reference/shadcn/navigation-menu-open.html and navigation-menu.html.
navigationMenuSuite('new-york', navPins({ chevron: 14, hoverOpen: 185, open: [14, 14], first: [2657, 2656] }))
