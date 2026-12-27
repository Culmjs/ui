import type { BlockDef, Node } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { c } from '../palette.ts'
import { buttonKit } from './button.ts'
import { markerKit } from './marker.ts'

// shadcn.ai.checkpoint: ui.shadcn.com/docs/ai-elements/radix/checkpoint. shadcn has no checkpoint file: it is `<Marker variant="separator"><MarkerContent className="inline-flex items-center gap-2">{label}<Button size="xs" variant="outline">Restore</Button></MarkerContent></Marker>`.
// The tree is shadcn.marker's separator look with its label replaced by a row of the label and shadcn.button's outline xs in the style, so a style change of either follows.
// The outline button sets no text colour in shadcn: inside the marker it is the marker's muted colour (hover: foreground), so the kit's foreground is overridden.
// The button is `type: 'button'`: it does nothing as inserted. To make it restore, give it a link or a form of your own (README, AI elements).
export function checkpointKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const marker = markerKit(style).looks!.find((l) => l.id === 'separator')!.tree as Node
  const [before, label, after] = marker.children!
  const text: Node = { ...label, props: { level: 'span', runs: [{ text: 'Button renamed' }] } }
  const content: Node = {
    id: 'content',
    kind: 'row',
    name: 'Content',
    slot: {},
    style: { base: { align: 'center', gap: 8 }, phone: { direction: 'row' } },
    children: [text, { id: 'restore', kind: 'button', name: 'Restore', slot: {}, props: { label: 'Restore', type: 'button' }, style: (() => { const st = styleOf('outline', 'xs'); st.base = { ...st.base, color: c('muted-foreground') }; return st })() }],
  }
  const tree: Node = { ...marker, children: [before, content, after] }
  return {
    id: 'shadcn.ai.checkpoint',
    version: 1,
    name: 'Checkpoint',
    category: 'content',
    guide:
      'A point in a conversation you can return to: a rule with a label and a Restore button. Settings: label, restoreLabel. The button does nothing as inserted (type button): give it a link, or wire it to your own script. Put it between two turns of a chat.',
    looks: [{ id: 'checkpoint', name: 'Checkpoint', tree }],
    settings: [
      { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] },
      { key: 'restoreLabel', label: 'Restore button', type: 'text', actions: [{ do: 'set', path: 'restore.props.label' }] },
    ],
  }
}

export const checkpointBlock: BlockDef = checkpointKit('new-york')
