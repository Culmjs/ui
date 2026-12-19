import { alertDialogSuite } from './exact-style.ts'

// Rhea's alert dialog against packages/base/gate/reference/shadcn-rhea/alert-dialog*.html (bases/base/ui/alert-dialog.tsx with style-rhea.css). Every button, the trigger and the close X are exact (g1's bgClip). The cells over the limit are PINNED: the pixels over measured when the gap was recorded (CULM_PINS=1 prints them; a cell above `pin + 10` fails). What is in them:
//   nothing: every cell is exact
const PINS: Record<string, number> = {}

alertDialogSuite('rhea', {
  width: 448, backdrop: 'rgba(0, 0, 0, 0.3)',
  gap: (name, c) => PINS[`${name}|${c.width}|${c.scheme}|${c.state}`],
  todos: [
    'gap backdrop-blur (rhea alert-dialog): shadcn\'s overlay is `supports-backdrop-filter:backdrop-blur-sm` and core has no ::backdrop blur; the backdrop colour is asserted, the blur is not drawn',
    'gap ease-curve (rhea alert-dialog): shadcn\'s tw-animate fade and zoom ease against core\'s `out` curve at 100 ms; the duration and the part-way values are asserted in style-opening.spec.ts',
  ],
})
