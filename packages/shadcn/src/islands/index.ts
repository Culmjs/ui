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
  island('combobox', 3444, { size: { h: 36 }, settings: [{ key: 'auto', label: 'Mark the first match while typing', type: 'switch' }] }),
  island('command', 3237, { size: { h: 36 }, settings: [{ key: 'hotkey', label: 'Key that opens the dialog (with ⌘ or Ctrl)', type: 'text' }] }),
  island('select', 7679, { size: { h: 1 }, settings: [
    ...(['label', 'placeholder', 'value', 'size', 'position', 'name', 'error', 'off'] as const).map((key) => ({ key, label: key, type: 'text' as const })),
    { key: 'items', label: 'items', type: 'textarea' },
    ...(['width', 'at'] as const).map((key) => ({ key, label: key, type: 'number' as const })),
    ...(['blank', 'invalid', 'disabled', 'required', 'rtl', 'ny'] as const).map((key) => ({ key, label: key, type: 'switch' as const })),
  ] }),
]
