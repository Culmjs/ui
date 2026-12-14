import type { BlockDef, Node } from '@culmjs/core'

// A native dialog layer plus two buttons that carry the native commands: no island and no script of ours.
// The browser gives the focus trap, Escape and the return of focus to the trigger. Colours are look tokens only.
// `opens` names a local id; insertBlock rewrites it with the others.
const text = (id: string, level: string, words: string, base: Record<string, unknown>): Node => ({
  id,
  kind: 'text',
  name: id[0].toUpperCase() + id.slice(1),
  slot: {},
  props: { level, runs: [{ text: words }] },
  style: { base },
})

const button = (id: string, name: string, label: string, command: string, base: Record<string, unknown>, hover: Record<string, unknown>): Node => ({
  id,
  kind: 'button',
  name,
  slot: {},
  props: { label, command, opens: 'panel' },
  style: { base: { surface: 'button', width: 'fit', weight: 500, size: 14, padding: [10, 16, 10, 16], ...base }, hover },
})

const tree: Node = {
  id: 'root',
  kind: 'column',
  name: 'Dialog',
  slot: {},
  children: [
    button('trigger', 'Trigger', 'Open dialog', 'show-modal', { bg: 'brand', color: 'on-accent' }, { bg: 'ink', opacity: 0.9 }),
    {
      id: 'panel',
      kind: 'column',
      name: 'Panel',
      slot: {},
      props: { layer: 'dialog' },
      style: { base: { surface: 'card', bg: 'bg', color: 'ink', padding: [24, 24, 24, 24], gap: 16, maxWidth: { n: 480, unit: 'px' } } },
      children: [
        text('title', 'h3', 'Dialog title', { size: 24, weight: 600 }),
        text('description', 'p', 'Dialog description', { size: 14, color: 'muted' }),
        text('body', 'p', 'Dialog content', { size: 14 }),
        button('close', 'Close', 'Close', 'close', { bg: 'bg', color: 'ink', border: { width: 1, color: 'line' } }, { bg: 'accentSoft' }),
      ],
    },
  ],
}

export const dialog: BlockDef = {
  id: 'shadcn.dialog',
  version: 1,
  name: 'Dialog',
  category: 'containers',
  looks: [{ id: 'default', name: 'Default', tree }],
  settings: [
    { key: 'label', label: 'Trigger label', type: 'text', actions: [{ do: 'set', path: 'trigger.props.label' }] },
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
  ],
}
