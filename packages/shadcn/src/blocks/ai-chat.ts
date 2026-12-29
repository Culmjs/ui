import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, SHIKI, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { lucideShape, renamed, write } from './ai.ts'
import { ringTextarea, roundButton } from './ai-prompt.ts'
import { buttonKit } from './button.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { emptyKit } from './empty.ts'
import { iconShape } from './icon-shape.ts'
import { inputGroupKit } from './input-group.ts'
import { anchoredPlace, expandedFill } from './popup.ts'
import { rowsKit } from './ai-rows.ts'
import { tooltipKit } from './tooltip.ts'
import { codeBlockBuilder } from './code-block.ts'
import { messageKit } from './message.ts'

// shadcn.ai.chat: ui.shadcn.com/docs/ai-elements/radix/chat. "The thread. Message Scroller keeps your place while the reply streams": a frame `flex h-200 w-full flex-col gap-4` (800 px) of a header (the title "New Thread", its subtitle and an outline icon button that resets), the thread (`min-h-0 flex-1`: an Empty before anything is sent, a MessageScroller of Messages after) and a form (`p-8 pt-0`) with an InputGroup: a textarea over an addon holding the "Add context" menu button and the round Send button.
// A frame of the kit's own parts: shadcn.empty's icon look (rhea: dashed, no border drawn), shadcn.input-group's textarea, shadcn.button, shadcn.dropdown-menu's panel (opening upward), and in the thread look shadcn.message and shadcn.bubble (the user's bubble), shadcn.trace's rows and text.
// What a static page can do instead of shadcn.message-scroller (not in the kit): the thread is a column that scrolls (`overflow scroll-y`, a thin scrollbar of the browser's own; no `scrollbar-gutter: stable` in core, so an always-drawn bar takes its room only once the thread overflows) with the newest message at its bottom, and an author sets the column to start at the bottom by ordering the messages; it does not keep its place while a reply grows, does not follow the reply, and has no "Scroll to end" button (gap ai-chat-scroller: a scroller that anchors to a message and to the live edge needs script).
const px = (n: number) => ({ n, unit: 'px' as const })
// shadcn's page highlights its one line with shiki
const CODE = ([['const', 'keyword'], [' { ', 'plain'], ['setTheme', 'variable'], [' } ', 'plain'], ['=', 'keyword'], [' ', 'plain'], ['useTheme', 'function'], ['()', 'plain']] as const).map(([text, k]) => ({ text, style: { color: SHIKI[k][0] }, dark: SHIKI[k][1] }))
const ADD: MenuRow[] = [{ t: 'item', text: 'Add Photos & Files' }, { t: 'sep' }, { t: 'item', text: 'Deep Research' }, { t: 'item', text: 'Web Search' }]

/** An icon core does not hold: the button keeps a core icon in a clear colour (so that its label is for a screen reader only) with the shape behind it, which names the colour itself (gap ai-reset-forced-colors). */
const shapeOver = (style: Record<string, unknown>, id: string, name: 'rotate-cw' | 'pencil' | 'refresh-ccw', at: number, color: unknown) => {
  const shape = iconShape(id, name, at, at)
  // no label: a labelled shape is an image whose name would join the button's
  shape.props = { ...shape.props, label: undefined, stroke: { color, width: 2 } } as never
  return { shape, style: Object.fromEntries(Object.entries(style).map(([k, v]) => [k, k === 'base' || 'color' in (v as object) ? { ...(v as object), color: TRANSPARENT } : v])) }
}

export function chatKit(style: StyleName): BlockDef {
  const { styleOf } = buttonKit(style)
  const m = menuParts(style)
  const word = (id: string, name: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base } as never })

  // lucide's rotate-cw, which core's icons do not hold
  const resetStyle = styleOf('outline', 'icon')
  const clear32 = (s: Record<string, unknown>) => ({ ...s, base: { ...(s.base as object), width: px(32), height: px(32), minWidth: px(32), minHeight: px(0), radius: 16, padding: 0 } })
  const tipIds: Record<string, string> = { root: 'resettip', trigger: 'reset', panel: 'tippanel', text: 'tiptext', arrow: 'tiparrow' }
  const tip = renamed(structuredClone(tooltipKit(style).looks![0].tree as Node), (id) => tipIds[id])
  const reset = shapeOver(clear32(resetStyle), 'reseticon', 'rotate-cw', 7, (resetStyle.base as { color?: unknown }).color ?? c('foreground'))
  tip.children![0] = { id: 'reset', kind: 'button', name: 'Reset', slot: {}, props: { label: 'Reset conversation', type: 'button', icon: 'refresh-cw', iconOnly: true, command: 'show-popover', opens: 'tippanel', openOn: 'hover' } as never, style: reset.style as never, children: [reset.shape] }
  // the demo's tooltip says less than the button's name
  tip.children![1].children![0].props = { level: 'p', runs: [{ text: 'Reset' }] } as never

  const header: Node = {
    id: 'header',
    kind: 'row',
    name: 'Header',
    slot: {},
    style: { base: { width: 'fill', justify: 'between', align: 'start', gap: 16, padding: [32, 32, 16, 32] }, phone: { direction: 'row' } } as never,
    children: [
      { id: 'heading', kind: 'column', name: 'Heading', slot: {}, style: { base: { gap: 4 } }, children: [word('title', 'Title', 'New Thread', { size: 14, lineHeight: 20 / 14, weight: 500 }), word('subtitle', 'Subtitle', 'Ask the agent to change your code.', { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') })] },
      // shadcn's Tooltip on the reset button: shadcn.tooltip's tree with this button as its trigger
      tip,
    ],
  }

  // the Empty of the chat: shadcn.empty's icon look without its action, filling the thread's room (`flex-1 h-full`), a dashed border that draws nothing
  const emptyTree = (): Node => {
    const t = renamed(structuredClone(emptyKit(style).looks![1].tree as Node), (id) => (id === 'root' ? 'empty' : `e${id}`))
    t.children = t.children!.filter((k) => k.id !== 'econtent')
    const media = t.children[0].children![0]
    const icon = media.children![0]
    media.children = [lucideShape({ ...icon, style: { base: { margin: [0, 0, 0, 0] } } } as Node, 'message-circle-dashed')]
    media.children[0].style!.base = { ...media.children[0].style!.base, width: px(20), height: px(20), minWidth: px(20) } as never
    t.slot = { grow: 1 }
    const { height: _, width: __, ...base } = t.style!.base! // the chat's Empty grows into the thread's room; the block's own `height: fill` is for a block on its own
    t.style = { ...t.style, base: { ...base, width: 'fill' } } as never
    const set = (id: string, words: string) => { const n = (function find(x: Node): Node | undefined { return x.id === id ? x : x.children?.map(find).find(Boolean) })(t)!; n.props = { ...n.props, level: 'p', runs: [{ text: words }] } }
    set('etitle', 'What should we build?')
    set('edescription', 'The agent can read your code, run commands and make changes. Press send to start.')
    return t
  }

  // the form: the textarea over the addon (`pt-1 pb-2 px-2.5`): the Add context button (a menu upwards) and the round Send button
  const formOf = (value: string): Node => {
  const group = renamed(structuredClone(inputGroupKit(style).looks!.find((l) => l.id === 'block-end')!.tree as Node), (id) => (id === 'root' ? 'prompt' : id))
  const ta = structuredClone((inputGroupKit(style).looks!.find((l) => l.id === 'textarea')!.tree as Node).children![0])
  ta.id = 'message'
  ta.name = 'Message'
  ta.props = { name: 'message', placeholder: 'Ask the agent...', value }
  ta.style = { ...ta.style, base: { ...ta.style!.base, minHeight: px(56), padding: [8, 10, 8, 10], resize: 'none', fieldSizing: 'content', lineHeight: 20 / 14 }, md: { ...ta.style!.md, lineHeight: 24 / 16 } } as never
  const round = roundButton(style)
  // a menu item that does nothing as inserted is type button, like every button of an AI element
  const typeButtons = (n: Node): Node => { if (n.kind === 'button' && !n.on) n.props = { ...n.props, type: 'button' } as never; n.children?.forEach(typeButtons); return n }
  const at = anchoredPlace('top', 'start', 4)
  // each item's icon hangs left of its words, as the menu's check does, and the words start the menu's gap after it: no shortcut here, so no room is kept for one and a row is one line
  const withIcons = (panel: Node): Node => {
    const items = panel.children!.filter((k) => k.children?.some((x) => x.kind === 'button'))
    ;(['paperclip', 'telescope', 'globe'] as const).forEach((name, i) => {
      const hit = items[i].children!.find((x) => x.kind === 'button')!
      const [t, , b, l] = hit.style!.base!.padding as number[]
      // the icon is 16 px, then shadcn's gap: `gap-1.5` in Nova, `gap-2` in the others
      hit.style!.base = { ...hit.style!.base, padding: [t, l, b, l + (style === 'nova' ? 22 : 24)] } as never
      // core has lucide's globe; the other two are shapes
      const own: Node = { id: `micon${i + 1}`, kind: 'icon', name: 'Icon', slot: {}, props: { name }, style: { base: { size: 16, width: px(16), minWidth: px(16) } } }
      const icon = name === 'globe' ? own : lucideShape(own, name)
      // New York's `[&_svg:not([class*='text-'])]:text-muted-foreground`
      // a shape takes its colour on its stroke, core's icon on the node
      if (style === 'new-york') {
        if (icon.kind === 'shape') icon.props = { ...icon.props, stroke: { ...(icon.props as { stroke: object }).stroke, color: c('muted-foreground') } } as never
        else icon.style!.base = { ...icon.style!.base, color: c('muted-foreground') } as never
      }
      icon.style!.base = { ...icon.style!.base, position: 'absolute', inset: { left: px(l), top: { n: 50, unit: '%' } }, margin: [-8, 0, 0, 0] } as never
      items[i].children!.unshift(icon)
    })
    return panel
  }
  const menu: Node = {
    id: 'contextmenu',
    kind: 'column',
    name: 'Context menu',
    slot: {},
    style: { base: { width: 'fit', minWidth: 'fit' } },
    children: [{ ...round('context', 'Add context', 'Add context', 'outline', 'plus'), props: { label: 'Add context', type: 'button', icon: 'plus', iconOnly: true, command: 'toggle-popover', opens: 'contextpanel' } as never, style: { ...round('context', 'x', 'x', 'outline', 'plus').style, ...expandedFill(style), expanded: { ...(expandedFill(style).expanded ?? {}), color: c('foreground') } } as never }, withIcons(typeButtons(m.panel(ADD, at.base, at.open, true, [], { id: 'contextpanel', width: 176, closes: true })))],
  }
  const addon: Node = {
    id: 'addon',
    kind: 'row',
    name: 'Addon',
    slot: {},
    style: { base: { width: 'fill', align: 'center', justify: 'between', gap: 8, padding: [4, 10, 8, 10], size: 14, lineHeight: 20 / 14, weight: 500, color: c('muted-foreground') }, phone: { direction: 'row' } } as never,
    children: [menu, round('send', 'Send', 'Send', 'default', 'arrow-up')],
  }
  group.children = [ta, addon]
  group.name = 'Message form'
  ringTextarea(group, ta, addon)
  return { id: 'form', kind: 'form', name: 'Form', slot: {}, props: { formId: 'chat' }, style: { base: { width: 'fill', padding: [0, 32, 32, 32] } }, children: [group] }
  }

  // `rounded-sm px-1 py-0.5 bg-muted` inline code: a run takes no padding (gap ai-chat-markdown)
  const code = (words: string) => ({ text: words, style: { font: 'sys:mono', size: 12.6, bg: c('muted'), radius: 6 } })
  const para = (id: string, runs: unknown[]): Node => ({ id, kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs } as never, style: { base: { size: 14, lineHeight: 20 / 14, margin: 0 } } })
  const build = codeBlockBuilder(style)
  const fixCopy = (n: Node): Node => { if (n.on?.[0]) n.on = [{ ...n.on[0], do: { copy: 'kcontent' } } as never]; n.children?.forEach(fixCopy); return n }
  const codeOf = ({ title, text, runs }: { title: string; text: string; runs: unknown }): Node =>
    fixCopy(renamed(build({ header: { title, copy: true }, lines: [{ text, runs: runs as never }], numbered: true }), (id) => (id === 'root' ? 'code' : `k${id}`)))
  // shadcn.message's, no avatar, the muted bubble at the end
  const userOf = (words: string): Node => {
    const user = renamed(structuredClone(messageKit(style).looks![0].tree as Node), (id) => `u${id}`)
    const row = user.children![0]
    row.children = row.children!.filter((k) => k.id !== 'uavatarcol')
    const col = row.children.find((k) => k.id === 'ubody')!
    col.children = col.children!.filter((k) => !['uheader', 'ufooter'].includes(k.id))
    write(user, { 'ububble.style.base.place': 'end' })
    ;(function setText(n: Node) { if (n.id === 'ucontent') n.props = { ...n.props, runs: [{ text: words }] }; n.children?.forEach(setText) })(user)
    return user
  }

  // the thread: a column that scrolls (`overflow scroll-y`), the user's message (shadcn.message's, no avatar, the muted bubble at the end) and the reply: a trace of two closed rows, text with inline code, a list (a bullet is a character here) and a code block
  let rowSettings: Setting[] = []
  const thread = (): Node => {
    // `list-inside list-disc` with `py-1` items: the marker is a 5 px disc, as shadcn.typography draws its list
    const li = (id: string, runs: unknown[]): Node => ({ id, kind: 'box', name: 'Item', slot: {}, style: { base: { position: 'relative', padding: [4, 0, 4, 20] } }, children: [
      { id: `${id}d`, kind: 'box', name: 'Marker', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(12.5) }, width: px(5), height: px(5), radius: 999, bg: c('foreground') } } },
      para(`${id}t`, runs),
    ] })
    const user = userOf('Add a dark mode toggle to the settings page.')
    const rows = rowsKit(style)(
      [
        { t: 'row', icon: 'circle-check', title: 'Thought', open: false, content: [{ t: 'text', text: 'I need to know how themes are set up first.' }] },
        { t: 'row', icon: 'terminal', title: 'Ran rg -l ThemeProvider app', open: false, content: [{ t: 'code', lines: ['app/layout.tsx'] }] },
      ],
      { gap: 8 },
    )
    rowSettings = rows.settings.map((x) => ({ ...x, key: `reply_${x.key}`, label: `Reply, ${x.label}` }))
    const trace = renamed(rows.tree, (id) => (id === 'root' ? 'trace' : id))
    const reply: Node = {
      id: 'reply',
      kind: 'column',
      name: 'Reply',
      slot: {},
      style: { base: { width: 'fill', gap: 12, minWidth: px(0), size: 14, lineHeight: 20 / 14 } },
      children: [
        trace,
        // `overflow-hidden` as shadcn: it clips the code block's outer ring
        { id: 'markdown', kind: 'column', name: 'Text', slot: {}, style: { base: { width: 'fill', gap: 16, minWidth: px(0), overflow: 'clip' } }, children: [
          para('p1', [{ text: 'next-themes is already set up in ' }, code('app/layout.tsx'), { text: ', so the toggle only has to call ' }, code('setTheme'), { text: '.' }]),
          para('p2', [{ text: 'Changes', style: { weight: 600 } }]),
          { id: 'changes', kind: 'column', name: 'Changes', slot: {}, style: { base: { gap: 0 } }, children: [
            li('li1', [{ text: 'Added ' }, code('components/mode-toggle.tsx'), { text: ' with a Light and Dark option.' }]),
            li('li2', [{ text: 'Put ' }, code('<ModeToggle />'), { text: ' next to the Appearance heading in ' }, code('app/settings/page.tsx'), { text: '.' }]),
          ] },
          codeOf({ title: 'tsx', text: CODE.map((r) => r.text).join(''), runs: CODE }),
        ] },
      ],
    }
    return { id: 'thread', kind: 'column', name: 'Messages', slot: { grow: 1 }, style: { base: { width: 'fill', gap: 24, padding: [0, 32, 0, 32], overflow: 'scroll-y', scrollbar: 'thin', minHeight: px(0) } }, children: [user, reply] } as Node
  }
  // the docs' message pattern: the question with Copy and Edit, the unbubbled reply with its code and Copy, Good, Bad and Retry (no tooltips; the pencil and the retry arrows are shapes, core has neither)
  const exchange = (): Node => {
    const look = messageKit(style).looks!.find((l) => l.id === 'actions')!.tree as Node
    const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((k) => find(k, id)).find(Boolean))
    const template = find(look, 'a1')!
    const size = { width: px(28), height: px(28), minWidth: px(28), minHeight: px(0), padding: 0 }
    const button = (id: string, label: string, icon: string): Node => ({ ...template, id, name: label, props: { label, type: 'button', icon, iconOnly: true } as never, style: { ...template.style, base: { ...template.style!.base, ...size } } as never })
    const footer = (id: string, inset: number, justify: 'start' | 'end', children: Node[]): Node => ({ id, kind: 'row', name: 'Footer', slot: {}, style: { base: { width: 'fill', align: 'center', justify, padding: [0, inset, 0, inset] }, phone: { direction: 'row' } } as never, children })
    const user = userOf('How do I add a settings dialog? It should open from the gear icon in the header.')
    const base = button('xedit', 'Edit', 'copy')
    // a 16 px shape in the middle of a 28 px button: 5 from the padding box, 6 where the button has no border (New York)
    const at = style === 'new-york' ? 6 : 5
    const edit = shapeOver(base.style as never, 'xediticon', 'pencil', at, c('muted-foreground'))
    find(user, 'ubody')!.children!.push(footer('ufoot', 0, 'end', [button('xqcopy', 'Copy', 'copy'), { ...base, style: edit.style as never, children: [edit.shape] }]))
    find(user, 'ubody')!.style!.base!.gap = 8
    const retry = shapeOver(button('xretry', 'Retry', 'copy').style as never, 'xretryicon', 'refresh-ccw', at, c('muted-foreground'))
    const words = [['npx', 'function'], [' ', 'plain'], ['shadcn@latest', 'string'], [' ', 'plain'], ['add', 'string'], [' ', 'plain'], ['dialog', 'string']] as const
    const runs = words.map(([text, k]) => ({ text, style: { color: SHIKI[k][0] }, dark: SHIKI[k][1] }))
    const reply: Node = { id: 'reply', kind: 'column', name: 'Reply', slot: {}, style: { base: { width: 'fill', gap: 8, minWidth: px(0), size: 14, lineHeight: 20 / 14 } }, children: [
      { id: 'markdown', kind: 'column', name: 'Text', slot: {}, style: { base: { width: 'fill', gap: 16, minWidth: px(0), overflow: 'clip' } }, children: [
        para('p1', [{ text: 'Install Dialog, then open it from the gear button in ' }, code('site-header.tsx'), { text: '.' }]),
        codeOf({ title: 'bash', text: words.map((w) => w[0]).join(''), runs }),
        para('p2', [{ text: 'Wrap the button in a ' }, code('DialogTrigger'), { text: ' and put the settings form in ' }, code('DialogContent'), { text: '. Focus moves into the dialog when it opens, and ' }, { text: 'Esc', style: { weight: 600 } }, { text: ' closes it.' }]),
      ] },
      footer('rfoot', 0, 'start', [button('xcopy', 'Copy', 'copy'), button('xgood', 'Good response', 'thumbs-up'), button('xbad', 'Bad response', 'thumbs-down'), { ...button('xretry', 'Retry', 'copy'), style: retry.style as never, children: [retry.shape] }]),
    ] }
    return { id: 'root', kind: 'column', name: 'Chat', slot: {}, style: { base: { width: 'fill', minWidth: px(0), gap: 32 } }, children: [user, reply] }
  }
  const frame = (middle: Node, value: string): Node => ({ id: 'root', kind: 'column', name: 'Chat', slot: {}, style: { base: { width: 'fill', height: px(800), gap: 16 } }, children: [header, middle, formOf(value)] })
  const word_ = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  const looks = [
    { id: 'empty', name: 'Empty', tree: frame(emptyTree(), 'Add a dark mode toggle to the settings page.') },
    { id: 'thread', name: 'Thread', tree: frame(thread(), 'Make it follow the system setting by default.') },
    { id: 'exchange', name: 'Exchange', tree: exchange() },
  ]
  return {
    id: 'shadcn.ai.chat',
    version: 4,
    name: 'Chat',
    category: 'content',
    guide:
      'A chat frame, 800 px tall: header with reset button, thread, message form with add-context menu and send button. Looks: empty, thread (scrolls, newest last), exchange (no frame: a question, a reply with code, their icon buttons; no tooltips). Sends nothing as inserted (every button is type button): connect the form as the login screens are. The thread does not follow a growing reply. Set limits.css to 32000 in culm.json.',
    looks,
    settings: [
      word_('title', 'Title', 'title.props.runs'),
      word_('subtitle', 'Subtitle', 'subtitle.props.runs'),
      word_('resetName', 'Reset button name', 'reset.props.label'),
      word_('tooltip', 'Reset tooltip', 'tiptext.props.runs'),
      word_('emptyTitle', 'Empty: title', 'etitle.props.runs'),
      word_('emptyDescription', 'Empty: description', 'edescription.props.runs'),
      word_('message', 'Message text', 'message.props.value'),
      word_('placeholder', 'Placeholder', 'message.props.placeholder'),
      word_('contextName', 'Add context button name', 'context.props.label'),
      word_('sendName', 'Send button name', 'send.props.label'),
      word_('userMessage', 'Thread: your message', 'ucontent.props.runs'),
      ...rowSettings,
      word_('reply1', 'Thread: first paragraph', 'p1.props.runs'),
      word_('replyHeading', 'Thread: heading', 'p2.props.runs'),
      word_('replyItem1', 'Thread: first bullet', 'li1t.props.runs'),
      word_('replyItem2', 'Thread: second bullet', 'li2t.props.runs'),
      word_('codeTitle', 'Thread: code title', 'klabel.props.runs'),
      word_('code', 'Thread: code', 'kcode1.props.runs'),
      word_('codeNumber', 'Thread: code line number', 'knum1.props.runs'),
      word_('copyName', 'Thread: copy button name', 'kcopy.props.label'),
      ...[['xqcopy', 'question: copy'], ['xedit', 'question: edit'], ['xcopy', 'reply: copy'], ['xgood', 'reply: good response'], ['xbad', 'reply: bad response'], ['xretry', 'reply: retry']].map(([id, what]) => word_(`${id}Name`, `Exchange ${what} button name`, `${id}.props.label`)),
      ...ADD.flatMap((r): Setting[] => (r.t === 'item' ? [word_(`context_${m.id('', r.text)}`, `Add context menu: ${r.text}`, `${m.id('t', r.text)}.props.label`)] : [])),
    ],
  }
}
export const chatBlock: BlockDef = chatKit('new-york')
