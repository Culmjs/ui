import { accordionSuite, pinsOf } from './exact-style.ts'

// Rhea's accordion against packages/base/gate/reference/shadcn-rhea/accordion.html. Pins: the pixels over measured when the gap was recorded (STYLES.md). The reference's open-panel animation is switched off (the theme defines the keyframes, the static page would play them at load).
accordionSuite('rhea', {
  gap: pinsOf({
  'three closed items': { rest: { light: 132, dark: 137 } },
  'single mode: the second item open': { rest: { light: 132, dark: 134 } },
  'multiple mode: the first and third open': { rest: { light: 132, dark: 132 } },
  'closed item (all three closed)': { rest: { light: 44, dark: 48 }, hover: { light: 44, dark: 48 }, 'focus-visible': { light: 44, dark: 48 } },
  'open item (single mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 44, dark: 44 } },
  'closed item beside the open one (single mode)': { rest: { light: 44, dark: 46 }, hover: { light: 44, dark: 46 }, 'focus-visible': { light: 44, dark: 46 } },
  'open first item (multiple mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 45 }, 'focus-visible': { light: 44, dark: 44 } },
  'closed middle item (multiple mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 44, dark: 44 } },
  'open last item, no border (multiple mode)': { rest: { light: 44, dark: 44 }, hover: { light: 44, dark: 44 }, 'focus-visible': { light: 44, dark: 44 } },
  }),
  todos: [
    "gap accordion-chevron-align: rhea's trigger is `items-start` with no `translate-y-0.5` on the chevron (New York's has it), so the chevron sits at the top of the first line, 2 px higher than core's centred summary icon, which has no alignment or offset option: 44 px over per chevron in every cell (also: a question of two or more lines is not measured here, as in New York)",
    "gap accordion-trigger-gap: New York's trigger is `gap-4` (16 px) and rhea's is `gap-6` (24 px between the words and the chevron); core's summary is `gap: .5em` (7 px at 14 px, no setting). Invisible here because the questions are one line long: a long question's lines break at other words",
    "gap accordion-trigger-motion: shadcn's trigger is transition-all 150 ms (cubic-bezier(0.4,0,0.2,1)); a summary takes no transition of its own, so the trigger's underline appear at once while the item's slide and the chevron's turn (200 ms) are core's",
    "note accordion-focus-outline (a deliberate difference, not a gap): rhea's trigger has `outline-none` and no ring, so shadcn draws nothing on focus; the kit keeps the browser's focus outline there (a keyboard user still sees where focus is). The gate strips the outline on both pages, so it is not measured",
  ],
})
