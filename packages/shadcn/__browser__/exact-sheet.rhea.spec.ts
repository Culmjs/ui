import { sheetSuite } from './exact-sheet.ts'

// Rhea's sheet against packages/base/gate/reference/shadcn-rhea/sheet*.html (bases/base/ui/sheet.tsx with style-rhea.css). Every cell is exact.
sheetSuite('rhea', {
  keepOutline: true,
  todos: ["gap dialog-backdrop-blur (rhea sheet): shadcn's overlay is `supports-backdrop-filter:backdrop-blur-sm`; core's `backdropBlur` is written on the node itself, not on `::backdrop`, so the page behind the sheet is not blurred (the backdrop colour, bg-black/30, is asserted by sheet-motion.spec.ts, the blur is not drawn)"],
})
