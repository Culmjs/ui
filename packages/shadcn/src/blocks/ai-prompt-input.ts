import type { BlockDef } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { promptSettings, promptTree } from './ai-prompt.ts'

// shadcn.ai.prompt-input: ui.shadcn.com/docs/ai-elements/radix/prompt-input. "A message field with attachments and a send button": a `<form>` holding an InputGroup of an InputGroupTextarea (`p-3`) over a `block-end` addon with the round attach button (outline icon-sm, a plus: it clicks a hidden file input), the model and effort menus of the docs' "Model and Effort" section and the round send button (default icon-sm, an arrow up, `disabled` until there is text, `type="submit"`).
// The same tree as shadcn.ai.model-selector (ai-prompt.ts), as the two demos are one form. Sends nothing as inserted: every button is `type: 'button'` (a button in a form with no type is a submit button in core), so a visitor who presses Send posts nothing. To connect it as a live form, as the screens are (screens.ts CONNECT, login-01): declare backends and a liveSources entry with method POST, give the form live {source, load: "submit", send}, set the send button's type to submit and enable it (setting send_state).
// What shadcn does with a script and core does not: Enter sends and Shift+Enter adds a line (gap prompt-enter-send: in core Enter in a text area adds a line, and the send button is what submits the live form), the attach button opens a hidden file input and the files are listed as attachments (gap prompt-attach: core has no file field, so the button does nothing; an Attachment row above the text area is shadcn.attachment), and the send button enables itself once there is text (gap prompt-can-send: set send_state).
export function promptInputKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.ai.prompt-input',
    version: 2,
    name: 'Prompt input',
    category: 'forms',
    guide:
      'A message field with attach, model and effort buttons and a send button, as shadcn draws it, in a form. Sends nothing as inserted (every button is type button): to connect it, give the form a live POST source (see the login screens) and set Send to enabled and its type to submit. Enter adds a line (core has no key handler), attach does nothing (no file field in core) and Send does not enable itself. Settings: placeholder, attach, model, effort, send, send_state, menu words.',
    looks: [{ id: 'prompt', name: 'Prompt', tree: promptTree(style, { formId: 'prompt', name: 'Prompt input' }) }],
    settings: promptSettings(style),
  }
}
export const promptInputBlock: BlockDef = promptInputKit('new-york')
