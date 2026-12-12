import type { Plugin } from '@culmjs/core'
import { button } from './blocks/button.ts'

/** The Culm UI kit: components as blocks. Data only, no functions. */
const plugin: Plugin = {
  name: '@culmjs/ui',
  version: 1,
  api: [2],
  runs: ['load', 'edit', 'build'],
  trust: 'declarative',
  blocks: [button],
}

export default plugin
