import { PROGRESS_GAP, progressSuite } from './exact-style.ts'

// Rhea's progress against packages/base/gate/reference/shadcn-rhea/progress.html.
progressSuite('rhea', {
  gap: PROGRESS_GAP,
  todos: [
    "gap progress-tabular-nums: Rhea's ProgressValue is `tabular-nums` (font-variant-numeric), and core has no such decl, so the digits of the labelled form's value are spaced as the font's default: 37 px over in light and 38 in dark at 1280, 834 and 390 px; exact with the class switched off on the reference (the tabular-nums-off test)",
    'gap style-font: rhea names Inter, and the gate draws both pages in the system stack, so the text widths are not the live site\'s',
  ],
})
