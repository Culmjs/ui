import { panelSuite, type Part, type PanelGap } from './exact-panel.ts'
import type { StyleName } from '../src/styles/index.ts'

// The exact spec of shadcn.navigation-menu in a style: the kit's open menu (Getting started) against reference/<style>/navigation-menu-open.html, and the closed menu against navigation-menu.html (the docs' "With Viewport" example, two items).
// Reference: nav > [div > ul > li(trigger), li(link)] and, new-york and nova, the viewport (the panel) in the nav; rhea's popup is a sibling of the nav. Culm: block root (the nav) > [list > [trigger, link], panel > links > three links].
// the reference's root is the `data-slot` nav one `div` shallower than Culm's: a Culm selector that did not exclude it would match the reference's own boxes (the `ul` for the trigger)
const ROOT = 'main > div > :nth-child(1):not([data-slot])'
const CULM_PANEL = `${ROOT} > :nth-child(2)`
const LINKS = `${CULM_PANEL} > :nth-child(1)`

export const PARTS = (style: StyleName): { open: Record<string, Part>; closed: Record<string, Part> } => {
  const rhea = style === 'rhea'
  const panel = rhea ? '[data-slot=navigation-menu-popup]' : '[data-slot=navigation-menu-viewport]'
  const ul = '[data-slot=navigation-menu-content] > ul'
  // nova and rhea wrap a link's two lines in a div (`flex flex-col gap-1 text-sm`); new-york's are the link's own children
  const lines = (n: number) => (style === 'new-york' ? `${ul} > :nth-child(1) > a > :nth-child(${n})` : `${ul} > :nth-child(1) > a > div > :nth-child(${n})`)
  const hover = ['rest' as const, 'hover' as const, 'focus-visible' as const]
  // the panel is 396 to 402 px wide, wider than the 390 px phone minus the page's 24 px: the shot of any part of it would leave the viewport (gap navigation-menu-phone)
  const widths = [1280, 834]
  const trigger = `[data-slot=navigation-menu-trigger], ${ROOT} > :nth-child(1) > :nth-child(1)`
  const link = `[data-slot=navigation-menu-item]:nth-child(2) > a, ${ROOT} > :nth-child(1) > :nth-child(2)`
  return {
    open: {
      root: { selector: `[data-slot=navigation-menu], ${ROOT}` },
      trigger: { selector: trigger, states: hover },
      link: { selector: link, states: hover },
      panel: { selector: `${panel}, ${CULM_PANEL}`, widths },
      links: { selector: `${ul}, ${LINKS}`, widths },
      first: { selector: `${ul} > :nth-child(1) > a, ${LINKS} > :nth-child(1)`, states: hover, widths, focus: `${ul} > :nth-child(1) > a, ${LINKS} > :nth-child(1) > button` },
      // nova and rhea wrap the two lines in a `flex flex-col` div that is as wide as its text, where the kit's lines fill the link: the boxes differ, the link around them (`first`) is exact
      title: { selector: `${lines(1)}, ${LINKS} > :nth-child(1) > :nth-child(1)`, widths, only: ['new-york'] },
      text: { selector: `${lines(2)}, ${LINKS} > :nth-child(1) > :nth-child(2)`, widths, only: ['new-york'] },
      third: { selector: `${ul} > :nth-child(3) > a, ${LINKS} > :nth-child(3)`, widths },
    },
    closed: {
      root: { selector: `[data-slot=navigation-menu], ${ROOT}` },
      trigger: { selector: trigger, states: hover },
      link: { selector: link, states: hover },
    },
  }
}

export function navigationMenuSuite(style: StyleName, opts: { gap?: PanelGap; todos?: string[] } = {}) {
  return panelSuite('navigation-menu', style, { ...PARTS(style), click: ['main button'], ...opts })
}

/** The pinned cells of the menu's gaps. `chevron`: the closed menu's root and trigger (the chevron's antialiasing); `open`: the open menu's root and its trigger at rest (the chevron, and in nova the trigger's open fill at its corners), light and dark; `hover`: the open trigger under the pointer, light and dark. */
export const navPins = (p: { chevron: number; open: [number, number]; hover: [number, number] }): { gap: PanelGap; todos: string[] } => ({
  gap: (part, cell) => {
    const i = cell.scheme === 'light' ? 0 : 1
    if (part === 'closed root' || part === 'closed trigger') return p.chevron
    if (part === 'root' || (part === 'trigger' && cell.state === 'rest')) return p.open[i]
    if (part === 'trigger' && cell.state === 'hover') return p.hover[i]
    return undefined
  },
  todos: [
    'gap chevron-aa: the chevron is two filled capsules (a shape\'s stroke has butt caps, lucide\'s has round ones), so its antialiased pixels differ from the lucide icon\'s by a few levels: 14 pixels in the closed root and trigger, and the same in the open ones; pinned, not dropped',
    'gap navigation-menu-open-hover: the open trigger under the pointer is shadcn\'s hover fill (`data-[state=open]:hover:bg-accent`, muted in nova and rhea), the kit keeps the open fill (accent/50 or muted/50) because a `when` layer is written after `hover` in core\'s cascade and has no hover of its own; the trigger\'s whole fill (about 4,300 to 4,900 pixels) differs in the hover cells of the open menu, pinned, not dropped',
    'gap navigation-menu-phone: the panel is 392 to 402 px wide and the phone is 390 px: the reference page (static markup at its desktop widths) and the kit both overflow it, so the panel and its links have cells at 1280 and 834 px only',
  ],
})
