import { dialogSuite } from './exact-style.ts'

// Rhea's dialog against packages/base/gate/reference/shadcn-rhea/dialog*.html (bases/base/ui/dialog.tsx with style-rhea.css). The buttons, the trigger and the close X are exact apart from what is named here. The cells over the limit are PINNED: the pixels over measured when the gap was recorded (CULM_PINS=1 prints them; a cell above `pin + 10` fails). What is in them:
//   body *: the demo's body of fields (the demo's values at the label's weight and line: gap field-control-weight), not the dialog
const PINS: Record<string, number> = {
  'body body|1280|dark|rest': 2387,
  'body body|1280|light|rest': 2388,
  'body body|390|dark|rest': 2353,
  'body body|390|light|rest': 2368,
  'body body|834|dark|rest': 2387,
  'body body|834|light|rest': 2388,
  'body content|1280|dark|rest': 5812,
  'body content|1280|light|rest': 5458,
  'body content|390|dark|rest': 6747,
  'body content|390|light|rest': 6499,
  'body content|834|dark|rest': 5812,
  'body content|834|light|rest': 5458,
  'body header|1280|dark|rest': 96,
  'body header|1280|light|rest': 79,
  'body header|390|dark|rest': 96,
  'body header|390|light|rest': 79,
  'body header|834|dark|rest': 96,
  'body header|834|light|rest': 79,
  'body name|1280|dark|rest': 1076,
  'body name|1280|light|rest': 1071,
  'body name|390|dark|rest': 1001,
  'body name|390|light|rest': 1014,
  'body name|834|dark|rest': 1076,
  'body name|834|light|rest': 1071,
  'body username|1280|dark|rest': 1311,
  'body username|1280|light|rest': 1317,
  'body username|390|dark|rest': 1352,
  'body username|390|light|rest': 1354,
  'body username|834|dark|rest': 1311,
  'body username|834|light|rest': 1317,
}

dialogSuite('rhea', {
  width: 448, backdrop: 'rgba(0, 0, 0, 0.3)',
  gap: (name, c) => PINS[`${name}|${c.width}|${c.scheme}|${c.state}`],
  todos: [
    'gap field-control-weight (rhea dialog): the demo body\'s fields hold "Pedro Duarte" and "@peduarte" at the label\'s weight 500 and line (19.25 / 22 px) where shadcn\'s are 400 and 20 / 24 (core\'s field has one type for its label and its control); the body cells are pinned in PINS',
    'gap dialog-backdrop-blur (rhea): shadcn\'s overlay is `supports-backdrop-filter:backdrop-blur-sm`; core\'s `backdropBlur` is written on the node itself, not on `::backdrop`, so the page behind the modal is not blurred (the backdrop colour is asserted, the blur is not drawn)',
    'gap dialog-ease-curve (rhea dialog): shadcn\'s tw-animate fade and zoom ease (`ease`) against core\'s `out` curve at 100 ms; the duration, the part-way values and the curve core draws are asserted in style-opening.spec.ts',
  ],
})
