import type { Plugin } from '@culmjs/core'
import { accordion } from './blocks/accordion.ts'
import { alert } from './blocks/alert.ts'
import { badge } from './blocks/badge.ts'
import { button } from './blocks/button.ts'
import { buttonGroup } from './blocks/button-group.ts'
import { cardBlock } from './blocks/card.ts'
import { dialog } from './blocks/dialog.ts'
import { checkboxBlock, radioGroupBlock, nativeSelectBlock } from './blocks/choice.ts'
import { fieldBlock } from './blocks/field.ts'
import { formBlock } from './blocks/form.ts'
import { progress } from './blocks/progress.ts'
import { table } from './blocks/table.ts'
import { looks } from './looks.ts'
import { palette } from './palette.ts'

/** The Culm UI kit: components as blocks. Data only, no functions. */
const plugin: Plugin = {
  name: '@culmjs/ui-shadcn',
  version: 1,
  api: [2],
  runs: ['load', 'edit', 'build'],
  trust: 'declarative',
  styles: palette,
  looks,
  blocks: [accordion, alert, badge, button, buttonGroup, cardBlock, checkboxBlock, dialog, fieldBlock, formBlock, progress, radioGroupBlock, nativeSelectBlock, table],
}

export default plugin

export { COLOURS, DANGER } from './tokens.ts'
export { DESTRUCTIVE_TINT } from './palette.ts'
