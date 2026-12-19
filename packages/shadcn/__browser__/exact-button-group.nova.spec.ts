import { compositionSuite } from './exact-style.ts'

// The nova button group against packages/base/gate/reference/shadcn-nova/button-group.html: 1 horizontal, three outline buttons; 2 vertical, the same; 3 horizontal, two secondary buttons with a separator; 4 vertical, the same;
// 5 horizontal, a ButtonGroupText then an outline button; 6 vertical, the same; 7 horizontal, three default buttons. The first, a middle and the last button of a group are shot on hover and focus-visible: each has its own corners and shared edge.
const b = (n: number) => `> :nth-child(${n})`
const HF = ['hover', 'focus-visible'] as const
const parts = (...ns: number[]) => ns.map((n) => ({ name: `button ${n}`, sel: b(n), states: [...HF] }))
compositionSuite('nova', {
  block: 'shadcn.button-group',
  page: 'button-group',
  column: { align: 'start' },
  cells: [
    { name: 'horizontal, outline', look: 'default', parts: parts(1, 2, 3) },
    { name: 'vertical, outline', look: 'vertical', parts: parts(1, 3) },
    { name: 'horizontal with a separator, secondary', look: 'separated', parts: parts(1, 3) },
    { name: 'vertical with a separator, secondary', look: 'vertical-separated', parts: parts(1) },
    { name: 'horizontal with text, outline', look: 'text', parts: parts(2) },
    { name: 'vertical with text, outline', look: 'vertical-text', parts: parts(2) },
    { name: 'horizontal, default variant', look: 'default', set: [['variant', 'default']], parts: parts(2) },
  ],
})
