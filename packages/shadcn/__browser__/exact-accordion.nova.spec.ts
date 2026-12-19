import { accordionSuite, pinsOf } from './exact-style.ts'

// Nova's accordion against packages/base/gate/reference/shadcn-nova/accordion.html. Pins: the pixels over measured when the gap was recorded (STYLES.md). The reference's open-panel animation is switched off (the theme defines the keyframes, the static page would play them at load).
accordionSuite('nova', {
  gap: pinsOf({
  'three closed items': { rest: { light: 132, dark: 132 } },
  'single mode: the second item open': { rest: { light: 132, dark: 132 } },
  'multiple mode: the first and third open': { rest: { light: 132, dark: 132 } },
  'closed item (all three closed)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 2616, dark: 2614 } },
  'open item (single mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 2616, dark: 2614 } },
  'closed item beside the open one (single mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 2616, dark: 2614 } },
  'open first item (multiple mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 2616, dark: 2614 } },
  'closed middle item (multiple mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 2616, dark: 2614 } },
  'open last item, no border (multiple mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 2616, dark: 2614 } },

  }),
  todos: [
    "gap accordion-chevron-align: nova's trigger is `items-start` with no `translate-y-0.5` on the chevron (New York's has it), so the chevron sits at the top of the first line, 2 px higher than core's centred summary icon, which has no alignment or offset option: 44 px over per chevron in every cell (also: a question of two or more lines is not measured here, as in New York)",
    "gap accordion-trigger-border: nova's trigger has `border border-transparent` and `focus-visible:border-ring`, a 1 px ring-coloured border inside the 3 px ring; a summary has no border decl and a shadow layer has no inset, so focus draws the 3 px ring only and the 1 px band is missing (2.6k px over in each focus cell)",
    "gap accordion-trigger-gap: New York's trigger is `gap-4` (16 px) and nova's has no gap class (0 px between the words and the chevron); core's summary is `gap: .5em` (7 px at 14 px, no setting). Invisible here because the questions are one line long: a long question's lines break at other words",
    "gap accordion-trigger-motion: shadcn's trigger is transition-all 150 ms (cubic-bezier(0.4,0,0.2,1)); a summary takes no transition of its own, so the trigger's ring and underline appear at once while the item's slide and the chevron's turn (200 ms) are core's",
  ],
})
