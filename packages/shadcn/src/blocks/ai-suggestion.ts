import type { BlockDef, Node, Setting } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { px } from './ai.ts'
import { buttonKit } from './button.ts'

// shadcn.ai.suggestion: ui.shadcn.com/docs/ai-elements/radix/suggestion. shadcn has no suggestion file: it is `<div className="flex scroll-fade-x scrollbar-none gap-2 overflow-x-auto overscroll-x-contain">` of outline sm buttons, each `shrink-0`.
// The row is core's scrolling row (as shadcn.attachment-group's: scrollbar none, overscroll contain, edge fade); the buttons are shadcn.button's outline sm in the style and do nothing as inserted (type button).
const SUGGESTIONS = ['Add a dark mode toggle', 'Fix the failing build', 'Write tests for the form', 'Upgrade to Next.js 16', 'Add a loading state', 'Find unused dependencies']

export function suggestionKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const button = (n: number): Node => ({ id: `s${n}`, kind: 'button', name: 'Suggestion', slot: {}, props: { label: SUGGESTIONS[n - 1], type: 'button' }, style: (() => { const st = styleOf('outline', 'sm'); st.base = { ...st.base, minWidth: 'fit' as never }; return st })() })
  const tree: Node = {
    id: 'root',
    kind: 'row',
    name: 'Suggestions',
    slot: {},
    style: { base: { minWidth: px(0), gap: 8, overflow: 'scroll-x', scrollbar: 'none', overscroll: 'contain', edgeFade: true }, phone: { direction: 'row' } },
    children: SUGGESTIONS.map((_, i) => button(i + 1)),
  }
  const set = (n: number): Setting => ({ key: n === 1 ? 'suggestion' : `suggestion${n}`, label: `Suggestion ${n}`, type: 'text', actions: [{ do: 'set', path: `s${n}.props.label` }] })
  return {
    id: 'shadcn.ai.suggestion',
    version: 1,
    name: 'Suggestion',
    category: 'content',
    guide:
      'A row of prompts to send in one click: six outline buttons that scroll sideways when they do not fit. Settings: suggestion to suggestion6 (the labels). The buttons do nothing as inserted (type button): give each a link, or wire them to your chat. Put the row above a prompt input.',
    looks: [{ id: 'row', name: 'Row', tree }],
    settings: SUGGESTIONS.map((_, i) => set(i + 1)),
  }
}

export const suggestionBlock: BlockDef = suggestionKit('new-york')
