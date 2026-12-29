import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { gate, MAX_OVER, type State } from '@culmjs/ui-base'
import type { StyleName } from '../src/styles/index.ts'
import { figures } from './pins.ts'
import { popupPage, refPage } from './exact-anchored.ts'
import { CONTEXT_MENUS } from '../../base/gate/pages-small.ts'

// shadcn.context-menu against packages/base/gate/reference/shadcn[-<style>]/context-menu.html: the area, and each look's menu at rest and with its first item focused, at 1280, 834 and 390 px, light and dark.
// The kit's focused row draws a 1 px ring of its own fill around it (menu-item.ts: core refuses a button with no focus mark; 320 px of edge): taken off here, so the rest of the focused menu is compared exactly.
// The menu is reached without the module, by the area's Actions button, and put at a whole-pixel place (it has no anchor): the panel's pixels are the same however it was placed (its place is context-menu-behaviour.spec.ts's).
/** The cells over the gate, each a named gap: icons drawn as shapes end their strokes otherwise (shape-stroke-caps: icons, destructive), New York's radio dot is 8 px where lucide's circle draws 7.3 (menu-radio-dot: radio, default),
 * and a few pixels on the check marks' edges (default, checkboxes, radio, rtl): the panel has no `anchor` (its rules put the default look over a page's css), and Chrome smooths a mark in an anchored layer otherwise. The sub trigger's chevron in New York's default and rtl menus is a filled outline inside the button (dropdown-menu.ts `litTrigger`), whose edges Chrome smooths otherwise than the icon's stroke. Widths of 1280, 834, 390 repeat. */
const three = (...n: number[]) => [...n, ...n, ...n]
const PINS: Partial<Record<StyleName, Record<string, number[]>>> = {
  'new-york': { default: three(45, 45, 45, 45), icons: three(61, 59), checkboxes: three(14, 14), radio: three(68, 68), destructive: three(46, 45, 52, 47), rtl: three(55, 55) },
  nova: { default: three(12, 12, 16, 16), icons: three(69, 75), checkboxes: three(14, 18), radio: three(14, 18), destructive: three(56, 55, 59, 59), rtl: three(14, 18) },
  rhea: { default: three(14, 14, 17, 17), icons: three(69, 74), checkboxes: three(14, 17), radio: three(14, 17), destructive: three(56, 55, 58, 58), rtl: three(14, 17) },
}

export function contextMenuSuite(style: StyleName) {
  let reference = ''
  before(async () => void (reference = await refPage(style, 'context-menu')))
  // the focused row's shortcut keeps the muted colour in the kit (gap menu-shortcut-focus-colour): taken off the reference so the rest of the row is compared
  const only = (n: string) => reference.replace('</head>', `<style>main > div > :not(${n}){display:none!important}[data-slot="context-menu-shortcut"]{color:var(--muted-foreground)!important}</style></head>`)
  const check = async (opts: Parameters<typeof gate>[0], pins?: number[]) => {
    const cells = await gate(opts)
    assert.equal(cells.length, 6 * opts.states.length)
    if (pins) figures(cells, pins)
    else assert.deepEqual(cells.filter((c) => c.over > MAX_OVER), [])
  }
  const page = (look: string) => popupPage(style, { block: 'shadcn.context-menu', blocks: [{ look }] })

  test(`${style} context menu: the area matches shadcn`, { timeout: 240_000 }, async () => {
    // the Actions button is the kit's own (out of sight until the keyboard reaches it)
    const culm = page('default').replace('</head>', '<style>[command="toggle-popover"][commandfor$="p1.panel"]{display:none!important}</style></head>')
    await check({ reference: only('[data-slot="context-menu-trigger"]'), culm, selector: '[data-slot="context-menu-trigger"], [data-s-side]', states: ['rest'] })
  })

  CONTEXT_MENUS.forEach(([look], i) => {
    const cell = `[data-cell="${i + 1}"]`
    test(`${style} context menu: the ${look} menu matches shadcn`, { timeout: 240_000 }, async () => {
      // the icons and checkboxes menus start with no plain item to focus
      const states: State[] = look === 'icons' || look === 'checkboxes' || look === 'radio' || look === 'rtl' ? ['rest'] : ['rest', 'focus-visible']
      await check({ reference: only(cell), culm: page(look).replace('</head>', `<style>[data-s-side]{opacity:0;aspect-ratio:auto;height:${style === 'new-york' ? 150 : 180}px}[data-i] > [popover]{inset:30px auto auto 30px!important;margin:0!important}[popover] button:focus{box-shadow:none!important}</style></head>`), selector: `${cell} > [role="menu"], [data-i] > [popover]`, focus: `${cell} [data-first], [popover] > div:first-of-type > button`, click: ['[command="toggle-popover"][commandfor$="p1.panel"]'], states }, PINS[style]?.[look])
    })
  })

  test(`${style} context menu: the open submenu matches shadcn`, { timeout: 240_000 }, async () => {
    const cell = `[data-cell="${CONTEXT_MENUS.length + 1}"]`
    // the menu behind it is taken off: its shadow shows around the submenu's corners
    const culm = page('submenu').replace('</head>', `<style>[data-s-side]{opacity:0;aspect-ratio:auto;height:${style === 'new-york' ? 150 : 180}px}[data-i] > [popover]{inset:30px auto auto 30px!important;margin:0!important}[id$="p1.panel"]{box-shadow:none!important;background:transparent!important;border-color:transparent!important}[commandfor$="p1.subpanel"]{background:transparent!important}[id$="p1.panel"] > div{background:transparent!important}</style></head>`)
    await check({ reference: only(cell), culm, selector: `${cell} > [role="menu"], [id$="p1.subpanel"]`, click: ['[command="toggle-popover"][commandfor$="p1.panel"]', '[commandfor$="p1.subpanel"]'], states: ['rest'] })
  })
}
