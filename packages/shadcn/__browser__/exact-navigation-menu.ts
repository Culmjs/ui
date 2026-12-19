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
  const hover = ['rest' as const, 'hover' as const]
  const trigger = `[data-slot=navigation-menu-trigger], ${ROOT} > :nth-child(1) > :nth-child(1)`
  const link = `[data-slot=navigation-menu-item]:nth-child(2) > a, ${ROOT} > :nth-child(1) > :nth-child(2)`
  return {
    open: {
      root: { selector: `[data-slot=navigation-menu], ${ROOT}` },
      trigger: { selector: trigger, states: hover },
      link: { selector: link },
      panel: { selector: `${panel}, ${CULM_PANEL}` },
      links: { selector: `${ul}, ${LINKS}` },
      first: { selector: `${ul} > :nth-child(1) > a, ${LINKS} > :nth-child(1)`, states: hover },
      title: { selector: `${lines(1)}, ${LINKS} > :nth-child(1) > :nth-child(1)` },
      text: { selector: `${lines(2)}, ${LINKS} > :nth-child(1) > :nth-child(2)` },
      third: { selector: `${ul} > :nth-child(3) > a, ${LINKS} > :nth-child(3)` },
    },
    closed: {
      root: { selector: `[data-slot=navigation-menu], ${ROOT}` },
      trigger: { selector: trigger, states: hover },
      link: { selector: link },
    },
  }
}

export function navigationMenuSuite(style: StyleName, opts: { gap?: PanelGap; todos?: string[] } = {}) {
  return panelSuite('navigation-menu', style, { ...PARTS(style), click: ['main button'], ...opts })
}
