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
  island('calendar', 9218, {
    size: { h: 1 },
    // the block's settings live here: core takes no setting an island does not declare. The last group is read only by the block, to draw the picture.
    settings: [
      ...['mode', 'month', 'selected', 'booked', 'calendar', 'locale', 'weekStart', 'price', 'weekendPrice', 'min', 'max', 'presets', 'rtl', 'presetLabels', 'startLabel', 'endLabel', 'prevLabel', 'nextLabel', 'monthLabel', 'yearLabel', 'todayWord', 'selectedWord'].map((key) => ({ key, label: key, type: 'text' as const })),
      ...['fixedWeeks', 'longMonth', 'weekNumbers'].map((key) => ({ key, label: key, type: 'switch' as const })),
      ...['caption', 'months', 'frame', 'footer'].map((key) => ({ key, label: key, type: 'text' as const })),
      { key: 'cell', label: 'cell', type: 'number' },
    ],
  }),
  island('combobox', 4953, { size: { h: 36 }, settings: [{ key: 'auto', label: 'Mark the first match while typing', type: 'switch' }, { key: 'command', label: 'Match letters in order and keep a row marked', type: 'switch' }, { key: 'invalid', label: 'Say the field is invalid', type: 'switch' }] }),
  island('command', 4211, { size: { h: 36 }, settings: [{ key: 'hotkey', label: 'Key that opens the dialog (with ⌘ or Ctrl)', type: 'text' }, { key: 'top', label: 'Keep the dialog’s top a third down', type: 'switch' }] }),
  // size 1 px: core takes no 0, and a kept island reserves only a minimum height
  island('context-menu', 2157, { size: { h: 1 } }),
  island('input-otp', 3117, { size: { h: 1 } }),
  island('resizable', 3079, { size: { h: 1 }, settings: ['name', 'min', 'max'].map((key) => ({ key, label: { name: 'Handle name', min: 'Smallest first panel (%)', max: 'Largest first panel (%)' }[key]!, type: 'text' as const })) }),
  island('data-table', 5249, { size: { h: 1 } }),
  island('message-replay', 8877, { size: { h: 1 } }),
  island('message-scroller', 4892, { size: { h: 1 } }),
  island('select', 7686, { size: { h: 1 }, settings: [
    ...(['label', 'placeholder', 'value', 'size', 'position', 'name', 'error', 'off'] as const).map((key) => ({ key, label: key, type: 'text' as const })),
    { key: 'items', label: 'items', type: 'textarea' },
    ...(['width', 'at'] as const).map((key) => ({ key, label: key, type: 'number' as const })),
    ...(['blank', 'invalid', 'disabled', 'required', 'rtl', 'ny'] as const).map((key) => ({ key, label: key, type: 'switch' as const })),
  ] }),
  island('scroll-fade', 2093, { size: { h: 1 }, guide: "shadcn.scroll-fade's mask and focus ring.", settings: [{ key: 'x', label: 'Horizontal', type: 'switch' }, { key: 'flip', label: 'Drawn mirrored', type: 'switch' }, { key: 'edges', label: 'Edges', type: 'select', options: ['keep', 'both', 'start', 'end'].map((v) => ({ label: v, value: v })) }, { key: 'size', label: 'Fade size', type: 'select', options: ['default', '4', '24', 'none'].map((v) => ({ label: v, value: v })) }] }),
  island('shimmer', 2113, { size: { h: 1 }, guide: "shadcn.shimmer's settings.", settings: [{ key: 'color', label: 'Colour', type: 'text' }, { key: 'duration', label: 'Duration (ms)', type: 'number' }, { key: 'spread', label: 'Half the band (px)', type: 'number' }, { key: 'angle', label: 'Angle', type: 'number' }, { key: 'once', label: 'Once', type: 'switch' }, { key: 'reverse', label: 'Reverse', type: 'switch' }, { key: 'wide', label: 'Still from 768 px', type: 'switch' }] }),
]
