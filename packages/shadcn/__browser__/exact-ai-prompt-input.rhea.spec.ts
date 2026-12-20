import { nth, popupSuite } from './exact-anchored.ts'

// shadcn.ai.prompt-input against packages/base/gate/reference/shadcn-rhea/ai-prompt-input.html: 1 the form closed, 2 with the model menu open, 3 with the effort menu open (the docs preview of prompt-input-demo; its form is the model selector's with a file input and the attach button of type button).
// The open menus are reached on the kit's page by a real click on their buttons.
const menu = (n: number) => `${nth(n)} [data-slot=dropdown-menu-content], ${nth(n)} :popover-open`
popupSuite('rhea', {
  block: 'shadcn.ai.prompt-input',
  page: 'ai-prompt-input',
  margin: [0, 160],
  blocks: [{ look: 'prompt' }, { look: 'prompt' }, { look: 'prompt' }],
  // The remaining pixels are single stems ("T" of GPT-5, "f" of Effort) on the two buttons: the kit's effort button is 148.23 px wide against shadcn's 148.22 (two text nodes and a gap of 8 px against one label with typographic spaces, gap ai-split-text), which moves the model button by 0.01 px. Hiding every icon on both pages changes nothing (measured), so the icons are not the cause; the cause is not proved by removing it.
  gap: (name, c) => ({ 'form, closed': c.width === 390 ? 27 : 58, 'model menu open': c.width === 390 ? 26 : 100, 'effort menu open': 27 })[name],
  cells: [
    { name: 'form, closed', selector: nth(1) },
    { name: 'model menu open', selector: menu(2), click: [`${nth(2)} button[commandfor$=modelpanel]`] },
    { name: 'effort menu open', selector: menu(3), click: [`${nth(3)} button[commandfor$=effortpanel]`] },
  ],
})
