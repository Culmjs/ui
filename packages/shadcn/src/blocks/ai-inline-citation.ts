import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { hoverCardKit } from './hover-card.ts'

// shadcn.ai.inline-citation: ui.shadcn.com/docs/ai-elements/radix/inline-citation. shadcn has no file: a `HoverCard` (openDelay 10, closeDelay 100) whose trigger is a secondary xs Button holding the source's hostname, and whose content is `flex w-64 flex-col gap-1`: the title (`font-medium`), a muted line and the address as an `a` (`text-xs text-muted-foreground underline-offset-4 hover:underline`, `target="_blank"`).
// The element is the chip and its card, as the docs' usage snippet draws it; the demo sets chips in running text, and core has no button inside a line of text (a text run is a link at most, and a link run opens no card): so a sentence and its chip are two blocks side by side, not one flow (gap ai-inline-flow).
// Built from shadcn.hover-card's tree (the anchored popover opened on hover) with shadcn.button's secondary xs.
export function inlineCitationKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const tree = structuredClone(hoverCardKit(style).looks.find((l) => l.id === 'default')!.tree) as Node
  const panel = tree.children!.find((k) => k.id === 'panel')!
  const trigger = tree.children!.find((k) => k.id === 'trigger')!
  tree.name = 'Inline citation'
  trigger.props = { ...trigger.props, label: 'nextjs.org', type: 'button' }
  trigger.style = styleOf('secondary', 'xs')
  panel.style!.base = { ...panel.style!.base, width: { n: 256, unit: 'px' }, gap: 4 }
  const word = (id: string, name: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { size: 14, lineHeight: 20 / 14, margin: 0, ...base } } })
  const ghost = styleOf('ghost', 'xs')
  panel.children = [
    word('title', 'Title', 'Linking and Navigating', { weight: 500 }),
    word('description', 'Description', 'How the App Router streams a route to the browser.', { color: c('muted-foreground') }),
    { id: 'source', kind: 'button', name: 'Source', slot: {}, props: { label: 'nextjs.org', link: { url: 'https://nextjs.org/docs/app/getting-started/linking-and-navigating#streaming' } } as never, style: { ...ghost, base: { ...ghost.base, width: 'fit', height: 'fit', padding: 0, weight: 400, size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), bg: '#00000000', radius: 0, border: { width: 0, color: '#00000000' } } as never, hover: { color: c('muted-foreground'), underline: true } as never } },
  ]
  const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.ai.inline-citation',
    version: 1,
    name: 'Inline citation',
    category: 'content',
    guide:
      'A source marked in a sentence: a small button with the source\'s hostname that opens a card while the pointer rests on it or focus is on it: the title, a line and the address. Settings: label (the hostname on the button), title, description, source (the address\'s words), sourceLink (where it leads). Site only: the card is an anchored popover opened on hover. Put the button after the sentence it supports; core has no button inside a line of text, so it sits beside the text, not inside it.',
    looks: [{ id: 'citation', name: 'Citation', tree }],
    settings: [
      set('label', 'Button label (hostname)', 'trigger.props.label'),
      set('title', 'Title', 'title.props.runs'),
      set('description', 'Description', 'description.props.runs'),
      set('source', 'Address words', 'source.props.label'),
      { key: 'sourceLink', label: 'Address link', type: 'link', actions: [{ do: 'set', path: 'source.props.link' }] },
    ],
  }
}
export const inlineCitationBlock: BlockDef = inlineCitationKit('new-york')
