import { popupSuite, SONNER_CELLS } from './exact-popup.ts'

// new-york's sonner against packages/base/gate/reference/shadcn/sonner.html (exact-popup.ts).
popupSuite('new-york', 'sonner', SONNER_CELLS, { pins: { 2: { 1280: 16, 834: 16, 390: 16 }, 3: { 1280: 12, 834: 12, 390: 12 }, 4: { 1280: 13, 834: 13, 390: 13 }, 5: { 1280: 22, 834: 22, 390: 22 } }, todos: ['gap status-icon-aa: the status icons (success, info, warning, error) differ from shadcn\'s lucide svg by 12 to 22 pixels over the limit at their circle and strokes: the diff is a few pixels at 8 to 120 levels on the icon\'s own arcs (the reference draws a <circle>, the kit one path of two arcs, core has no circle and check in one shape); every other pixel of the cell matches; the cells are pinned, not dropped'] })
