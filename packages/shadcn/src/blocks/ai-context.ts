import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { renamed, write } from './ai.ts'
import { buttonKit } from './button.ts'
import { hoverCardKit } from './hover-card.ts'
import { progressKit } from './progress.ts'

// shadcn.ai.context: ui.shadcn.com/docs/ai-elements/radix/context. shadcn has no context file: a `HoverCard` (openDelay 10, closeDelay 100) whose trigger is an outline sm Button ("8% context") and whose content is `flex w-64 flex-col gap-3`: a `text-sm` row (the name in `font-medium`, the usage in `text-muted-foreground`), a Progress and a breakdown of three `justify-between` rows.
// Built from shadcn.hover-card's tree (its anchored popover layer opened on hover, the style's padding, radius, edge and opening) with the button of shadcn.button and the bar of shadcn.progress (the still look); the card is 256 px wide and 12 px apart as the docs' classes say.
// The percent is the button's words and the bar's width, two settings (a number cannot be written as words): keep them equal.
const DETAIL = [['input', 'Input', '8.4k'], ['output', 'Output', '1.3k'], ['reasoning', 'Reasoning', '980']] as const
const hover = (style: StyleName): Node => hoverCardKit(style).looks.find((l) => l.id === 'default')!.tree as Node

export function contextKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const tree = structuredClone(hover(style))
  const panel = tree.children!.find((k) => k.id === 'panel')!
  const trigger = tree.children!.find((k) => k.id === 'trigger')!
  tree.name = 'Context'
  trigger.name = 'Trigger'
  trigger.props = { ...trigger.props, label: '8% context', type: 'button' }
  trigger.style = styleOf('outline', 'sm')
  panel.style!.base = { ...panel.style!.base, width: { n: 256, unit: 'px' }, gap: 12 }
  const word = (id: string, name: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { size: 14, lineHeight: 20 / 14, ...base } } })
  const bar = renamed(progressKit(style).looks.find((l) => l.id === 'still')!.tree as Node, (id) => `b${id}`)
  write(bar, { 'bfill.style.base.width': { n: 8, unit: '%' } })
  panel.children = [
    { id: 'head', kind: 'row', name: 'Usage', slot: {}, style: { base: { width: 'fill', justify: 'between', align: 'center', gap: 12 }, phone: { direction: 'row' } } as never, children: [word('title', 'Name', 'Context', { weight: 500 }), word('usage', 'Usage', '10.7k / 128k', { color: c('muted-foreground') })] },
    bar,
    // the docs demo's breakdown: `flex flex-col gap-1 text-sm`, a `flex justify-between gap-3` row of a muted name and its figure
    { id: 'detail', kind: 'column', name: 'Breakdown', slot: {}, style: { base: { width: 'fill', gap: 4 } }, children: DETAIL.map(([k, name, figure], i): Node => ({ id: `d${i + 1}`, kind: 'row', name, slot: {}, style: { base: { width: 'fill', justify: 'between', gap: 12 }, phone: { direction: 'row' } } as never, children: [word(`${k}`, name, name, { color: c('muted-foreground') }), word(`${k}v`, `${name} figure`, figure, {})] })) },
  ]
  const set = (key: string, label: string, path: string, extra: Partial<Setting> = {}): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }], ...extra })
  return {
    id: 'shadcn.ai.context',
    version: 1,
    name: 'Context',
    category: 'content',
    guide:
      'How much of the model\'s context window the conversation has used: an outline button ("8% context") that opens a card while the pointer rests on it or focus is on it, with the usage and a bar. Settings: label (the button\'s words), title, usage, value (the bar, 0 to 100: keep it equal to the percent in the label), and input, inputValue, output, outputValue, reasoning, reasoningValue (the breakdown). Site only: the card is an anchored popover opened on hover.',
    looks: [{ id: 'context', name: 'Context', tree }],
    settings: [
      set('label', 'Button label', 'trigger.props.label'),
      set('title', 'Name', 'title.props.runs'),
      set('usage', 'Usage', 'usage.props.runs'),
      ...DETAIL.flatMap(([k, name]): Setting[] => [set(k, `${name}: name`, `${k}.props.runs`), set(`${k}Value`, `${name}: figure`, `${k}v.props.runs`)]),
      { key: 'value', label: 'Bar value', type: 'number', min: 0, max: 100, actions: [{ do: 'set', path: 'bfill.style.base.width', as: { unit: '%' } }] },
    ],
  }
}
export const contextBlock: BlockDef = contextKit('new-york')
