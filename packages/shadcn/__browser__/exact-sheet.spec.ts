import { sheetSuite } from './exact-sheet.ts'
import { pinByKey, SHEET_PINS } from './exact-sheet-pins.ts'

// New York's sheet against packages/base/gate/reference/shadcn/sheet*.html (new-york-v4 sheet.tsx). Every cell is exact, the buttons and the close X at rest, hover and focus-visible included, with the browser's own focus outline removed on both pages (the existing gap outline-none: shadcn's buttons and the close X are `outline-none` / `focus:outline-hidden`, the focus layer writes no outline decl (the decl exists: gap outline-none, corrected)).
sheetSuite('new-york', {
  gap: pinByKey(SHEET_PINS['new-york']),
  todos: [
    "gap outline-none (new-york sheet): the footer's two buttons, the close X and the trigger draw the browser's own focus outline over the ring (the `outline: 'none'` decl exists in a focus layer, Nova's and Rhea's buttons write it, but New York's button and X do not yet: writing it changes every block with a button); every focus-visible cell above is measured with it removed on both pages, as the dialog's are",
    'gap tap-floor (new-york sheet): the close X is a 16 px square button (`size-4` over no padding), under the 24 px floor of a tap-target allow; check does not read it while the sheet is closed',
  ],
})
