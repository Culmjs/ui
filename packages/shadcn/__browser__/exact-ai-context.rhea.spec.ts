import { card, nth, popupSuite } from './exact-anchored.ts'

// shadcn.ai.context against packages/base/gate/reference/shadcn-rhea/ai-context.html (the docs preview and the card its hover opens): 1 the trigger alone, 2 the trigger with the card open below it, centred.
// The open card is reached on the kit's page by a real click on the trigger (the gate's way to a popup, exact-anchored.ts; hover opens the same layer).
popupSuite('rhea', {
  block: 'shadcn.ai.context',
  page: 'ai-context',
  align: 'center',
  blocks: [{ look: 'context' }, { look: 'context' }],
  // the trigger's "8" and "% context" are two text nodes in React (`{percent}% context`): Chrome sets the chip 99.41 px wide against the kit's one run, which moves the card by a fraction of a pixel (gap ai-split-text; proved by merging the nodes: exact-ai-proofs.rhea.spec.ts)
  gap: (name) => (name === 'open card' ? 44116 : 62),
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open card', selector: card(2), click: [`${nth(2)} button`] },
  ],
})
