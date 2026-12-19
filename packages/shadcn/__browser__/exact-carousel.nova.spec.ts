import { carouselSuite } from './exact-carousel.ts'

// nova's carousel against packages/base/gate/reference/shadcn-nova/carousel.html (exact-carousel.ts).
carouselSuite('nova', { pins: { 0: 183, 1: 238, 2: 183, 3: 184, 4: 184, 5: 183 }, todos: ['gap bg-clip-padding: the outline Previous and Next buttons\' 1 px circle differs from shadcn by a few levels in 180 to 240 pixels (the existing gap of shadcn.button, core 1.36 bgClip is not on this pack); the demo, size, spacing and orientation cells are pinned, not dropped'] })
