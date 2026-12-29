import { sheetSuite } from './exact-sheet.ts'
import { pinByKey, SHEET_PINS } from './exact-sheet-pins.ts'

// New York's sheet against packages/base/gate/reference/shadcn/sheet*.html (new-york-v4 sheet.tsx). Every cell is exact, the buttons and the close X at rest, hover and focus-visible included.
sheetSuite('new-york', {
  gap: pinByKey(SHEET_PINS['new-york']),
})
