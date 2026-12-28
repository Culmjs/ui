import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { bubbleValues } from '../styles/bubble.ts'
import { cardValues } from '../styles/card.ts'
import { buttonKit } from './button.ts'
import { LUCIDE, iconShape } from './icon-shape.ts'
import { lucideShape } from './lucide.ts'
import { markerKit } from './marker.ts'
import type { Decl } from './popup.ts'

// shadcn.message-scroller: message-scroller.tsx at c666d3cf and the eleven previews of its docs page (their words and the card sizes read from the live page, 2026-12-28).
// A card with a header, a transcript in a scrolling box and a footer. The kit's module (islands/message-scroller.ts) does the scrolling; without it the transcript scrolls from its top.
// The previews that start empty (demo, anchoring, streaming, animation) are driven by a live source on shadcn's page: they are drawn in their first state.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

type Msg = { u?: string; a?: string; name?: string; mark?: string }
const STREAM = [
  "I'm building a chat for our app and the scroll behavior is driving me nuts. Every time the AI streams a reply, the whole thread jumps around.",
  "That's the classic streaming scroll problem. Wrap your message list in `MessageScroller` and turn on `autoScroll` — the viewport pins to the bottom as tokens arrive, so users always see the latest text land in place.\nThe important part: it only auto-scrolls while the reader is already at the bottom. The moment they scroll up to read something earlier, auto-scroll backs off and their position is preserved. You get smooth streaming without fighting the user's intent.",
]
const INVITE: Msg[] = [
  { u: "We're seeing activation dip after workspace creation. Can you help me find the likely step?" },
  { a: 'The sharpest drop is between creating the workspace and inviting the first teammate.\nWorkspace creation is still healthy, but the invite step is where users pause. That suggests the product is asking for collaboration before the user has enough confidence in the workspace.' },
  { u: 'What should I compare before we change the onboarding flow?' },
  { a: 'Compare three cohorts:\n1. Users who choose a template before inviting teammates.\n2. Users who start from a blank workspace.\n3. Users who skip invites and return within 24 hours.\nIf template users invite faster, the fix is probably better first-run guidance rather than a louder invite prompt.' },
  { u: 'Can you turn that into an experiment?' },
  { a: 'Yes. Create a variant that shows a short checklist after workspace creation:\n• Pick a template.\n• Add one project detail.\n• Invite a teammate when the workspace has context.\nMeasure first invite completion, 24-hour return rate, and whether teams create a second project.' },
  { u: "What's the risk if we delay the invite prompt?" },
  { a: 'The main risk is reducing team creation for accounts that already know who they want to invite.\nTo protect that path, keep the invite action visible in the header and only change the primary empty-state guidance. That gives confident teams a direct route without forcing uncertain users through the invite step too early.' },
]
const INCIDENT: Msg[] = [
  { u: 'Review the incident handoff and tell me what to read first.' },
  { a: 'Start with the summary and the impact section. The regression affected the upload queue, but the recovery path completed for every queued job.' },
  { u: 'What was the customer impact?' },
  { a: 'Impact was limited to delayed processing.\nNo records were dropped, and the reconciliation worker confirmed each retry batch. Support saw confusion from two customers, but there were no checkout or billing errors.' },
  { u: 'What actions are open?' },
  { a: 'Keep the retry window enabled until the next deploy, then add a queue-depth alert as the long-term fix.\nThe alert should fire on sustained queue growth, not a single short spike.' },
  { u: 'Give me the follow-up checklist.' },
  { a: 'After that, compare the queue recovery graph with the deploy timeline so the handoff shows exactly when processing returned to baseline. That makes it easier for support and engineering to answer the same customer questions without re-reading the whole incident thread.\nI would also add a short owner note beside each follow-up item. The checklist is small, but ownership keeps the retry-window decision, alert tuning, and support macro from drifting into separate follow-up conversations.\nKeep the retry window enabled until the next deploy, then add a queue-depth alert as the long-term fix.\nThe alert should fire on sustained queue growth, not a single short spike.' },
]
const CHECKPOINT = 'The scrollable hook updates as the viewport moves.\nWhen the reader is at the first message, the footer should only point them down. Once they move into the middle of the transcript, it should explain that both directions are available.\nAt the latest message, the footer should switch again and only point them back up.'
const CHECKS: Msg[] = [1, 3, 5, 7, 9, 11].flatMap((n): Msg[] => [{ u: `Review scroll checkpoint ${n}.` }, { a: `Checkpoint ${n + 1} is synced. ${CHECKPOINT}` }])

type Footer =
  | { t: 'none' }
  | { t: 'compose'; words: string; muted?: boolean; extra?: string }
  | { t: 'controls'; choices: string[]; send?: string; position?: boolean }
  | { t: 'button'; label: string; note?: string }
  | { t: 'status'; words: string }
type Spec = {
  name: string
  title: string
  desc: string
  width?: number
  /** the header's icon button, or its labelled one */
  action?: 'reload' | string
  items?: Msg[]
  empty?: [string, string]
  footer: Footer
  /** the line under the card */
  caption?: string
}
const SPECS: Record<string, Spec> = {
  demo: { name: 'Demo', title: 'New Chat', desc: 'How can I help you today?', action: 'reload', empty: ['Morning, shadcn!', 'What are we working on today? Press send to start a new conversation'], footer: { t: 'compose', words: STREAM[0] }, caption: 'Demo is read only. Press send to send messages.' },
  anchoring: { name: 'Anchoring turns', title: 'Anchoring Turns', desc: 'Choose which role settles near the top edge.', action: 'reload', empty: ['No anchored messages yet', 'Send the first message to see the selected role anchor.'], footer: { t: 'controls', choices: ['User', 'Assistant'], send: 'Send Message' }, caption: 'Toggle the anchor role, then send messages to compare where turns settle.' },
  'group-chat': {
    name: 'Group chat', title: 'Group Chat', desc: 'A group chat with several participants and an assistant. The Marker is marked as a turn.', action: 'reload',
    items: [{ u: '@mary, the astrophage line keeps matching Venus energy output. Can you check my math?' }, { a: 'Yes. Confirmed. The curve points to a microorganism harvesting stellar energy and breeding near carbon dioxide. If @rocky agrees, this is the clue we need.', name: 'Mary (Agent)' }, { u: 'ping @rocky' }],
    footer: { t: 'button', label: 'Add Rocky', note: 'This will create a marker and make it the anchor' }, caption: 'When a user joins, a marker is created. scrollAnchor on the marker marks it as the next turn',
  },
  'previous-context': { name: 'Previous context', title: 'Keeping Context Visible', desc: 'New turns keep part of the previous reply in view.', action: 'reload', items: [{ u: STREAM[0] }, { a: STREAM[1] }], footer: { t: 'compose', words: 'Okay, but when someone sends a new message the view still feels jarring — like the whole conversation reloads from the top.', extra: '64px' }, caption: 'Adjust the slider and send. Observe the previous message peak' },
  streaming: { name: 'Streaming', title: 'Streaming Messages', desc: 'Auto-scroll follows the live edge of the conversation.', action: 'reload', empty: ['Ready to Stream', 'Press send to stream a scripted launch summary.'], footer: { t: 'compose', words: STREAM[0] }, caption: 'Streaming is simulated. `autoScroll` is enabled.' },
  'opening-position': {
    name: 'Opening position', title: 'Opening Position', desc: 'Choose where a saved transcript opens.',
    items: [{ u: 'This is the first message the user sent in the conversation.' }, { a: 'Workspace creation rose 8%, but first invite completion only rose 2%.' }, { u: 'This is the last message the user sent in the conversation.' }, { a: 'Start with the invite step. Teams are creating workspaces but waiting to add collaborators.\nRecommended follow-up:\n1. Compare invite drop-off by account size.\n2. Check whether users who skip invites still return within 24 hours.\n3. Review the empty-state copy on the first project screen.\n4. Segment activation by template, since template users may not need invites right away.\nIf that pattern holds, the next experiment should make collaboration useful earlier instead of prompting for invites harder.' }],
    footer: { t: 'controls', choices: ['start', 'end', 'last-anchor'], position: true }, caption: 'Toggle the defaultScrollPosition to see where the transcript starts when you open the thread',
  },
  'load-history': {
    name: 'Load history', title: 'Load History', desc: 'Prepended messages keep your place.', width: 321, action: 'reload',
    items: [{ a: 'Only the export queue worker changed. The deploy moved large CSV jobs onto the shared retry policy, which made each failed attempt hold a worker slot longer than before.\nThe app deploy did not include checkout, pricing, or billing API changes.' }, { u: 'Do we need to roll back?' }, { a: 'Not yet. Queue depth is recovering after we reduced retry concurrency, and the oldest pending job is now under five minutes old.\nKeep rollback ready if the queue starts climbing again, but the current trend points toward recovery.' }, { u: 'Keep watching for customer-visible issues.' }, { a: 'I will watch the queue and support tags for another 15 minutes. I am tracking export failures, delayed download requests, and any support thread that mentions missing reports.\nIf those stay quiet through the next batch window, we can close this as an internal degradation.' }, { mark: 'End of Conversation' }],
    footer: { t: 'button', label: 'Load History', note: 'Restore earlier messages while keeping your place.' }, caption: 'Click Load History to load the entire conversation',
  },
  animation: { name: 'Animation', title: 'Animation', desc: 'Choose how user messages are animated when they are added to the conversation.', action: 'reload', empty: ['No Messages Yet', 'Click the button below to send the first message.'], footer: { t: 'controls', choices: ['Fade'], send: 'Send Message' }, caption: 'Select an animation then click send to see it in action.' },
  commands: { name: 'Commands', title: 'Commands', desc: 'Drive the transcript from outside.', width: 337, action: 'Jump to...', items: INVITE, footer: { t: 'none' }, caption: 'Use the controls to jump to any message in the conversation.' },
  visibility: { name: 'Visibility', title: 'Transcript Outline', desc: 'Track the current anchored turn.', width: 345, items: INCIDENT, footer: { t: 'none' }, caption: 'Open the outline to jump between anchored turns as you read.' },
  scrollable: { name: 'Scroll status', title: 'Scroll Status', desc: 'Where the reader can go scroll to based on current scroll position.', items: CHECKS, footer: { t: 'status', words: 'You are at the top. You can only scroll down.' }, caption: 'Scroll the transcript to see the footer update.' },
}

const text = (id: string, name: string, words: string, base: Decl = {}, level: 'p' | 'h3' | 'span' = 'p'): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })
const col = (id: string, name: string, base: Decl, children: Node[]): Node => ({ id, kind: 'column', name, slot: {}, style: { base }, children })
const row = (id: string, name: string, base: Decl, children: Node[]): Node => ({ id, kind: 'row', name, slot: {}, style: { base, phone: { direction: 'row' } } as never, children })

/** shadcn.message-scroller in a style. */
export function messageScrollerKit(style: StyleName): BlockDef {
  const v = cardValues[style]
  const b = bubbleValues[style]
  const { styleOf } = buttonKit(style)
  const marker = markerKit(style).looks!.find((l) => l.id === 'separator')!.tree
  const small: Decl = { size: 14, lineHeight: 20 / 14 }
  const tiny: Decl = { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), textAlign: 'center' }
  const line = { width: 1, color: c('border') }

  const message = (m: Msg, n: number): Node => {
    if (m.mark) {
      const walk = (x: Node): Node => ({ ...x, id: `m${n}${x.id}`, ...(x.props && 'runs' in x.props ? { props: { ...x.props, runs: [{ text: m.mark! }] } } : {}), children: x.children?.map(walk) })
      return walk(structuredClone(marker) as Node)
    }
    const paragraphs = (m.u ?? m.a!).split('\n').map((words, i) => text(`m${n}p${i + 1}`, 'Text', words, { size: 14, lineHeight: 1.625 }))
    const bubble = col(`m${n}${m.u ? 'u' : 'a'}`, m.u ? 'User message' : 'Assistant message', m.u ? { gap: 8, width: 'fit', maxWidth: pct(80), minWidth: px(0), radius: b.radius, padding: [b.padY, 12, b.padY, 12], bg: c('muted') } : { gap: 8, minWidth: px(0), padding: [b.padY, 0, b.padY, 0] }, paragraphs)
    bubble.slot = { align: m.u ? 'end' : 'start' }
    return col(`m${n}`, `Message ${n}`, { gap: 10, minWidth: px(0) }, [...(m.name ? [text(`m${n}h`, 'Name', m.name, { size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground') })] : []), bubble])
  }

  /** An icon button, `side` px square, round; `name` is what a screen reader reads. */
  const iconButton = (id: string, name: string, icon: keyof typeof LUCIDE, side: number, variant: 'outline' | 'ghost' | 'default' = 'outline'): Node => {
    const s = styleOf(variant, 'icon-sm')
    const at = (side - (variant === 'outline' ? 2 : 0) - 16) / 2
    return { id, kind: 'button', name, slot: {}, props: { label: '' }, style: { ...s, base: { ...s.base, width: px(side), height: px(side), radius: 999, position: 'relative' } } as never, children: [{ ...iconShape(`${id}i`, icon, at, at), props: { ...iconShape(`${id}i`, icon, at, at).props, label: name } as never }] }
  }
  /** One of opening-position's three tabs: a button that sets the state the three are drawn by; the module scrolls. */
  const position = (i: number, words: string): Node => {
    const s = styleOf('ghost', 'sm')
    return { id: `pos${i}`, kind: 'button', name: words, slot: {}, props: { label: words }, on: [{ on: 'click', do: { set: 'pos', to: words } }], style: { ...s, base: { ...s.base, radius: 999, color: c('muted-foreground') }, when: [{ state: 'pos', is: words, decl: { bg: c('background'), color: c('foreground') } }] } as never }
  }
  const plus = (): Node => {
    const n = iconButton('plus', 'Add', 'arrow-up', 32)
    return { ...n, children: [lucideShape('plusi', 'plus', 7, 7, 16, 'Add')] }
  }
  const button = (id: string, label: string, variant: 'outline' | 'secondary', base: Decl = {}): Node => {
    const s = styleOf(variant)
    return { id, kind: 'button', name: label, slot: {}, props: { label }, style: { ...s, base: { ...s.base, radius: 999, ...base } } as never }
  }

  const footer = (f: Footer, rule: boolean): Node[] => {
    switch (f.t) {
      case 'none':
        return []
      case 'status':
        return [col('foot', 'Footer', { borderTop: line, padding: [v.pad, v.pad, 0, v.pad] }, [text('status', 'Status', f.words, tiny)])]
      case 'button':
        return [col('foot', 'Footer', { borderTop: line, padding: [v.pad, v.pad, 0, v.pad], gap: 8 }, [button('act', f.label, 'secondary', { width: 'fill' }), ...(f.note ? [text('note', 'Note', f.note, tiny)] : [])])]
      case 'controls':
        return [
          row('foot', 'Footer', { ...(rule ? { borderTop: line, padding: [v.pad, v.pad, 0, v.pad] } : { padding: [0, v.pad, 0, v.pad] }), gap: 8, justify: f.send ? 'between' : 'center', align: 'center' }, [
            row('choices', 'Choices', { gap: 4, bg: c('muted'), radius: 999, padding: 4, width: 'fit', align: 'center' }, f.choices.map((words, i) =>
              f.position
                ? position(i + 1, words)
                : text(`choice${i + 1}`, 'Choice', words, { ...small, weight: 500, padding: [2, 10, 2, 10], radius: 999, ...(i === 0 ? { bg: c('background') } : { color: c('muted-foreground') }) }),
            )),
            ...(f.send ? [button('send', f.send, 'secondary')] : []),
          ]),
        ]
      case 'compose':
        return [
          col('foot', 'Footer', { padding: [0, v.pad, 0, v.pad] }, [
            col('compose', 'Composer', { border: { width: 1, color: c('input') }, radius: v.radius, padding: 10, gap: 8 }, [
              text('draft', 'Draft', f.words, { ...small, ...(f.muted ? { color: c('muted-foreground') } : {}) }),
              row('tools', 'Tools', { justify: 'between', align: 'center', gap: 8 }, [plus(), ...(f.extra ? [text('extra', 'Value', f.extra, { ...small, color: c('muted-foreground') })] : []), iconButton('send', 'Send', 'arrow-up', 32, 'default')]),
            ]),
          ]),
        ]
    }
  }

  const tree = (s: Spec): Node => {
    const action: Node[] = !s.action ? [] : s.action === 'reload' ? [iconButton('reload', 'Restart', 'rotate-cw', 32)] : [button('jump', s.action, 'outline', { minHeight: px(32), height: px(32) })]
    const body: Node = s.empty
      ? { ...col('body', 'Empty transcript', { justify: 'center', align: 'center', gap: 8, padding: [24, 24, 24, 24], minHeight: px(0) }, [
          row('emptyicon', 'Icon', { width: px(32), height: px(32), radius: 8, bg: c('muted'), justify: 'center', align: 'center' }, [{ id: 'emptyi', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'message-circle' }, style: { base: { size: 16, width: px(16) } } }]),
          text('emptyt', 'Empty title', s.empty[0], { size: 14, lineHeight: 20 / 14, weight: 500, textAlign: 'center' }),
          text('emptyd', 'Empty words', s.empty[1], { size: 14, lineHeight: 1.625, color: c('muted-foreground'), textAlign: 'center' }),
        ]), slot: { grow: 1 } }
      : {
          ...col('body', 'Transcript', { borderTop: line, overflow: 'scroll-y', scrollbar: 'thin', minHeight: px(0), gap: 32, padding: [20, 20, 20, 20] }, s.items!.map((m, i) => message(m, i + 1))),
          slot: { grow: 1 },
        }
    // the jump button is the script's to show: it lies over the transcript's end
    const latest: Node = { ...iconButton('latest', 'Scroll to end', 'arrow-up', 28), name: 'Scroll to end', children: [lucideShape('latesti', 'arrow-down', 5, 5, 16, 'Scroll to end')] }
    latest.style!.base = { ...latest.style!.base, hidden: true, position: 'absolute', inset: { bottom: px(16), left: pct(50) }, margin: [0, 0, 0, -14], bg: c('background') } as never
    const ring = v.edge === 'ring' ? ringOf(v.ring as 'card-ring') : undefined
    const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(v.shadow ? [{ style: 'shadcn-shadow-sm' }] : [])]
    const card = col('card', 'Card', {
      height: px(560),
      padding: [v.pad, 0, v.pad, 0],
      gap: 0,
      radius: v.radius,
      overflow: 'clip',
      bg: c('card'),
      color: c('card-foreground'),
      ...(ring ? { shadow: ringShadow(ring.light) } : { border: line, shadow: [{ style: 'shadcn-shadow-sm' }] }),
    } as Decl, [
      row('head', 'Header', { justify: 'between', align: 'start', gap: 8, padding: [0, v.pad, v.pad, v.pad] }, [
        { ...col('heading', 'Heading', { gap: v.headGap, minWidth: px(0) }, [text('title', 'Title', s.title, { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight }, 'h3'), text('desc', 'Description', s.desc, { ...small, color: c('muted-foreground') })]), slot: { grow: 1 } },
        ...action,
      ]),
      ...(s.empty ? [body] : [{ ...col('viewport', 'Viewport', { position: 'relative', minHeight: px(0) }, [body, latest]), slot: { grow: 1 } } as Node]),
      ...footer(s.footer, !s.empty),
    ])
    if (ring?.dark) card.style!.dark = { shadow: ringShadow(ring.dark) } as never
    const root = col('root', 'Message scroller', { width: px(s.width ?? 384), maxWidth: pct(100), gap: 16, align: 'stretch' }, [card, ...(s.caption ? [text('caption', 'Caption', s.caption, tiny)] : [])])
    if (!s.items) return root
    if (s.footer.t === 'controls' && s.footer.position) root.state = [{ name: 'pos', values: s.footer.choices, initial: 'last-anchor' }]
    return { id: 'root', kind: 'island', name: 'Message scroller', slot: {}, props: { island: 'shadcn-message-scroller' }, style: { base: {} }, children: [{ ...root, id: 'wrap' }] }
  }

  const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.message-scroller',
    version: 1,
    name: 'Message scroller',
    category: 'content',
    guide:
      'A chat card with a scrolling transcript, one look for each shadcn example. Edit message text on its own nodes (m1p1, m2p1). The kit\'s script opens at the newest message, follows new text at the end, keeps the place when history goes above and shows the jump button. Messages are static: the header and footer buttons do nothing; demo, anchoring, streaming and animation start empty. Settings: title, description, caption. Site only.',
    looks: Object.entries(SPECS).map(([id, s]) => ({ id, name: s.name, tree: tree(s) })),
    settings: [set('title', 'Title', 'title.props.runs'), set('description', 'Description', 'desc.props.runs'), set('caption', 'Line under the card', 'caption.props.runs')],
  }
}

export const messageScrollerBlock: BlockDef = messageScrollerKit('new-york')
