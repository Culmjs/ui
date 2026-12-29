import type { BlockDef, Color, Node, Setting } from '@culmjs/core'
import { alpha, c, ringOf, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { bubbleValues } from '../styles/bubble.ts'
import { cardValues } from '../styles/card.ts'
import { emptyValues } from '../styles/empty.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import { tabsValues } from '../styles/tabs.ts'
import { buttonKit } from './button.ts'
import { capsules, LUCIDE, paint } from './icon-shape.ts'
import { lucideShape as lucideIcon } from './ai.ts'
import { LUCIDE_SVG, lucideShape, toPath } from './lucide.ts'
import { markerKit } from './marker.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { anchoredPlace } from './popup.ts'
import type { Decl } from './popup.ts'

// shadcn.message-scroller: message-scroller.tsx at c666d3cf and the eleven previews of its docs page (their words and the card sizes read from the live page, 2026-12-28).
// A card with a header, a transcript in a scrolling box and a footer. The conversation each preview replays is written in the block, hidden: the kit's module (islands/message-scroller.ts)
// shows the next of it on a press, streams a reply, scrolls, and starts over. Without the module the transcript is what it starts with, scrolling from its top.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

type Msg = { u?: string; a?: string; name?: string; mark?: string; tinted?: boolean }
/** The replay's kind, read by the module from a hidden node: a reply follows its question (`turns`), and the view follows it (`stream`); one message a press, the chosen role anchored (`anchor`); one a press, anchored (`marker`); all of `older` at once (`history`). */
type Mode = 'turns' | 'stream' | 'anchor' | 'marker' | 'history'
const STREAM = [
  "I'm building a chat for our app and the scroll behavior is driving me nuts. Every time the AI streams a reply, the whole thread jumps around.",
  "That's the classic streaming scroll problem. Wrap your message list in `MessageScroller` and turn on `autoScroll` — the viewport pins to the bottom as tokens arrive, so users always see the latest text land in place.\nThe important part: it only auto-scrolls while the reader is already at the bottom. The moment they scroll up to read something earlier, auto-scroll backs off and their position is preserved. You get smooth streaming without fighting the user's intent.",
]
const CHAT: Msg[] = [
  { u: STREAM[0] },
  { a: STREAM[1] },
  { u: 'Okay, but when someone sends a new message the view still feels jarring — like the whole conversation reloads from the top.' },
  { a: "MessageScrollerItem fixes that with turn anchoring. Set `scrollAnchor` on the turn that should settle near the top instead of blindly snapping to the document bottom.\nIt also leaves a small peek of the previous exchange visible above the anchor, so context isn't lost. The reply starts in view without that disorienting jump you get from a plain overflow container." },
  { u: "And if they've scrolled up to re-read an older answer? I don't want to yank them back down." },
  { a: "You won't. Auto-scroll only runs when the viewport is already pinned to the bottom, so scrolling up is a deliberate opt-out — their place in the thread stays put even as new tokens keep arriving below.\nWhen there is content they haven't seen yet, `MessageScrollerButton` appears at the bottom of the viewport. One tap jumps them back to the newest message and re-engages auto-scroll. Same pattern as Slack or iMessage: quiet when you're caught up, helpful when you're not." },
  { u: 'Last one — does this work with assistive tech?' },
  { a: '`MessageScrollerContent` sets `role="log"` and `aria-relevant="additions"` by default, so screen readers announce new messages as they stream in.\nThe scroll button is a real `<button>` with an sr-only label, and it\'s removed from the tab order when you\'re already at the bottom — no ghost focus stops.' },
]
const ANCHORS: Msg[] = [
  { u: 'Can you show me how anchoring behaves when a new prompt starts the turn?' },
  { a: 'Append the user prompt first, then append the assistant response. With User selected, the prompt settles near the top and the assistant response fills in below it.' },
  { u: 'What changes when assistant messages are the anchor?' },
  { a: 'Now each assistant response is the item `MessageScroller` keeps in view. This is useful when the reply is the moment you want readers to land on after each turn.' },
  { u: 'Can I switch roles and keep adding turns?' },
  { a: 'Yes. The next appended message with the selected role becomes the anchor, so you can compare user and assistant anchoring without resetting the demo.' },
]
const ANIMATED: Msg[] = [
  { u: 'Can user messages pop in like iMessage without breaking anchoring?' },
  { a: 'Yes. Animate the user row with transform and opacity, and let the assistant response stream normally below it.\nThat keeps the row measurement predictable while still giving the newly sent bubble a more tactile entrance.' },
  { u: 'What makes the animation feel more like iMessage?' },
  { a: 'Use a quick spring from the trailing edge: a little scale, a small upward move, and no layout animation.\nThe bubble feels tactile, but the measured row stays predictable, so anchoring and auto-scroll do not have to fight a changing layout.' },
  { u: 'Can I switch between presets while testing the same thread?' },
  { a: 'Yes. Keep the conversation in place while you change the preset, then send the next message to compare the new entrance against the same context.\nThat makes it easier to judge the difference between a subtle fade, a snappy pop, and a more dramatic 3D tilt without rebuilding the scenario each time.' },
]
const EARLIER: Msg[] = [
  { u: 'Can you summarize the incident channel?' },
  { a: 'The first alert was a delayed export job. It started backing up around 09:42 UTC and triggered the warning once the retry queue crossed the threshold.\nNo customer-facing checkout paths were affected, but exports for larger workspaces were running about 12 minutes behind.' },
  { u: 'Was checkout affected?' },
  { a: 'No checkout errors were reported. Payment authorization, order creation, and confirmation emails stayed inside their normal latency bands.\nThe only elevated metric was export queue depth, which maps to analytics downloads instead of checkout.' },
  { u: 'What changed in the last deploy?' },
]
// filled outlines of lucide's round-capped strokes; rotate-cw's arc stays a stroke (gap shape-stroke-caps)
const ICONS = {
  'arrow-up': LUCIDE['arrow-up'].d,
  'rotate-cw': LUCIDE['rotate-cw'].d,
  'arrow-down': capsules([[[12, 5], [12, 19]], [[19, 12], [12, 19], [5, 12]]], 2),
  plus: capsules([[[5, 12], [19, 12]], [[12, 5], [12, 19]]], 2),
}
const PLUS: [string, string][] = [
  [LUCIDE.paperclip.d, 'Add Photos & Files'],
  // lucide's image: its frame, sun and hill
  ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0M21 15l-3.086-3.086a2 2 0 0 0-2.828 0L6 21', 'Create Image'],
  [LUCIDE.telescope.d, 'Deep Research'],
  [toPath(LUCIDE_SVG.globe), 'Web Search'],
]
const STATUS = ['You are at the top. You can only scroll down.', 'You are at the bottom. You can only scroll up.', 'You can scroll both ways.']
const PRESETS = ['Fade', 'Slide Up', 'Slide Side', 'Pop', 'Spring Bounce', 'Blur Fade', 'Scale Fade']
const INVITE: Msg[] = [
  { u: "We're seeing activation dip after workspace creation. Can you help me find the likely step?" },
  { a: 'The sharpest drop is between creating the workspace and inviting the first teammate.\nWorkspace creation is still healthy, but the invite step is where users pause. That suggests the product is asking for collaboration before the user has enough confidence in the workspace.' },
  { u: 'What should I compare before we change the onboarding flow?' },
  { a: 'Compare three cohorts:\n1. Users who choose a template before inviting teammates.\n2. Users who start from a blank workspace.\n3. Users who skip invites and return within 24 hours.\nIf template users invite faster, the fix is probably better first-run guidance rather than a louder invite prompt.' },
  { u: 'Can you turn that into an experiment?' },
  { a: 'Yes. Create a variant that shows a short checklist after workspace creation:\n- Pick a template.\n- Add one project detail.\n- Invite a teammate when the workspace has context.\nMeasure first invite completion, 24-hour return rate, and whether teams create a second project.' },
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
  /** Restart is drawn off: the replay's waits until there is something to restart (always for the others than `turns`) */
  restartOff?: boolean
  /** the header's icon button, or its labelled one */
  action?: 'reload' | string
  items?: Msg[]
  empty?: [string, string]
  mode?: Mode
  /** hidden after the items, and before them */
  queue?: Msg[]
  older?: Msg[]
  /** what the draft says, or the footer's button and note, once the queue is played */
  done?: string[]
  footer: Footer
  /** the line under the card */
  caption?: string
  captionStyle?: Decl
}
const SPECS: Record<string, Spec> = {
  demo: { name: 'Demo', mode: 'turns', items: [], queue: CHAT, done: ['No messages queued. Reset the conversation.'], title: 'New Chat', desc: 'How can I help you today?', action: 'reload', empty: ['Morning, shadcn!', 'What are we working on today? Press send to start a new conversation'], footer: { t: 'compose', words: STREAM[0] }, caption: 'Demo is read only. Press send to send messages.' },
  anchoring: { name: 'Anchoring turns', mode: 'anchor', items: [], queue: ANCHORS, title: 'Anchoring Turns', desc: 'Choose which role settles near the top edge.', action: 'reload', empty: ['No anchored messages yet', 'Send the first message to see the selected role anchor.'], footer: { t: 'controls', choices: ['User', 'Assistant'], send: 'Send Message' }, caption: 'Toggle the anchor role, then send messages to compare where turns settle.', captionStyle: { maxWidth: px(320), padding: [0, 2, 0, 2], place: 'center' } },
  'group-chat': {
    name: 'Group chat', mode: 'marker', title: 'Group Chat', desc: 'A group chat with several participants and an assistant. The Marker is marked as a turn.', action: 'reload',
    items: [{ u: '@mary, the astrophage line keeps matching Venus energy output. Can you check my math?' }, { a: 'Yes. Confirmed. The curve points to a microorganism harvesting stellar energy and breeding near carbon dioxide. If @rocky agrees, this is the clue we need.', name: 'Mary (Agent)' }, { u: 'ping @rocky' }],
    queue: [{ mark: 'Rocky has joined the chat' }, { a: 'Amaze. Astrophage eats light, makes heat, goes to carbon dioxide. Rocky has fuel model. Grace is smart.', name: 'Rocky', tinted: true }], done: ['Send Message as Rocky', "Now send Rocky's reply into the conversation"],
    footer: { t: 'button', label: 'Add Rocky', note: 'This will create a marker and make it the anchor' }, caption: 'When a user joins, a marker is created. scrollAnchor on the marker marks it as the next turn', captionStyle: { balance: true, padding: [0, 2, 0, 2] },
  },
  'previous-context': { name: 'Previous context', mode: 'turns', queue: CHAT.slice(2), done: ['No messages queued. Reset the conversation.'], title: 'Keeping Context Visible', desc: 'New turns keep part of the previous reply in view.', action: 'reload', items: [{ u: STREAM[0] }, { a: STREAM[1] }], footer: { t: 'compose', words: 'Okay, but when someone sends a new message the view still feels jarring — like the whole conversation reloads from the top.', extra: '64px' }, caption: 'Adjust the slider and send. Observe the previous message peak' },
  streaming: { name: 'Streaming', mode: 'stream', items: [], queue: CHAT, done: ['No messages queued. Reset the stream.'], title: 'Streaming Messages', desc: 'Auto-scroll follows the live edge of the conversation.', action: 'reload', empty: ['Ready to Stream', 'Press send to stream a scripted launch summary.'], footer: { t: 'compose', words: STREAM[0] }, caption: 'Streaming is simulated. `autoScroll` is enabled.' },
  'opening-position': {
    name: 'Opening position', title: 'Opening Position', desc: 'Choose where a saved transcript opens.',
    items: [{ u: 'This is the first message the user sent in the conversation.' }, { a: 'Workspace creation rose 8%, but first invite completion only rose 2%.' }, { u: 'This is the last message the user sent in the conversation.' }, { a: 'Start with the invite step. Teams are creating workspaces but waiting to add collaborators.\nRecommended follow-up:\n1. Compare invite drop-off by account size.\n2. Check whether users who skip invites still return within 24 hours.\n3. Review the empty-state copy on the first project screen.\n4. Segment activation by template, since template users may not need invites right away.\nIf that pattern holds, the next experiment should make collaboration useful earlier instead of prompting for invites harder.' }],
    footer: { t: 'controls', choices: ['start', 'end', 'last-anchor'], position: true }, caption: 'Toggle the defaultScrollPosition to see where the transcript starts when you open the thread',
  },
  'load-history': {
    name: 'Load history', mode: 'history', older: EARLIER, done: ['History Loaded'], title: 'Load History', desc: 'Prepended messages keep your place.', action: 'reload',
    items: [{ a: 'Only the export queue worker changed. The deploy moved large CSV jobs onto the shared retry policy, which made each failed attempt hold a worker slot longer than before.\nThe app deploy did not include checkout, pricing, or billing API changes.' }, { u: 'Do we need to roll back?' }, { a: 'Not yet. Queue depth is recovering after we reduced retry concurrency, and the oldest pending job is now under five minutes old.\nKeep rollback ready if the queue starts climbing again, but the current trend points toward recovery.' }, { u: 'Keep watching for customer-visible issues.' }, { a: 'I will watch the queue and support tags for another 15 minutes. I am tracking export failures, delayed download requests, and any support thread that mentions missing reports.\nIf those stay quiet through the next batch window, we can close this as an internal degradation.' }, { mark: 'End of Conversation' }],
    footer: { t: 'button', label: 'Load History', note: 'Restore earlier messages while keeping your place.' }, caption: 'Click Load History to load the entire conversation',
  },
  animation: { name: 'Animation', mode: 'turns', restartOff: true, items: [], queue: ANIMATED, title: 'Animation', desc: 'Choose how user messages are animated when they are added to the conversation.', action: 'reload', empty: ['No Messages Yet', 'Click the button below to send the first message.'], footer: { t: 'controls', choices: [], send: 'Send Message' }, caption: 'Select an animation then click send to see it in action.' },
  commands: { name: 'Commands', title: 'Commands', desc: 'Drive the transcript from outside.', action: 'Jump to...', items: INVITE, footer: { t: 'none' }, caption: 'Use the controls to jump to any message in the conversation.' },
  visibility: { name: 'Visibility', title: 'Transcript Outline', desc: 'Track the current anchored turn.', items: INCIDENT, footer: { t: 'none' }, caption: 'Open the outline to jump between anchored turns as you read.' },
  scrollable: { name: 'Scroll status', title: 'Scroll Status', desc: 'Where the reader can go scroll to based on current scroll position.', items: CHECKS, footer: { t: 'status', words: STATUS[0] }, caption: 'Scroll the transcript to see the footer update.' },
}

const text = (id: string, name: string, words: string, base: Decl = {}, level: 'p' | 'h3' | 'span' = 'p'): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })
const col = (id: string, name: string, base: Decl, children: Node[]): Node => ({ id, kind: 'column', name, slot: {}, style: { base }, children })
const row = (id: string, name: string, base: Decl, children: Node[]): Node => ({ id, kind: 'row', name, slot: {}, style: { base, phone: { direction: 'row' } } as never, children })

/** shadcn.message-scroller in a style. */
export function messageScrollerKit(style: StyleName): BlockDef {
  const v = cardValues[style]
  const b = bubbleValues[style]
  const e = emptyValues[style]
  const g = inputGroupValues[style]
  const t = tabsValues[style]
  const { styleOf } = buttonKit(style)
  const menu = menuParts(style)
  const marker = markerKit(style).looks!.find((l) => l.id === 'separator')!.tree
  const small: Decl = { size: 14, lineHeight: 20 / 14 }
  const tiny: Decl = { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), textAlign: 'center' }
  const line = { width: 1, color: c('border') }

  const message = (m: Msg, n: number): Node => {
    if (m.mark) {
      const walk = (x: Node): Node => ({ ...x, id: `m${n}${x.id}`, ...(x.props && 'runs' in x.props ? { props: { ...x.props, runs: [{ text: m.mark! }] } } : {}), children: x.children?.map(walk) })
      return walk(structuredClone(marker) as Node)
    }
    // a list's lines stand together, as in shadcn's one paragraph: they share a column without a gap
    const paragraphs: Node[] = []
    ;(m.u ?? m.a!).split('\n').forEach((words, i) => {
      const line = text(`m${n}p${i + 1}`, 'Text', words, { size: 14, lineHeight: 1.625 })
      const last = paragraphs.at(-1)
      if (!/^(\d\.|-) /.test(words)) paragraphs.push(line)
      else if (last?.kind === 'column') last.children!.push(line)
      else paragraphs.push(col(`m${n}l${i + 1}`, 'List', { gap: 0 }, [line]))
    })
    const filled = !!(m.u || m.tinted) // the newcomer's reply is shadcn's tinted bubble
    const bubble = col(`m${n}${m.u ? 'u' : 'a'}`, m.u ? 'User message' : 'Assistant message', filled ? { gap: 8, width: 'fit', maxWidth: pct(80), minWidth: px(0), radius: b.radius, padding: [b.padY, 12, b.padY, 12], bg: c(m.tinted ? 'tinted' : 'muted'), border: { width: 1, color: TRANSPARENT } } : { gap: 8, minWidth: px(0), border: { width: 1, color: TRANSPARENT } }, paragraphs)
    bubble.slot = { align: m.u ? 'end' : 'start' }
    return col(`m${n}`, `Message ${n}`, { gap: 10, minWidth: px(0) }, [...(m.name ? [text(`m${n}h`, 'Name', m.name, { size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground'), ...(filled ? { padding: [0, 12, 0, 12] as [number, number, number, number] } : {}) })] : []), bubble])
  }

  /** An icon button, `side` px square, round; `name` is what a screen reader reads. */
  const iconButton = (id: string, name: string, icon: keyof typeof ICONS, side: number, variant: 'outline' | 'ghost' | 'default' = 'outline', round = true): Node => {
    const s = styleOf(variant, 'icon-sm')
    const at = (side - (variant === 'outline' ? 2 : 0) - 16) / 2
    const own = { ...s.base } as Record<string, unknown>
    // an icon alone needs none of the button's text rules, and the site's sheet pays for each (the looks are near core's css ceiling)
    for (const k of ['weight', 'nowrap', 'gap', 'lineHeight', 'size', 'align', 'justify']) delete own[k]
    return { id, kind: 'button', name, slot: {}, props: { label: '', type: 'button' }, style: { ...s, base: { ...own, width: px(side), height: px(side), ...(round ? { radius: 999 } : {}), position: 'relative' } } as never, children: [{ id: `${id}i`, kind: 'shape', name: 'Icon', slot: {}, placement: { mode: 'behind', x: at, y: at }, props: { geometry: { type: 'path', d: ICONS[icon], view: [24, 24] }, ...(icon === 'rotate-cw' ? paint(icon) : { fill: 'currentColor' }), label: name }, style: { base: { width: px(16), height: px(16) } } } as Node] }
  }

  const off = (n: Node, is: boolean): Node => (is ? ({ ...n, style: { ...n.style, base: { ...n.style!.base, opacity: 0.5 } } } as Node) : n)
  /** A pill of a toggle (opening-position's three tabs, anchoring's two roles): drawn twice, chosen and not, and the module shows one. A core state would cost its 3.4 KB script. */
  const pill = (id: string, words: string, chosen: boolean, tab: boolean): Node[] =>
    [false, true].map((on): Node => {
      const s = styleOf('ghost', 'sm')
      // the chosen one has a clear edge, which forced colours show; the others have none and give its 2 px to their padding
      const [top, right, bottom, left] = ([s.base?.padding ?? 0].flat() as number[]).length === 4 ? (s.base!.padding as number[]) : [0, 12, 0, 12]
      const less = s.base?.border ? 0 : 1
      const fit = { border: { width: on ? 1 : 0, color: TRANSPARENT }, padding: [top, right + (on ? -less : 1 - less), bottom, left + (on ? -less : 1 - less)] as [number, number, number, number] }
      return { id: on ? `${id}on` : id, kind: 'button', name: words, slot: tab ? { grow: 1 } : {}, props: { label: words, type: 'button' }, style: { ...s, base: { ...s.base, ...(tab ? { radius: t.tab.radius, height: px(t.list.h - 2 * t.list.pad), minHeight: px(t.list.h - 2 * t.list.pad) } : {}), // forced colours drop the fill, and a clear border shows there
 ...fit, ...(on ? { bg: c(tab ? 'background' : 'muted'), color: c('foreground') } : { color: c(tab ? 'muted-foreground' : 'foreground') }), ...(on === chosen ? {} : { hidden: true }) } } as never }
    })
  const button = (id: string, label: string, variant: 'outline' | 'secondary', base: Decl = {}, props: object = {}): Node => {
    const s = styleOf(variant)
    return { id, kind: 'button', name: label, slot: {}, props: { label, type: 'button', ...props }, style: { ...s, base: { ...s.base, ...base } } as never }
  }
  // a menu's row is one line: cut with an ellipsis where its words are the owner's turns; let run into the end padding in the two fixed menus, which are as narrow as shadcn's
  const oneLine = (n: Node, fit: (base: Decl) => Decl): Node => (n.kind === 'button' ? ({ ...n, style: { ...n.style, base: { ...n.style!.base, ...fit(n.style!.base!) } } } as Node) : { ...n, ...(n.children ? { children: n.children.map((x) => oneLine(x, fit)) } : {}) })
  // a row of the owner's turns is one line as tall as the row: a clamped line's second line would show in padding above or below it. The end padding is as the start's (the menu rows' room for a mark is not wanted)
  const turnRow = (base: Decl): Decl => {
    const [py, , , side] = base.padding as number[]
    // a menu row's words are 14 px on a 20 px line, the row's padding above and below them
    return { clampLines: 1, padding: [0, side!, 0, side!], lineHeight: (20 + 2 * py!) / 14 }
  }
  /** A button and the menu it opens: `side` of it, `end` aligned. */
  const popup = (id: string, trigger: Node, rows: MenuRow[], side: 'bottom' | 'top' | 'left', width: number, align: 'start' | 'center' | 'end' = 'end', gap = 4): Node => {
    const at = anchoredPlace(side, align, gap)
    const panel = oneLine(menu.panel(rows, at.base, at.open, true, [], { id: `${id}menu`, width, closes: true }), id === 'plus' || id === 'preset' ? () => ({ nowrap: true }) : turnRow)
    // shadcn's outline keeps its turns 4 px apart
    if (id === 'rail') panel.style!.base = { ...panel.style!.base, gap: 4 }
    return col(`${id}box`, 'Menu', { width: 'fit' }, [
      { ...trigger, props: { ...trigger.props, command: 'toggle-popover', opens: `${id}menu` } as never },
      panel,
    ])
  }
  // shadcn's icons at rest beside a control's words are muted
  const mutedStroke = (n: Node): Node => ({ ...n, props: { ...n.props, stroke: { color: c('muted-foreground'), width: 2 } } }) as Node
  const muted = (n: Node): Node => ({ ...n, style: { ...n.style, base: { ...n.style!.base, color: c('muted-foreground') } } }) as Node
  // nova's and rhea's button takes the foreground while its menu is open (`aria-expanded:text-foreground`)
  const openInk = (n: Node): Node => (style === 'new-york' ? n : ({ ...n, style: { ...n.style, expanded: { color: c('foreground') } } } as Node))
  /** shadcn's plus menu, whose rows do nothing but close it: a row's icon and words are its button's, so both mirror right to left */
  // (its button and panel stand in the tools row itself: a box around the two is a level a chat inside a section cannot spare)
  const plusMenu = (): Node[] => {
    const box = popup('plus', openInk(muted(iconButton('plus', 'Add files', 'plus', 32))), [{ t: 'item', text: PLUS[0][1] }, { t: 'sep' }, ...PLUS.slice(1).map(([, text]) => ({ t: 'item' as const, text }))], 'top', 176, 'start')
    let n = 0
    // a button holds shapes only: the icon lies 8 px from its start, and the words stand off both sides alike
    const dress = (x: Node): Node =>
      x.kind === 'button'
        ? ({ ...x, style: { ...x.style, base: { ...x.style!.base, justify: 'start', padding: [6, 32, 6, 32] } }, children: [{ id: `${x.id}i`, kind: 'shape', name: 'Icon', slot: {}, placement: { mode: 'behind', x: 8, y: 8 }, props: { geometry: { type: 'path', d: PLUS[n++][0], view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 }, label: '' }, style: { base: { width: px(16), height: px(16) } } }] } as Node)
        : { ...x, ...(x.children ? { children: x.children.map(dress) } : {}) }
    const [trigger, panel] = box.children!
    return [trigger, dress(panel)]
  }
  /** The preset menu's one check mark, in its first row: the module moves it to the chosen one (a mark in every row would cost 1 KB of css). */
  const checked = (box: Node): Node => {
    const panel = box.children![1]
    const first = panel.children![0]
    const mark: Node = { id: 'presetcheck', kind: 'icon', name: 'Chosen', slot: {}, props: { name: 'check' }, style: { base: { position: 'absolute', inset: { right: px(8), top: pct(50) }, margin: [-8, 0, 0, 0], size: 16, width: px(16) } } }
    return { ...box, children: [box.children![0], { ...panel, children: [{ ...first, children: [...first.children!, mark] }, ...panel.children!.slice(1)] }] }
  }
  /** previous-context's slider, 64 to 128: drawn; the module moves it. */
  const slider = (): Node =>
    row('slider', 'Slider', { gap: 8, align: 'center' }, [
      text('extra', 'Value', '64px', { minWidth: px(36), size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground') }),
      { ...col('track', 'Track', { width: px(75), height: px(16), position: 'relative' }, [
        col('rail', 'Rail', { position: 'absolute', inset: { top: px(6), left: px(0) }, width: px(75), height: px(4), radius: 999, bg: style === 'rhea' ? alpha('input', 0.9) : c('muted'), border: { width: 1, color: TRANSPARENT } }, []),
        col('fill', 'Range', { position: 'absolute', inset: { top: px(6), left: px(0) }, width: px(0), height: px(4), radius: 999, bg: c('primary'), border: { width: 2, color: TRANSPARENT }, hidden: true }, []), // nothing is filled at 64
        col('thumb', 'Thumb', { position: 'absolute', inset: { top: px(0), left: px(0) }, width: px(16), height: px(16), radius: 999, bg: '#ffffff', ...(style === 'rhea' ? { border: { width: 1, color: TRANSPARENT }, shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: '#0000001a' }, { style: 'shadcn-shadow-md' }] } : { border: { width: 1, color: c('primary') } }) } as Decl, []),
      ]) },
    ])

  // nova's card footer is a band: filled, padded on every side, to the card's bottom edge
  const ruled: Decl = v.footer === 'band' ? { borderTop: line, padding: [v.pad, v.pad, v.pad, v.pad], bg: c('muted-50') } : { borderTop: line, padding: [v.pad, v.pad, 0, v.pad] }
  const footer = (s: Spec, rule: boolean): Node[] => {
    const f = s.footer
    switch (f.t) {
      case 'none':
        return []
      case 'status':
        return [col('foot', 'Footer', ruled, [text('status', 'Status', f.words, { ...small, color: c('muted-foreground'), textAlign: 'center' })])]
      case 'button':
        return [col('foot', 'Footer', { ...ruled, gap: 8 }, [button('act', f.label, 'secondary', { width: 'fill' }), ...(f.note ? [text('note', 'Note', f.note, tiny)] : [])])]
      case 'controls': {
        const tabs = !!f.position
        const chips = f.choices.flatMap((words, i) => pill(tabs ? `pos${i + 1}` : `role${i + 1}`, words, i === (tabs ? 2 : 0), tabs))
        const select: Node = {
          ...button('preset', 'Fade', 'outline', { minHeight: px(32), height: px(32), width: px(80), justify: 'start', position: 'relative', weight: 400, radius: g.radius, padding: [0, 12, 0, 12], border: { width: 1, color: g.border }, ...(g.fill.light ? { bg: g.fill.light } : {}) }),
          children: [mutedStroke(lucideShape('preseti', 'chevron-down', 52, 7))],
        }
        const left = tabs
          ? row('choices', 'Choices', { gap: 0, bg: c('muted'), radius: t.list.radius, padding: t.list.pad, width: 'fill', align: 'center' }, chips)
          : chips.length
            ? row('choices', 'Choices', { gap: 8, align: 'center' }, chips)
            : // shadcn lays the chosen row over the select: the module lifts this menu up to do that (an anchored layer takes no margin from a block)
            checked(popup('preset', select, PRESETS.map((p) => ({ t: 'item' as const, text: p })), 'bottom', 144, 'start'))
        return [row('foot', 'Footer', { ...(rule ? ruled : { padding: [0, v.pad, 0, v.pad] }), gap: 8, justify: f.send ? 'between' : 'center', align: 'center' }, [left, ...(f.send ? [iconButton('send', f.send, 'arrow-up', 32, 'default')] : [])])]
      }
      case 'compose': {
        // shadcn's InputGroup: two lines of the draft whatever it says, so the card does not change size with it (no box it can do without: core stops at 12 deep)
        const composer = col('compose', 'Composer', { margin: [0, v.pad, 0, v.pad], border: { width: 1, color: g.border }, radius: g.radius, ...(g.fill.light ? { bg: g.fill.light } : {}) }, [
          text('draft', 'Draft', f.words, { ...small, margin: [10, 12, 6, 12], minHeight: px(40), minWidth: px(0), clampLines: 2, ...(f.muted ? { color: c('muted-foreground') } : {}) }),
          row('tools', 'Tools', { justify: 'between', align: 'center', gap: 8, padding: [4, 10, 8, 10] }, [...plusMenu(), ...(f.extra ? [{ ...slider(), slot: { grow: 1 } }] : []), iconButton('send', 'Send', 'arrow-up', 32, 'default')]),
        ])
        if (g.fill.dark) composer.style!.dark = { bg: g.fill.dark } as never
        return [composer]
      }
    }
  }

  /** `s` in a few words, as the outline and the jump menu name a turn */
  const short = (words: string) => (words.length > 37 ? `${words.slice(0, 37)}...` : words)
  const tree = (s: Spec): Node => {
    const turns: MenuRow[] = (s.items ?? []).filter((m) => m.u).map((m) => ({ t: 'item', text: short(m.u!) }))
    const action: Node[] = !s.action ? [] : s.action === 'reload' ? [off(iconButton('reload', 'Restart', 'rotate-cw', 32, 'outline', false), !!s.restartOff || (!!s.mode && s.mode !== 'turns'))] : [popup('jump', button('jump', s.action, 'secondary', { minHeight: px(32), height: px(32) }), [{ t: 'label', text: 'Conversations' }, ...turns], 'bottom', 256)]
    // the transcript: what the preview starts with, and hidden around it what it replays
    const hide = (m: Node): Node => ({ ...m, style: { base: { ...m.style!.base, hidden: true } } })
    const older = (s.older ?? []).map((m, i) => hide(message(m, i + 1)))
    const shown = (s.items ?? []).map((m, i) => message(m, older.length + i + 1))
    const queued = (s.queue ?? []).map((m, i) => hide(message(m, older.length + shown.length + i + 1)))
    // shadcn's Empty in the style's numbers; the transcript's own padding is taken off the sides, so the words are as wide as shadcn's
    const dashed = lucideIcon({ id: 'emptyi', style: { base: { margin: 0 } } } as unknown as Node, 'message-circle-dashed')
    Object.assign(dashed.style!.base!, { width: px(e.icon.svg), height: px(e.icon.svg), minWidth: px(e.icon.svg) })
    const side = Math.max(0, e.pad - v.pad)
    const empty: Node[] = s.empty
      ? [{ ...col('empty', 'Empty transcript', { justify: 'center', align: 'center', gap: 8, padding: [0, side, 0, side] }, [
          { ...row('emptyicon', 'Icon', { width: px(e.icon.box), height: px(e.icon.box), radius: e.icon.radius, bg: c('muted'), justify: 'center', align: 'center', margin: [0, 0, 8, 0] }, [dashed]) },
          text('emptyt', 'Empty title', s.empty[0], { size: e.title.size, lineHeight: e.title.line / e.title.size, weight: 500, letterSpacing: -0.025, textAlign: 'center' }),
          text('emptyd', 'Empty words', s.empty[1], { size: 14, lineHeight: 1.625, color: c('muted-foreground'), textAlign: 'center', balance: true }),
        ]), slot: { grow: 1 } }]
      : []
    const body: Node = {
      ...col('body', 'Transcript', { borderTop: line, overflow: 'scroll-y', scrollbar: 'thin', minHeight: px(0), gap: s.footer.t === 'status' ? 16 : 32, padding: [v.pad, v.pad, v.pad, v.pad] }, [...empty, ...older, ...shown, ...queued]),
      slot: { grow: 1 },
    }
    // the jump button is the module's to show: it lies over the transcript's end
    const latest = iconButton('latest', 'Scroll to end', 'arrow-down', 28)
    // an icon needs no text rules, and the module moves it itself: dropping them and its dark layers keeps rhea's animation look under 16,000 B of css
    for (const k of ['weight', 'nowrap', 'gap', 'lineHeight', 'size', 'align', 'justify', 'transition']) delete (latest.style!.base as Record<string, unknown>)[k]
    for (const k of ['dark', 'darkHover', 'darkFocus']) delete (latest.style as Record<string, unknown>)[k]
    latest.style!.base = { ...latest.style!.base, hidden: true, bg: c('background') } as never
    // what only the module reads: the replay's kind and the words it writes when it has played
    const notes = [
      ...(s.mode ? [s.mode, ...(s.done ?? [])].map((words, i) => [`cfg${i}`, words]) : []),
      ...(s.footer.t === 'status' ? STATUS.map((words, i) => [`say${i + 1}`, words]) : []),
      ...(s.footer.t === 'compose' && s.footer.extra ? [['peek', 'Previous message peek']] : []),
    ].map(([id, words]) => text(id, 'Script words', words, { hidden: true }))
    const ring = v.edge === 'ring' ? ringOf(v.ring as 'card-ring') : undefined
    const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(v.shadow ? [{ style: 'shadcn-shadow-sm' }] : [])]
    const card = col('card', 'Card', {
      height: px(560),
      // a footer that is a band runs to the card's bottom edge
      padding: [v.pad, 0, v.footer === 'band' && (s.footer.t === 'status' || s.footer.t === 'button' || (s.footer.t === 'controls' && s.mode !== 'anchor')) ? 0 : v.pad, 0],
      gap: 0,
      radius: v.radius,
      overflow: 'clip',
      bg: c('card'),
      color: c('card-foreground'),
      ...(ring ? { shadow: ringShadow(ring.light) } : { border: line, shadow: [{ style: 'shadcn-shadow-sm' }] }),
    } as Decl, [
      row('head', 'Header', { justify: 'between', align: 'start', gap: 4, padding: [0, v.pad, v.pad, v.pad] }, [
        { ...col('heading', 'Heading', { gap: 4, minWidth: px(0) }, [text('title', 'Title', s.title, { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight }, 'h3'), text('desc', 'Description', s.desc, { ...small, color: c('muted-foreground') })]), slot: { grow: 1 } },
        ...action,
      ]),
      // the button hangs in a box of its own: its icon makes core write `position: relative` on it, and a box centred by its own halves is centred both ways round
      { ...col('viewport', 'Viewport', { position: 'relative', minHeight: px(0) }, [body, col('pin', 'Scroll to end', { position: 'absolute', inset: { bottom: px(16), left: pct(50) }, margin: [0, -14, 0, -14] }, [latest])]), slot: { grow: 1 } } as Node,
      ...footer(s, s.mode !== 'anchor'),
    ])
    if (ring?.dark) card.style!.dark = { shadow: ringShadow(ring.dark) } as never
    // the outline stands beside the card, inside the block's own width
    const rail = s.name === 'Visibility' ? 48 : 0
    const root = col('root', 'Message scroller', { width: px(384 + rail), maxWidth: pct(100) }, [card, ...(s.caption ? [text('caption', 'Caption', s.caption, { ...tiny, margin: [16, 0, 0, 0], ...s.captionStyle })] : []), ...notes])
    // visibility's outline: a bar a turn beside the card, and the turns it opens
    if (s.name === 'Visibility') {
      const open = button('rail', '', 'outline')
      const trigger: Node = { ...open, name: 'Open transcript outline', props: { label: '' }, style: { focus: open.style!.focus, base: { width: px(36), height: px(36), padding: 0, radius: 6, bg: TRANSPARENT } } as never, children: turns.map((_, i) => ({ id: `bar${i + 1}`, kind: 'shape', name: 'Bar', slot: {}, placement: { mode: 'behind', x: 10, y: 20 - turns.length * 3 + i * 6 }, props: { geometry: { type: 'path', d: 'M0 0h16v2H0z', view: [16, 2] }, fill: c('muted-foreground'), ...(i === 0 ? { label: 'Open transcript outline' } : {}) }, style: { base: { width: px(16), height: px(2), opacity: 0.4 } } }) as Node) }
      // a row mirrors right to left and narrows on a phone
      root.children![0] = row('rows', 'Outline row', { gap: 12, align: 'start' }, [{ ...card, slot: { grow: 1 } } as Node, col('outline', 'Outline', { padding: [262, 0, 0, 0] }, [popup('rail', trigger, turns, 'left', 256, 'center')])])
      // live centres the caption under the card, not under the card and its outline: a row mirrors with the one above, so the outline's width is held on the right side
      const at = root.children!.findIndex((n) => n.id === 'caption')
      const caption = root.children![at]!
      const { margin, ...base } = caption.style!.base!
      root.children![at] = row('captionrow', 'Caption row', { gap: 12, margin }, [{ ...caption, slot: { grow: 1 }, style: { base } } as Node, col('captiongap', 'Outline width', { width: px(36), minWidth: px(36) }, [])])
    }
    // the island is the block's own column: one more box around it is a level a chat inside a section cannot spare
    return { id: 'root', kind: 'island', name: 'Message scroller', slot: {}, props: { island: s.mode ? 'shadcn-message-replay' : 'shadcn-message-scroller' }, style: { base: { ...root.style!.base, minWidth: px(0) } }, children: root.children }
  }

  const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.message-scroller',
    version: 1,
    name: 'Message scroller',
    category: 'content',
    guide:
      'Chat card with a scrolling transcript; one look a shadcn example. The script replays the written chat; a live source is a later design. Add a turn by copying a message (a user’s stands at the end side); Jump and outline rows are yours. Without script a chat keeps its opening state. No scripted block fits in a message. Module 8,877 B, 4,892 without replay; beside another script "limits":{"appScripts":21000}. Looks over 16,000 B of css (anchoring, animation, others): "css":22000.',
    looks: Object.entries(SPECS).map(([id, s]) => ({ id, name: s.name, tree: tree(s) })),
    settings: [set('title', 'Title', 'title.props.runs'), set('description', 'Description', 'desc.props.runs'), set('caption', 'Line under the card', 'caption.props.runs')],
  }
}

export const messageScrollerBlock: BlockDef = messageScrollerKit('new-york')
