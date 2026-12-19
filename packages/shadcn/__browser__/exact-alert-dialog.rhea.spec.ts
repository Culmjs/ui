import { alertDialogSuite } from './exact-style.ts'

// Rhea's alert dialog against packages/base/gate/reference/shadcn-rhea/alert-dialog*.html (bases/base/ui/alert-dialog.tsx with style-rhea.css). The buttons, the trigger and the close X are exact apart from what is named here. The cells over the limit are PINNED: the pixels over measured when the gap was recorded (CULM_PINS=1 prints them; a cell above `pin + 10` fails). What is in them:
//   nothing: every cell is exact
const PINS: Record<string, number> = {}

alertDialogSuite('rhea', {
  width: 448, backdrop: 'rgba(0, 0, 0, 0.3)',
  gap: (name, c) => PINS[`${name}|${c.width}|${c.scheme}|${c.state}`],
  todos: [
    'gap alert-dialog-backdrop-blur (rhea): shadcn\'s overlay is `supports-backdrop-filter:backdrop-blur-sm`; core\'s `backdropBlur` is written on the node itself, not on `::backdrop`, so the page behind the modal is not blurred (the backdrop colour is asserted, the blur is not drawn)',
    'gap dialog-ease-curve (rhea alert-dialog): shadcn\'s tw-animate fade and zoom ease (`ease`) against core\'s `out` curve at 100 ms; the duration, the part-way values and the curve core draws are asserted in style-opening.spec.ts',
  ],
})
