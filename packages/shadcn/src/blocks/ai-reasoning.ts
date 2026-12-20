import type { BlockDef, Node, Setting } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { chooseOf } from './style.ts'
import { lucideShape, swap } from './ai.ts'
import { traceParts } from './trace.ts'

// shadcn.ai.reasoning: ui.shadcn.com/docs/ai-elements/radix/reasoning. shadcn has no reasoning file: it is a `Trace` holding a `TraceCollapsible` (trigger: a line, a chevron; content: the thinking, `whitespace-pre-wrap`).
// The tree is shadcn.trace's collapsible row (its parts, its numbers, its 90 degree chevron and fade) with the words of the docs' demo: "Thought for 5s" with no icon (the demo's line has none), or the duration form, an icon, "Thought" and a `TraceDescription` "12s".
// Live in shadcn, static here: "Thinking" streams text in while the model runs and the row closes itself when it finishes; a static page shows the finished row (closed) and, as a look, the running one (the title shimmers, the row is open over the text so far).
const THOUGHT = ['The deploy log has three phases. Install takes 38s and next build takes 52s, both normal for this repo.', 'Image optimization takes 3m 50s. It reruns on every deploy because its cache key includes the commit hash, so the cache never hits.']

export function reasoningKit(style: StyleName): BlockDef {
  const { collapsible, v, text } = traceParts(style)
  // the text of the docs' demo sits in a 14 px column (its container is `text-sm`); `leading-relaxed` is the style's inner leading
  const body = (): Node => {
    const t = text('detail', 'Thinking', THOUGHT[0], { size: 14, lineHeight: v.inner.leading })
    t.props = { level: 'p', runs: [{ text: THOUGHT[0] }, { br: true }, { br: true }, { text: THOUGHT[1] }] }
    return t
  }
  const running = (): Node => {
    const t = collapsible({ icon: null, title: 'Thinking', open: true, content: [body()] })
    return t
  }
  const set = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: (Array.isArray(path) ? path : [path]).map((p) => ({ do: 'set' as const, path: p })) })
  const STATUS = ['none', 'running'] as const
  return {
    id: 'shadcn.ai.reasoning',
    version: 1,
    name: 'Reasoning',
    category: 'content',
    guide:
      "The model's thinking, kept out of the way: a row that opens to the text. Looks: thought (title and chevron), duration (icon, title, time) and thinking (open, the title shimmers). Settings: title, rowName (screen reader name, keep equal to title), duration, text, status. Starts closed; opens on click or Enter.",
    looks: [
      { id: 'thought', name: 'Thought', tree: collapsible({ icon: null, title: 'Thought for 5s', content: [body()] }) },
      { id: 'duration', name: 'With duration', tree: swap(collapsible({ icon: 'check', title: 'Thought', description: '12s', content: [body()] }), 'icon', (n) => lucideShape(n, 'circle-check'))  },
      { id: 'thinking', name: 'Thinking', tree: (() => {
        const t = running()
        const title = (t.children![0].children![0].children as Node[]).find((k) => k.id === 'title')!
        title.style = { ...title.style, base: { ...title.style!.base, animate: 'shimmer' } }
        return t
      })() },
    ],
    settings: [
      set('title', 'Title', 'title.props.runs'),
      // a text setting writes runs, and a button's label is a plain string: the row's name for a screen reader is its own setting
      { key: 'rowName', label: 'Row name (screen readers)', type: 'text', actions: [{ do: 'set', path: 'trigger.props.label' }] },
      set('duration', 'Duration', 'description.props.runs'),
      set('text', 'Thinking', 'detail.props.runs'),
      { key: 'status', label: 'Status', type: 'select', options: STATUS.map((value) => ({ label: value, value })), actions: [{ do: 'choose', options: chooseOf({ none: { '$root.style.base.opacity': 1 }, running: { '$root.style.base.opacity': 1, 'title.style.base.animate': 'shimmer' } }), default: 'none' }] },
    ],
  }
}

export const reasoningBlock: BlockDef = reasoningKit('new-york')
