import { menubarSuite } from './exact-menubar.ts'

// Nova's menubar against packages/base/gate/reference/shadcn-nova/menubar-open.html and menubar.html.
// The content is `bg-popover/70` over `before:backdrop-blur-2xl backdrop-saturate-150`: the kit draws the same fill over `backdropBlur` 40 (without it 27 pixels were over), and 12 pixels of the bottom corners' antialiasing are still 3 to 4 levels lighter in shadcn's (light scheme only; the dark scheme is exact). Pinned at the measured count, not dropped (`CULM_PINS=1` prints it).
const PINS: Record<string, number> = { content: 12, after: 12 }
menubarSuite('nova', {
  gap: (part, cell) => (cell.scheme === 'light' ? PINS[part] : undefined),
  todos: ['gap menu-corner-aa: the open menu\'s bottom corners (the content, and the last row that holds them) differ from shadcn\'s by 3 or 4 levels in 12 pixels in the light scheme: shadcn blurs the page behind the translucent content in a `before:` layer (`backdrop-blur-2xl backdrop-saturate-150`) whose edge is antialiased over the ring and the shadow; the kit\'s `backdropBlur` 40 on the content itself draws the corners' + ' closer (27 pixels before) and core has no saturate'],
})
