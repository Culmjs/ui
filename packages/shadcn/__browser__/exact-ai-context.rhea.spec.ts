import { card, nth, popupSuite } from './exact-anchored.ts'

// shadcn.ai.context against packages/base/gate/reference/shadcn-rhea/ai-context.html (the docs preview and the card its hover opens): 1 the trigger alone, 2 the trigger with the card open below it, centred.
// The open card is reached on the kit's page by a real click on the trigger (the gate's way to a popup, exact-anchored.ts; hover opens the same layer).
popupSuite('rhea', {
  block: 'shadcn.ai.context',
  page: 'ai-context-merged',
  align: 'center',
  blocks: [{ look: 'context' }, { look: 'context' }],
  // the trigger's "8" and "% context" are two text nodes in React: against the raw preview Chrome sets the chip 1 px off the kit's one run, the card's sizes differ and the whole picture counts as over (44,116 px,
  // gap ai-split-text), so a wrong colour in the card would pass. The reference here is ai-context-merged.html (every `<!-- -->` removed): 17 px stay in the card (the bar's rounded fill and the figures' split text)
  gap: (name) => (name === 'open card' ? 17 : undefined),
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open card', selector: card(2), click: [`${nth(2)} button`] },
  ],
})
