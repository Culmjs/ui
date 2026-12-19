import { panelSuite, type Part, type PanelGap } from './exact-panel.ts'
import type { StyleName } from '../src/styles/index.ts'

// The exact spec of shadcn.menubar in a style: the kit's File menu open against reference/<style>/menubar-open.html, and the closed bar against menubar.html (the docs' Basic example).
// Reference: bar > [trigger File, trigger Edit]; content > group(New Tab, New Window, New Incognito Window) > separator > group(Print...). Culm: block root (the bar) > a column per menu > [trigger, panel]; panel > rows and a separator.
const BAR = 'main > div > :nth-child(1)'
const PANEL = `${BAR} > :nth-child(1) > :nth-child(2)`
const CONTENT = '[data-slot=menubar-content]'
const trigger = (n: number) => `${BAR} > button:nth-child(${n}), ${BAR} > :nth-child(${n}) > button`
const row = (ref: string, culm: number) => `${CONTENT} > ${ref}, ${PANEL} > :nth-child(${culm})`

export const PARTS = (style: StyleName): { open: Record<string, Part>; closed: Record<string, Part> } => {
  const hover = style === 'new-york' ? ['rest' as const, 'focus-visible' as const] : ['rest' as const, 'hover' as const, 'focus-visible' as const]
  return {
    open: {
      bar: { selector: BAR },
      file: { selector: trigger(1), states: hover },
      edit: { selector: trigger(2), states: ['rest', 'focus-visible'] },
      content: { selector: `${CONTENT}, ${PANEL}` },
      item: { selector: row(':nth-child(1) > :nth-child(1)', 1) },
      shortcut: { selector: `${CONTENT} > :nth-child(1) > :nth-child(1) > [data-slot=menubar-shortcut], ${PANEL} > :nth-child(1) > :nth-child(2)` },
      disabled: { selector: row(':nth-child(1) > :nth-child(3)', 3) },
      separator: { selector: row(':nth-child(2)', 4) },
      after: { selector: row(':nth-child(3) > :nth-child(1)', 5) },
    },
    closed: {
      bar: { selector: BAR },
      file: { selector: trigger(1), states: hover },
      edit: { selector: trigger(2), states: ['rest', 'focus-visible'] },
    },
  }
}

export function menubarSuite(style: StyleName, opts: { gap?: PanelGap; todos?: string[] } = {}) {
  return panelSuite('menubar', style, { ...PARTS(style), click: ['main button'], ...opts })
}

/** The File and Edit triggers at keyboard focus: shadcn shows no outline (`outline-none`), core keeps the browser's on a focused button, so the kit shows it. Deliberate (gap menubar-focus-outline); pinned at the measured counts of the widest width. */
export const menubarFocusPins = (p: { file: number; edit: number }): { gap: PanelGap; todos: string[] } => ({
  gap: (part, cell) => (cell.state === 'focus-visible' ? (/edit$/.test(part) ? p.edit : /file$/.test(part) ? p.file : undefined) : undefined),
  todos: ['gap menubar-focus-outline: shadcn\'s menubar triggers show no outline at keyboard focus (`outline-none`); core keeps the browser\'s outline on a focused button unless another mark replaces it, so the kit\'s File and Edit triggers show core\'s outline. Deliberate, not an oversight: the focus-visible cells are pinned at the measured counts, hover and rest are exact'],
})
