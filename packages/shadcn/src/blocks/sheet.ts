import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, type Hex } from '../palette.ts'
import { buttonKit } from './button.ts'
import { fieldKit } from './field.ts'
import { px, text } from './dialog.ts'
import { sheetValues } from '../styles/sheet.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.sheet: shadcn's Sheet in each style (the numbers are src/styles/sheet.ts): new-york-v4 sheet.tsx with the docs demo's content (sheet-demo.tsx: Edit profile, a Name and a Username field, Save changes and Close); nova and rhea are bases/base/ui/sheet.tsx with style-<style>.css (.cn-sheet-*). The reference pages are packages/base/gate/reference/shadcn[-style]/sheet*.html.
// The sheet is a modal <dialog> (core's `dialog` layer) placed at its side by its own style, with no `pin` for the left and right sides: `position: fixed`, `margin-inline-start: auto` (`place: end`) for the right side (the browser's own `inset: 0` on a modal dialog holds both sides, so a right edge alone is not enough and core has no `auto` inset), `width` 75% (`w-3/4`, up to `sm:max-w-sm`, 384 px), `height` 100% (`h-full`), `margin: 0`, and `maxHeight: none` over the browser's own clamp. The top and bottom sides are core's `pin` (full width, `h-auto`). The browser gives the focus trap, Escape and the return of focus; `closedBy: 'any'` closes it on a click outside as Radix's Dialog does; the page behind is inert. The dialog is named by its first heading, the title.
// It slides: `move` from its own side, 100% of its box (new-york: `slide-in-from-right`) or 2.5rem and a fade (nova and rhea: `data-starting-style:translate-x-[2.5rem]`, `opacity-0`), to 0 in `open`, `transition.opening`: 500 ms in new-york (`duration-500`), 200 ms in nova and rhea (`duration-200`), on Tailwind's ease-in-out, which is core's `smooth`. The backdrop is core's `::backdrop` and fades with the same timing (shadcn's overlay is its own 150 ms fade: gap sheet-overlay-duration). Core has one length for both ways: new-york closes in 300 ms (gap drawer-close-ms).
// The footer is `mt-auto`: the panel is a column with `justify: between`, so it sits at the bottom of a full-height sheet whether or not the body is shown (the body is `flex-1`). The body (`grid flex-1 auto-rows-min gap-6 px-4`) is the demo's two fields in a core form, hidden at first as the dialog's is (setting `fields`); the fields hold the demo's values ("Pedro Duarte", "@peduarte").
// `sm` is 640 px in Tailwind and core's phone layer ends at 600 px: the side panels are 384 px at most from every width, where shadcn's `w-3/4` has no cap below 640 px (a window 513 to 639 px wide: gap dialog-sm-breakpoint, the dialog's gap dialog-sm-breakpoint).
export type Side = 'right' | 'left' | 'top' | 'bottom'
export const SIDES: Side[] = ['right', 'left', 'top', 'bottom']

const shadowXl = [{ x: 0, y: 20, blur: 25, spread: -5, color: '#0000001a' as Hex }, { x: 0, y: 8, blur: 10, spread: -6, color: '#0000001a' as Hex }]

/** shadcn.sheet in a style: the four sides are four looks of one tree (same node ids and settings). */
export function sheetKit(style: StyleName): BlockDef {
  const v = sheetValues[style]
  const { styleOf } = buttonKit(style)
  const { fieldTree } = fieldKit(style)

  /** The panel's own layer for a side: where it sits, its border, and where it slides in from. */
  const place = (side: Side): Record<string, unknown> => {
    const away = side === 'right' || side === 'bottom' ? 1 : -1
    const dist = v.slide === 'full' ? { n: 100 * away, unit: '%' as const } : px(40 * away)
    const move = side === 'left' || side === 'right' ? { x: dist, y: px(0) } : { x: px(0), y: dist }
    const edge = { right: 'borderLeft', left: 'borderRight', top: 'borderBottom', bottom: 'borderTop' }[side]
    const where =
      side === 'left' || side === 'right'
        ? { position: 'fixed', inset: { top: px(0) }, margin: 0, ...(side === 'right' ? { place: 'end' } : {}), width: { n: 75, unit: '%' }, height: { n: 100, unit: '%' }, maxWidth: px(v.maxWidth) }
        : { pin: side, height: 'fit' }
    return { ...where, [edge]: { width: 1, color: c('border') }, move }
  }

  const closeX = (): Node => {
    const props = { label: 'Close', command: 'close', opens: 'panel', icon: 'close', iconOnly: true }
    if (v.close === 'raw')
      return {
        id: 'close',
        kind: 'button',
        name: 'Close',
        slot: {},
        props,
        style: {
          base: { position: 'absolute', inset: { top: px(v.closeInset), right: px(v.closeInset) }, size: 16, width: px(16), height: px(16), padding: 0, radius: 2, color: c('foreground'), opacity: 0.7, transition: { what: 'opacity', ms: 150, ease: 'smooth' } },
          hover: { opacity: 1 },
          focus: { outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }, { x: 0, y: 0, blur: 0, spread: 4, color: c('ring') }] },
        },
      }
    const st = styleOf('ghost', 'icon-sm')
    st.base = { ...st.base, position: 'absolute', inset: { top: px(v.closeInset), right: px(v.closeInset) }, ...(v.closeBg ? { bg: c(v.closeBg) } : {}) }
    return { id: 'close', kind: 'button', name: 'Close', slot: {}, props, style: st }
  }

  /** SheetFooter's buttons: `flex flex-col`, so they stretch to the footer's width (a button's own `fit` width would stop that). */
  const footerButton = (id: string, label: string, variant: 'default' | 'outline', closes: boolean): Node => {
    const s = styleOf(variant)
    const { width: _w, ...base } = s.base ?? {}
    return { id, kind: 'button', name: label, slot: {}, props: { label, ...(closes ? { command: 'close', opens: 'panel' } : {}) } as never, style: { ...s, base } }
  }

  const demoField = (id: string, name: string, label: string, role: string, value: string, post?: string): Node => {
    const n = fieldTree(id, name, { name: role, label, value, ...(post ? { post } : {}) })
    n.required = false
    if (style === 'new-york') n.style!.base = { ...n.style!.base, lineHeight: 1 }
    return n
  }

  const tree = (side: Side): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Sheet',
    slot: {},
    // the block is its trigger (the panel is a fixed layer): as wide as the button, as shadcn's trigger sits in a column with items-start
    style: { base: { width: 'fit' } },
    children: [
      { id: 'trigger', kind: 'button', name: 'Trigger', slot: {}, props: { label: 'Open', command: 'show-modal', opens: 'panel' }, style: styleOf('outline') },
      {
        id: 'panel',
        kind: 'column',
        name: 'Sheet',
        slot: {},
        props: { layer: 'dialog', closedBy: 'any' },
        style: {
          base: {
            ...place(side),
            // a sheet taller than the window scrolls (shadcn's author adds `overflow-y-auto`, and `max-h-[50vh]` in its sides example); top and bottom stop at the window's height
            maxHeight: side === 'top' || side === 'bottom' ? { n: 100, unit: 'vh' } : 'none',
            size: v.size,
            // new-york: `gap-4` between the parts and a `flex-1` body, the footer at the bottom by `justify: between`; nova and rhea: the gaps are the parts' own top margins and a spacer grows between body and footer (`mt-auto`), so a window too short for the content leaves the same gap as shadcn's
            ...(v.bodyGrow ? { gap: v.gap, justify: 'between' } : {}),
            bg: c(v.bg),
            color: c(v.fg),
            shadow: v.shadow === 'xl' ? shadowXl : { style: 'shadcn-shadow-lg' },
            backdrop: v.backdrop,
            overflow: 'scroll-y',
            ...(v.clip ? { bgClip: 'padding' } : {}),
            ...(v.slide === 'near' ? { opacity: 0 } : {}),
            transition: { what: 'all', ms: v.ms, ease: 'smooth', opening: true },
          },
          open: { move: { x: px(0), y: px(0) }, ...(v.slide === 'near' ? { opacity: 1 } : {}) },
        } as never,
        children: [
          {
            id: 'header',
            kind: 'column',
            name: 'Header',
            slot: {},
            style: { base: { padding: v.pad, gap: v.headerGap } },
            children: [
              text('title', 'Title', 'h2', 'Edit profile', { size: v.title.size, lineHeight: v.title.lineHeight, weight: v.title.weight, color: c('foreground'), margin: 0 }),
              text('description', 'Description', 'p', "Make changes to your profile here. Click save when you're done.", { size: 14, lineHeight: 20 / 14, weight: 400, color: c('muted-foreground') }),
            ],
          },
          {
            id: 'body',
            kind: 'form',
            name: 'Fields',
            slot: v.bodyGrow ? { grow: 1 } : {},
            props: { formId: 'profile' },
            // an optional part (`fields`), absent at first: a form the page might hide is refused otherwise (validate/required.ts:234-256)
            required: false,
            style: { base: { padding: [0, v.pad, 0, v.pad], gap: v.bodyGap, ...(v.bodyGrow ? {} : { margin: [v.gap, 0, 0, 0] }) } },
            children: [demoField('fullname', 'Name', 'Name', 'name', 'Pedro Duarte'), demoField('username', 'Username', 'Username', 'subject', '@peduarte', 'username')],
          },
          { id: 'fill', kind: 'box', name: 'Spacer', slot: v.bodyGrow ? {} : { grow: 1 }, style: { base: v.bodyGrow ? { hidden: true } : {} } },
          {
            id: 'footer',
            kind: 'column',
            name: 'Footer',
            slot: {},
            style: { base: { padding: v.pad, gap: v.footerGap, align: 'stretch', ...(v.bodyGrow ? {} : { margin: [v.gap, 0, 0, 0] }) } },
            children: [footerButton('save', 'Save changes', 'default', true), footerButton('dismiss', 'Close', 'outline', true)],
          },
          closeX(),
        ],
      },
    ],
  })

  const text1 = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  const NAMES: Record<Side, string> = { right: 'Right', left: 'Left', top: 'Top', bottom: 'Bottom' }
  return {
    id: 'shadcn.sheet',
    version: 1,
    name: 'Sheet',
    category: 'containers',
    guide:
      "A button that opens a modal sheet from the right (default), left, top or bottom, with title, description, Save changes, Close and a close X; it scrolls if taller than the window. Site only. Settings: label, title, description, saveLabel, closeLabel, closeXLabel, showClose, fields (Name and Username; nameLabel and usernameLabel need it shown). Save only closes, it sends nothing. Another button opens it: command show-modal, opens <block id>.panel. Other content goes between header and footer.",
    // the demo's fields are an optional part: a page that does not show them does not carry their css
    looks: SIDES.map((side) => ({ id: side, name: NAMES[side], tree: tree(side), optional: ['body'] })),
    settings: [
      text1('label', 'Trigger label', 'trigger.props.label'),
      text1('title', 'Title', 'title.props.runs'),
      text1('description', 'Description', 'description.props.runs'),
      text1('saveLabel', 'Save label', 'save.props.label'),
      text1('closeLabel', 'Close label', 'dismiss.props.label'),
      text1('closeXLabel', 'Close X name', 'close.props.label'),
      { key: 'showClose', label: 'Close X', type: 'select', options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'show', nodes: ['close'] }] },
      { key: 'fields', label: 'Name and Username fields', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'choose', options: { '': { parts: [] }, show: { parts: ['body'] } }, default: '' }] },
      text1('nameLabel', 'Name label', 'fullname.props.label'),
      text1('usernameLabel', 'Username label', 'username.props.label'),
    ],
  }
}

export const sheet: BlockDef = sheetKit('new-york')
