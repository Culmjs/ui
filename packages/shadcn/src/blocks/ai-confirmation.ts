import type { BlockDef, Node } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { write } from './ai.ts'
import { buttonKit } from './button.ts'
import { itemKit } from './item.ts'
import { paths } from './style.ts'

// shadcn.ai.confirmation: ui.shadcn.com/docs/ai-elements/radix/confirmation. shadcn has no confirmation file: it is `<Item variant="outline" size="sm">` with an icon media (a terminal), a title, a description and `<ItemActions>` holding a Deny (outline sm) and an Approve (default sm) button.
// The tree is shadcn.item's icon look with its variant and size written as the item's own settings write them (so a style's item follows), and the item's one button replaced by the two. The buttons do nothing as inserted (type button).
export function confirmationKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const k = itemKit(style)
  const tree = k.item(k.media.icon()) as Node
  write(tree, { ...paths(k.variants.outline), ...paths(k.sizes.sm), ...k.sizeNodes.sm, 'icon.props.name': 'terminal', 'title.props.runs': [{ text: 'Run rm -rf dist?' }], 'description.props.runs': [{ text: 'The command runs in this project.' }] })
  const actions = tree.children!.find((n) => n.id === 'actions')!
  const button = (id: string, label: string, variant: 'outline' | 'default'): Node => ({ id, kind: 'button', name: label, slot: {}, props: { label, type: 'button' }, style: styleOf(variant, 'sm') })
  // the item's header, footer and link cover are optional parts, hidden as inserted: shadcn's confirmation draws none of them
  tree.children = tree.children!.filter((n) => !['header', 'footer', 'cover'].includes(n.id))
  actions.children = [button('deny', 'Deny', 'outline'), button('approve', 'Approve', 'default')]
  return {
    id: 'shadcn.ai.confirmation',
    version: 1,
    name: 'Confirmation',
    category: 'content',
    guide:
      'Asks for a yes or no before an action runs: an outlined row with an icon, a question, a line of explanation, and Deny and Approve buttons. Settings: title, description, icon, denyLabel, approveLabel. The buttons do nothing as inserted (type button): give each a link or wire it to your own script.',
    looks: [{ id: 'confirmation', name: 'Confirmation', tree }],
    settings: [
      { key: 'title', label: 'Question', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
      { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
      { key: 'icon', label: 'Icon', type: 'text', actions: [{ do: 'set', path: 'icon.props.name' }] },
      { key: 'denyLabel', label: 'Deny button', type: 'text', actions: [{ do: 'set', path: 'deny.props.label' }] },
      { key: 'approveLabel', label: 'Approve button', type: 'text', actions: [{ do: 'set', path: 'approve.props.label' }] },
    ],
  }
}

export const confirmationBlock: BlockDef = confirmationKit('new-york')
