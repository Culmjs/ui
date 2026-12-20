import { sheetSuite } from './exact-sheet.ts'
import { pinByKey, SHEET_PINS } from './exact-sheet-pins.ts'

// Rhea's sheet against packages/base/gate/reference/shadcn-rhea/sheet*.html (bases/base/ui/sheet.tsx with style-rhea.css). Every cell is exact.
sheetSuite('rhea', {
  gap: pinByKey(SHEET_PINS.rhea),
  keepOutline: true,
  todos: [
    "gap sheet-scroll-snap (rhea sheet): a sheet that scrolls (`overflow: scroll-y`, so one taller than the window can be read) paints its content on whole pixels, where shadcn's panel, which is no scroll container, paints it at its 97.5 px left edge (75% of 390): the text anti-aliases the other way. Nova and Rhea at 390 px only: 16 to 44 px over in the content, header, title, footer, buttons and the X (pinned in `exact-sheet-pins.ts`); New York is exact. Closest form: the scroll stays. Nothing for core to change.","gap dialog-backdrop-blur (rhea sheet): shadcn's overlay is `supports-backdrop-filter:backdrop-blur-sm`; core's `backdropBlur` is written on the node itself, not on `::backdrop`, so the page behind the sheet is not blurred (the backdrop colour, bg-black/30, is asserted by sheet-motion.spec.ts, the blur is not drawn)"],
})
