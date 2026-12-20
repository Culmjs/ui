import { sheetSuite } from './exact-sheet.ts'
import { maxOf, pinByKey, SHEET_PINS } from './exact-sheet-pins.ts'

// Nova's sheet against packages/base/gate/reference/shadcn-nova/sheet*.html (bases/base/ui/sheet.tsx with style-nova.css). Every cell is exact but two, which are PINNED (the pixels over measured when the gap was recorded, CULM_PINS=1 prints them; a cell above `pin + 10` fails):
//   sheet-footer-corner (top and bottom sides, the content and the footer, at 390 px): 14 pixels in light and 21 in dark, all of them anti-aliased pixels of the right-hand corners of the footer's two buttons (x 364 to 369 of a button that ends at 374; the left-hand corners and every pixel of the buttons' fill are equal). The two pages hold the same boxes (to 0.001 px) and the same computed styles on the button. The cell is exact from 600 px up, and exact on the right side at every width; it is not the transform (`dialog[open]{transform:none}` leaves 14 and 21), the shadow, the background clip, the transition, the clip or the opacity of the dialog (each removed in turn, same counts), and not a layer on the reference (`will-change`, `translateZ(0)`, `contain: paint` on shadcn's content leave 14 and 21). The cause is NOT isolated: say so, it is a 21 pixel difference in two corners, far under any other pin
const PINS: Record<string, number> = {
  'top content|390|light|rest': 14,
  'top content|390|dark|rest': 21,
  'top footer|390|light|rest': 14,
  'top footer|390|dark|rest': 21,
  'bottom content|390|light|rest': 14,
  'bottom content|390|dark|rest': 21,
  'bottom footer|390|light|rest': 14,
  'bottom footer|390|dark|rest': 21,
}
sheetSuite('nova', {
  keepOutline: true,
  gap: pinByKey(maxOf(SHEET_PINS.nova, PINS)),
  todos: [
    "gap sheet-scroll-snap (nova sheet): a sheet that scrolls (`overflow: scroll-y`, so one taller than the window can be read) paints its content on whole pixels, where shadcn's panel, which is no scroll container, paints it at its 97.5 px left edge (75% of 390): the text anti-aliases the other way. Nova and Rhea at 390 px only: 16 to 44 px over in the content, header, title, footer, buttons and the X (pinned in `exact-sheet-pins.ts`); New York is exact. Closest form: the scroll stays. Nothing for core to change.",
    'gap dialog-backdrop-blur (nova sheet): shadcn\'s overlay is `supports-backdrop-filter:backdrop-blur-xs`; core\'s `backdropBlur` is written on the node itself, not on `::backdrop`, so the page behind the sheet is not blurred (the backdrop colour, bg-black/10, is asserted by sheet-motion.spec.ts, the blur is not drawn)',
    'gap sheet-footer-corner (nova): the right-hand corners of the footer\'s buttons of a top or bottom sheet at 390 px (14 pixels in light, 21 in dark; exact from 600 px up and on the left and right sides); pinned in PINS, the cause is not isolated (see the comment above)',
  ],
})
