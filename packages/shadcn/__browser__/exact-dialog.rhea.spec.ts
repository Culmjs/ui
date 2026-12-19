import { dialogSuite } from './exact-style.ts'

// Rhea's dialog against packages/base/gate/reference/shadcn-rhea/dialog*.html (bases/base/ui/dialog.tsx with style-rhea.css). The buttons, the trigger and the close X are exact apart from what is named here. The cells over the limit are PINNED: the pixels over measured when the gap was recorded (CULM_PINS=1 prints them; a cell above `pin + 10` fails). What is in them:
//   body *: the demo's body of fields (the input's own gaps: field-font-floor, placeholder-colour), not the dialog
const PINS: Record<string, number> = {
  'body body|1280|dark|rest': 1263,
  'body body|1280|light|rest': 1226,
  'body body|390|dark|rest': 993,
  'body body|390|light|rest': 954,
  'body body|834|dark|rest': 1263,
  'body body|834|light|rest': 1226,
  'body content|1280|dark|rest': 4688,
  'body content|1280|light|rest': 4296,
  'body content|390|dark|rest': 5387,
  'body content|390|light|rest': 5085,
  'body content|834|dark|rest': 4688,
  'body content|834|light|rest': 4296,
  'body header|1280|dark|rest': 96,
  'body header|1280|light|rest': 79,
  'body header|390|dark|rest': 96,
  'body header|390|light|rest': 79,
  'body header|834|dark|rest': 96,
  'body header|834|light|rest': 79,
  'body name|1280|dark|rest': 425,
  'body name|1280|light|rest': 402,
  'body name|390|dark|rest': 335,
  'body name|390|light|rest': 312,
  'body name|834|dark|rest': 425,
  'body name|834|light|rest': 402,
  'body username|1280|dark|rest': 838,
  'body username|1280|light|rest': 824,
  'body username|390|dark|rest': 658,
  'body username|390|light|rest': 642,
  'body username|834|dark|rest': 838,
  'body username|834|light|rest': 824,
}

dialogSuite('rhea', {
  width: 448, backdrop: 'rgba(0, 0, 0, 0.3)',
  gap: (name, c) => PINS[`${name}|${c.width}|${c.scheme}|${c.state}`],
  todos: [
    'gap field-font-floor (rhea dialog): the demo body\'s input is a core field at its 16 px floor against shadcn\'s md:text-sm; the body cells are pinned in PINS',
    'gap dialog-backdrop-blur (rhea): shadcn\'s overlay is `supports-backdrop-filter:backdrop-blur-sm`; core\'s `backdropBlur` is written on the node itself, not on `::backdrop`, so the page behind the modal is not blurred (the backdrop colour is asserted, the blur is not drawn)',
    'gap dialog-ease-curve (rhea dialog): shadcn\'s tw-animate fade and zoom ease (`ease`) against core\'s `out` curve at 100 ms; the duration, the part-way values and the curve core draws are asserted in style-opening.spec.ts',
  ],
})
