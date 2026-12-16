import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.collapsible: shadcn v4 (new-york) collapsible.tsx at c666d3cf. Collapsible, its trigger and its content are Radix's with no class string; the arrangement is the docs demo's (collapsible-demo.tsx):
// a root `flex w-[350px] flex-col gap-2`, a heading `text-sm font-semibold`, a content `flex flex-col gap-2` of `rounded-md border px-4 py-2 text-sm` items.
// A native <details> (no script): its summary is the trigger, drawn as the heading; the content follows it 8 px lower (the root's gap-2). The demo's trigger is a ghost icon Button beside the heading, and a <details> cannot hold a button (gap collapsible-trigger).
const item = (id: string, name: string, words: string): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base: { border: { width: 1, color: c('border') }, radius: 8, padding: [8, 16, 8, 16], size: 14, lineHeight: 20 / 14, weight: 400, color: c('foreground') } },
})

const tree: Node = {
  id: 'root',
  kind: 'details',
  name: 'Collapsible',
  slot: {},
  props: { summary: '@peduarte starred 3 repositories', marker: 'none' },
  style: { base: { maxWidth: { n: 350, unit: 'px' }, size: 14, lineHeight: 20 / 14, weight: 600, color: c('foreground') } },
  children: [
    {
      id: 'content',
      kind: 'column',
      name: 'Content',
      slot: {},
      style: { base: { gap: 8, padding: [8, 0, 0, 0] } },
      children: [item('item1', 'Item 1', '@radix-ui/colors'), item('item2', 'Item 2', '@stitches/react')],
    },
  ],
}

const text = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export const collapsible: BlockDef = {
  id: 'shadcn.collapsible',
  version: 1,
  name: 'Collapsible',
  category: 'content',
  guide:
    'A heading that opens to two items, native details: no script. Safe in a surface: the profile needs the details, column and text kinds, and shadcn.collapsible in blocks. Settings: title (the heading, the trigger), item1 and item2. It starts closed and opens on a click or Space on the heading.',
  looks: [{ id: 'default', name: 'Default', tree }],
  settings: [text('title', 'Title', '$root.props.summary'), text('item1', 'Item 1', 'item1.props.runs'), text('item2', 'Item 2', 'item2.props.runs')],
}
