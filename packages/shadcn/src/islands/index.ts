// The kit's in-page modules (STYLES.md "Islands"). A block draws one as a node `{ kind: 'island', props: { island: 'shadcn-<name>' } }` whose
// children are the picture: the script only adds behaviour to them (`keep`), so without script they are what shows.
import type { IslandDef } from '@culmjs/core'
import { MODULES } from './generated.ts'

/** `<name>.ts` as the island `shadcn-<name>`. `bytes` is pinned to the built size (the test holds it equal), so a module cannot grow unseen. */
export const island = (name: string, bytes: number, rest: Pick<IslandDef, 'size' | 'guide'> & Partial<IslandDef>): IslandDef => ({
  name: `shadcn-${name}`,
  module: MODULES[name],
  budget: bytes,
  load: 'now',
  keep: true,
  ...rest,
})

/** One line per module. */
export const ISLANDS: IslandDef[] = [
  island('scrollbar', 3078, { size: { h: 1 }, guide: "shadcn.scroll-area's thumb." }),
  island('combobox', 9171, { size: { h: 36 }, settings: [{ key: 'auto', label: 'Mark the first match while typing', type: 'switch' }, { key: 'command', label: 'Match letters in order and keep a row marked', type: 'switch' }, { key: 'invalid', label: 'Say the field is invalid', type: 'switch' }, { key: 'toggle', label: 'Choosing the chosen row again takes it back', type: 'switch' }, { key: 'sheet', label: 'On a narrow screen, open the list as a sheet at the bottom', type: 'switch' }] }),
  island('command', 4322, { size: { h: 36 }, settings: [{ key: 'hotkey', label: 'Key that opens the dialog (with ⌘ or Ctrl)', type: 'text' }, { key: 'top', label: 'Keep the dialog’s top a third down', type: 'switch' }] }),
]
