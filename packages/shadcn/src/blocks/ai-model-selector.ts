import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { promptSettings, promptTree } from './ai-prompt.ts'

// shadcn.ai.model-selector: ui.shadcn.com/docs/ai-elements/radix/model-selector. "Two menus. One picks the model the agent runs, the other picks how hard it thinks": an InputGroup holding a textarea and, in its block-end addon, the attach button, two outline buttons that each open a Dropdown Menu of radio items (OpenAI and Anthropic models; Low, Medium, High) and the send button.
// shadcn.dropdown-menu's panel on core's anchored layer (it opens against its button, flips at the window's edge, closes on Escape or a click outside; the arrow keys and Home and End move between items, the pointer moves the focus, a click or Enter chooses and closes). The chosen item shows its check; the button's words are its own setting.
// What a script does in shadcn and a static page cannot: the button's words follow the chosen item (set them with the settings), and Radix's menu has no search either: the docs say "a menu has no search field" and keep a Command-based search for those who need one (gap ai-model-filter: a filter needs a script; nothing stands in its place, and no field is drawn that would look broken).
export function modelSelectorKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.ai.model-selector',
    version: 1,
    name: 'Model selector',
    category: 'forms',
    guide:
      'A message field with two menus in its bottom row, the model and how hard it thinks, as shadcn draws them: each button opens a menu of radio items (the chosen one is checked). Settings: placeholder, attach, model, effort, send, send_state, and the words of each menu (model1 ..., modelGroup1 ..., effort1 ...). The button\'s words do not follow the choice and there is no search (a script does both). Nothing is sent as inserted: connect the form to use it.',
    looks: [{ id: 'selector', name: 'Selector', tree: promptTree(style, { formId: 'model', name: 'Model selector' }) }],
    settings: promptSettings(style),
  }
}
export const modelSelectorBlock: BlockDef = modelSelectorKit('new-york')
