import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { codeBlockValues, type CodeBlockSize } from '../styles/code-block.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { merged } from './style.ts'

// shadcn.code-block: bases/base/ui/code-block.tsx at c666d3cf with registry/styles/style-<style>.css (.cn-code-block*); every number is in styles/code-block.ts.
// A CodeBlock is a `relative flex w-full min-w-0 flex-col overflow-hidden` box; its header is `flex items-center` (the title and the actions), its content a `pre` (`font-mono`, leading-relaxed) of lines, and a line
// `-mx-4 px-4` so a highlighted line's fill runs to the block's edges. A numbered line is a grid of the number (`min-w-6 text-end text-muted-foreground`, gap-x-3) and its code; an added or removed line has a `+` or `−` at `start-1`.
// Not drawn (gaps): the copy button's check icon after a copy (core's `copy` shows the button's words, not another icon), `wrap` (a core `code` text is a `pre`, which never wraps), the actions' `pointer-coarse` exception (shadcn shows them always on a touch screen; the kit's reveal needs the pointer or focus to enter the block), the syntax colours (shadcn's own
// highlighter is the app's), the footer and `max-h` with the scroll fade.
const px = (n: number) => ({ n, unit: 'px' as const })
const MONO = 'sys:mono'
const LEADING = 1.625

/** `runs`: the line in syntax colours (a code text's run takes a light and a dark literal); `text` is then unused. */
type Line = { text: string; kind?: 'highlighted' | 'added' | 'removed'; runs?: { text: string; style: { color: string }; dark: string }[] }
const DIFF: Line[] = [
  { text: 'export function Greeting() {' },
  { text: '  return <h1>Hello</h1>', kind: 'removed' },
  { text: '  return <h1>Hello, world</h1>', kind: 'added' },
  { text: '}' },
]
const SOURCE = ['import { streamText } from "ai"', '', 'export async function POST(request: Request) {', '  const { messages } = await request.json()', '', '  const result = streamText({', '    model: "anthropic/claude-sonnet-4.5",', '    messages,', '  })', '', '  return result.toUIMessageStreamResponse()', '}']
const INSTALL = ['$ pnpm add ai @ai-sdk/react zod', 'Progress: resolved 412, reused 398, downloaded 14, added 14, done', 'dependencies:', '+ @ai-sdk/react 3.0.12', '+ ai 6.0.12', '+ zod 4.1.12', 'Done in 2.8s using pnpm v10.18.0']
const ERROR = ["TypeError: Cannot read properties of undefined (reading 'map')", '    at MessageList (components/message-list.tsx:18:22)', '    at renderWithHooks (react-dom.development.js:16305:18)']
const BUILD = ['$ pnpm build', '> next build', '', '   ▲ Next.js 16.0.0', '   Creating an optimized production build ...', ' ✓ Compiled successfully in 4.2s', ' ✓ Generating static pages (12/12)']

const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

/** The builder of a style's code block tree (every look is one of its calls), for the AI elements that hold one (shadcn.ai.tool). */
export function codeBlockBuilder(style: StyleName) {
  const v = codeBlockValues[style]
  const { styleOf } = buttonKit(style)
  const runs = (lines: string[]) => lines.flatMap((l, i) => [...(i ? [{ br: true as const }] : []), { text: l === '' ? ' ' : l }])
  const codeText = (id: string, size: CodeBlockSize, extra: NonNullable<Node['style']>['base'] = {}): Pick<Node, 'kind' | 'slot' | 'style'> => ({
    kind: 'text',
    slot: {},
    // core draws a `pre` with its own 16 px padding and the browser's 1em margins: the content box holds the padding here
    // overflow visible: core's `pre` scrolls on its own, and each numbered line would have its own scrollbar; in shadcn the content is the one scroller (it runs under the content's edge, as `overflow-x-auto` on the content does)
    style: { base: { padding: 0, margin: 0, font: MONO, size: size.font, lineHeight: LEADING, weight: 400, overflow: 'visible', ...extra } },
  })

  /** Every look is one tree; `small` and `destructive` are options of it. */
  const build = (o: { size?: 'default' | 'sm'; destructive?: boolean; header?: { title: string; icon?: string; copy?: boolean }; lines?: Line[]; plain?: string[]; numbered?: boolean; floating?: boolean }): Node => {
    const size = v[o.size ?? 'default']
    const kind = o.destructive ? 'destructive' : 'default'
    const tone = o.destructive ? c('destructive') : c('muted-foreground')
    const pad = size.pad
    // `bg-background ring-1 ring-foreground/10` on a 24 px box: where the fill is the box inside an edge margin (nova, rhea), the background is painted out to the edge and the ring sits outside it
    const edge = ((m: unknown) => (typeof m === 'number' ? m : Array.isArray(m) && typeof m[0] === 'number' ? m[0] : 0))(styleOf('ghost', 'icon-xs').base?.margin)
    const ringColor = { style: 'shadcn-foreground', alpha: 0.1 } as const
    const floatRing = edge ? [{ x: 0, y: 0, blur: 0, spread: edge, color: c('background') }, { x: 0, y: 0, blur: 0, spread: edge + 1, color: ringColor }] : [{ x: 0, y: 0, blur: 0, spread: 1, color: ringColor }]
    const copy = (id: string): Node => ({
      id,
      kind: 'button',
      name: 'Copy',
      slot: {},
      props: { label: 'Copy', icon: 'copy', iconOnly: true, done: 'Copied' },
      on: [{ on: 'click', do: { copy: 'content' } }],
      // the ghost button has no text colour of its own: it takes the header's (muted, or destructive)
      style: merged(styleOf('ghost', 'icon-xs'), { base: { color: o.floating ? (o.destructive ? c('destructive') : c('foreground')) : tone } }, v.actionHover ? { hover: { bg: v.actionHover.light }, darkHover: { bg: v.actionHover.dark } } : {}, o.floating ? { base: { bg: c('background'), shadow: floatRing } } : {}),
    })
    const children: Node[] = []
    if (o.header) {
      const title: Node = {
        id: 'title',
        kind: 'row',
        name: 'Title',
        slot: {},
        style: { base: { align: 'center', gap: 6, color: o.destructive ? c('destructive') : c('foreground'), size: size.titleFont, lineHeight: size.titleFont === 12 ? 16 / 12 : 20 / 14, weight: 500 }, phone: { direction: 'row' } },
        children: [
          ...(o.header.icon ? [{ id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: o.header.icon }, // shadcn's svg is inline with `vertical-align: middle`: its centre is 2 px below the line's (14 px text)
            style: { base: { size: size.titleIcon, width: px(size.titleIcon), minWidth: px(size.titleIcon), margin: [size.titleFont === 14 ? 4 : 2, 0, 0, 0] } } } as Node] : []),
          { id: 'label', kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: o.header.title }] }, style: { base: { size: size.titleFont, lineHeight: size.titleFont === 12 ? 16 / 12 : 20 / 14, weight: 500 } } },
        ],
      }
      children.push({
        id: 'header',
        kind: 'row',
        name: 'Header',
        slot: {},
        // `-my-1 -me-1.5` on the actions: the 24 px button is as tall as the header's line plus 4 each way
        style: { base: { align: 'center', justify: 'between', gap: 8, padding: [pad, pad, 0, pad], color: tone }, phone: { direction: 'row' } },
        children: [
          title,
          ...(o.header.copy ? [{ id: 'actions', kind: 'row', name: 'Actions', slot: {}, style: { base: { align: 'center', gap: 4, margin: [-4, -6, -4, 0] }, phone: { direction: 'row' } }, children: [copy('copy')] } as Node] : []),
        ],
      })
    }
    const top = o.header ? size.afterHeader : pad
    const rowOf = (line: Line, i: number): Node => {
      const marked = line.kind === 'added' || line.kind === 'removed'
      return {
        id: `line${i + 1}`,
        kind: 'row',
        name: 'Line',
        slot: {},
        style: {
          base: {
            position: 'relative',
            align: 'start',
            gap: 12,
            padding: [0, pad, 0, pad],
            ...(line.kind ? { bg: v.line[line.kind] } : {}),
          },
          phone: { direction: 'row' },
        },
        children: [
          ...(marked ? [{ id: `mark${i + 1}`, kind: 'text', name: 'Mark', slot: {}, props: { level: 'span', runs: [{ text: line.kind === 'added' ? '+' : '−' }] }, style: { base: { position: 'absolute', inset: { top: px(0), left: px(4) }, font: MONO, size: size.font, lineHeight: LEADING, color: line.kind === 'removed' ? c('destructive') : c('muted-foreground') } } } as Node] : []),
          ...(o.numbered ? [{ id: `num${i + 1}`, kind: 'text', name: 'Number', slot: {}, props: { level: 'span', runs: [{ text: String(i + 1) }] }, style: { base: { font: MONO, size: size.font, lineHeight: LEADING, color: c('muted-foreground'), textAlign: 'end', width: px(24), minWidth: px(24) } } } as Node] : []),
          { id: `code${i + 1}`, name: 'Code', props: { level: 'code', runs: line.runs ?? [{ text: line.text === '' ? ' ' : line.text }] } as never, ...codeText(`code${i + 1}`, size) },
        ],
      }
    }
    children.push({
      id: 'content',
      kind: 'column',
      name: 'Content',
      slot: {},
      style: { base: { padding: [top, o.lines ? 0 : pad, pad, o.lines ? 0 : pad], overflow: 'scroll-x', width: 'fill', scrollbar: 'thin', edgeFade: true } },
      children: o.lines
        ? o.lines.map(rowOf)
        : [{ id: 'code', name: 'Code', props: { level: 'code', runs: runs(o.plain ?? []) }, ...codeText('code', size) }],
    })
    if (o.floating)
      children.push({
        id: 'actions',
        kind: 'row',
        name: 'Actions',
        slot: {},
        // shadcn: `opacity-0 transition-opacity group-hover/code-block:opacity-100 focus-within:opacity-100`; the block's `hover` trigger (the states script's: pointer or focus inside, set back when both leave) sets `reveal`, and a hidden-by-opacity button stays focusable by keyboard
        style: { base: { position: 'absolute', z: 10, inset: { top: px(size.float), right: px(size.float) }, align: 'center', gap: 4, opacity: 0, transition: { what: 'opacity', ms: 150, ease: 'smooth' } }, when: [{ state: 'reveal', is: 'on', decl: { opacity: 1 } }], phone: { direction: 'row' } },
        children: [copy('copy')],
      })
    return {
      id: 'root',
      kind: 'column',
      name: 'Code block',
      slot: {},
      ...(o.floating ? { state: [{ name: 'reveal', values: 'on-off' as const, initial: 'off' }], on: [{ on: 'hover' as const, do: { set: 'reveal', to: 'on' } }] } : {}),
      style: merged({ base: { width: 'fill', position: 'relative', overflow: 'clip', radius: size.radius, size: size.font, lineHeight: 20 / 14 } }, v.variants[kind]),
      children,
    }
  }

  return build
}

export function codeBlockKit(style: StyleName): BlockDef {
  const build = codeBlockBuilder(style)
  const lines = (l: string[]): Line[] => l.map((text) => ({ text }))
  return {
    id: 'shadcn.code-block',
    version: 1,
    name: 'Code block',
    category: 'content',
    guide:
      'Code or terminal output. Looks: default (setting code; the numbered looks take line1 to line3), header (title, icon, copy button), destructive, line-numbers, diff (+ and - lines), highlighted, small and actions (floating copy button). The copy button needs a page script: site only. Not drawn: wrap, syntax colours, the footer.',
    looks: [
      { id: 'default', name: 'Default', tree: build({ plain: BUILD }) },
      { id: 'header', name: 'Header', tree: build({ header: { title: 'Terminal', icon: 'terminal', copy: true }, plain: INSTALL }) },
      { id: 'destructive', name: 'Destructive', tree: build({ destructive: true, header: { title: 'Error', copy: true }, plain: ERROR }) },
      { id: 'line-numbers', name: 'Line numbers', tree: build({ numbered: true, lines: lines(SOURCE) }) },
      { id: 'diff', name: 'Diff', tree: build({ numbered: true, header: { title: 'components/greeting.tsx' }, lines: DIFF }) },
      { id: 'highlighted', name: 'Highlighted lines', tree: build({ numbered: true, lines: SOURCE.map((text, i) => ({ text, ...(i >= 5 && i <= 8 ? { kind: 'highlighted' as const } : {}) })) }) },
      { id: 'small', name: 'Small', tree: build({ size: 'sm', header: { title: 'Terminal', icon: 'terminal', copy: true }, plain: INSTALL }) },
      { id: 'actions', name: 'Floating actions', tree: build({ floating: true, plain: BUILD }) },
    ],
    settings: [set('title', 'Title', 'label.props.runs'), set('code', 'Code', 'code.props.runs'), set('line1', 'First line', 'code1.props.runs'), set('line2', 'Second line', 'code2.props.runs'), set('line3', 'Third line', 'code3.props.runs')],
  }
}

export const codeBlockBlock: BlockDef = codeBlockKit('new-york')
