import { panelSuite, type Part, type PanelGap } from './exact-panel.ts'
import type { StyleName } from '../src/styles/index.ts'

// The exact spec of shadcn.navigation-menu in a style: the kit's open menu (Getting started) against reference/<style>/navigation-menu-open.html, and the closed menu against navigation-menu.html (the docs' "With Viewport" example, two items).
// Reference: nav > [div > ul > li(trigger), li(link)] and, new-york and nova, the viewport (the panel) in the nav; rhea's popup is a sibling of the nav. Culm: block root (the nav) > [list > [trigger, link], panel > links > three links].
// the reference's root is the `data-slot` nav one `div` shallower than Culm's: a Culm selector that did not exclude it would match the reference's own boxes (the `ul` for the trigger)
const ROOT = 'main > div > :nth-child(1):not([data-slot])'
const CULM_PANEL = `${ROOT} > :nth-child(2)`
const LINKS = `${CULM_PANEL} > :nth-child(1)`

export const PARTS = (style: StyleName): { open: Record<string, Part>; closed: Record<string, Part> } => {
  const base = style !== 'new-york' // nova and rhea are Base UI's files: a popup beside the nav; new-york's is Radix's viewport inside it
  const panel = base ? '[data-slot=navigation-menu-popup]' : '[data-slot=navigation-menu-viewport]'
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
      first: { selector: `${ul} > :nth-child(1) > a, ${LINKS} > :nth-child(1)`, states: hover, widths, focus: `${ul} > :nth-child(1) > a, ${LINKS} > :nth-child(1) > a` },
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

/** The pinned cells of the menu's gaps (light and dark, each the widest of the three widths). `chevron`: the closed menu's root and trigger, the chevron's antialiasing; `open`: the open menu's root and trigger at rest and hover (the same chevron); `focusOpen`: the open trigger at keyboard focus (Nova and Rhea: shadcn's open fill wins over focus, the kit's focus fill shows through); `link`: the Documentation link's ring. */
export const navPins = (p: { chevron: number; open: [number, number]; focusOpen?: [number, number]; link?: [number, number]; first?: [number, number]; hoverOpen?: number }): { gap: PanelGap; todos: string[] } => ({
  gap: (part, cell) => {
    const i = cell.scheme === 'light' ? 0 : 1
    // the trigger now opens its panel on a hover or a focus, as shadcn's does (core's `openOn`): the closed trigger's hover and focus-visible cells then show the open fill (New York: `hoverOpen`), and its dark rest cell is read while the chevron is still turning back (gap popup-chevron-late: 33 px in all styles)
    if (part === 'closed root' || part === 'closed trigger') return cell.scheme === 'dark' && cell.state === 'rest' ? Math.max(p.chevron, 33) : cell.state !== 'rest' && p.hoverOpen ? Math.max(p.chevron, p.hoverOpen) : p.chevron
    if (part === 'trigger' && cell.state === 'focus-visible' && p.focusOpen) return p.focusOpen[i]
    if (part === 'root' || part === 'trigger') return p.open[i]
    if (part === 'link' && cell.state === 'focus-visible') return p.link?.[i]
    if (part === 'first' && cell.state === 'focus-visible') return p.first?.[i]
    return undefined
  },
  todos: [
    'gap shape-stroke-caps: the chevron is two filled capsules (a shape\'s stroke has butt caps, lucide\'s has round ones; a button cannot hold an `icon` node), so its antialiased pixels differ from the lucide icon\'s by a few levels: 14 pixels in the closed root and trigger, and the same in the open ones; pinned, not dropped',
    'gap navigation-menu-open-focus: Nova\'s and Rhea\'s open trigger at keyboard focus keeps the 50% open fill in shadcn (`data-popup-open:bg-muted/50` wins over `focus:bg-muted`); the kit\'s focus layer fills it whole under the open gradient, so the fill differs (about 4,300 to 4,500 pixels): pinned. New York is exact at keyboard focus; after a mouse click its open trigger keeps the full fill in shadcn while it has focus, and the kit does not',
    'gap navigation-menu-phone: the panel is 392 to 402 px wide and the phone is 390 px: the reference page (static markup at its desktop widths) and the kit both overflow it, so the panel and its links have cells at 1280 and 834 px only',
  ],
})
