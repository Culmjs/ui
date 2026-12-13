import type { Plugin } from '@culmjs/core'
import { button } from './blocks/button.ts'
import { cardBlock } from './blocks/card.ts'
import { dialog } from './blocks/dialog.ts'
import { fieldBlock } from './blocks/field.ts'
import { formBlock } from './blocks/form.ts'

/** The Culm UI kit: components as blocks. Data only, no functions. */
const plugin: Plugin = {
  name: '@culmjs/ui',
  version: 1,
  api: [2],
  runs: ['load', 'edit', 'build'],
  trust: 'declarative',
  blocks: [button, cardBlock, dialog, fieldBlock, formBlock],
}

export default plugin

export { COLOURS, DANGER } from './tokens.ts'
export { themes } from './themes.ts'
