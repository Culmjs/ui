import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '@culmjs/ui-base'
import { compositionSuite, fails } from './exact-style.ts'

// The nova item against packages/base/gate/reference/shadcn-nova/item.html: 1 to 3 the variants default, outline and muted at size default with the icon media; 4 outline at size sm; 5 outline with the default media;
// 6 outline with the image media; 7 the link form (outline, no action); 8 outline at size sm with the image media (a 32 px picture); 9 outline with a 92-character title (it wraps: no clamp); 10 and 11 outline at size xs with the icon and the image media.
const suite = compositionSuite('nova', {
  block: 'shadcn.item',
  page: 'item',
  photo: true,
  cells: [
    { name: 'default variant', look: 'icon', set: [['variant', 'default'], ['size', 'default']] },
    { name: 'outline variant', look: 'icon', set: [['variant', 'outline'], ['size', 'default']] },
    { name: 'muted variant', look: 'icon', set: [['variant', 'muted'], ['size', 'default']] },
    { name: 'outline, size sm', look: 'icon', set: [['variant', 'outline'], ['size', 'sm']] },
    { name: 'outline, default media', look: 'default', set: [['variant', 'outline'], ['size', 'default']] },
    { name: 'outline, image media', look: 'image', set: [['variant', 'outline'], ['size', 'default'], ['src', 'https://photo.test/p.png']] },
    { name: 'link form', look: 'icon', set: [['variant', 'outline'], ['size', 'default'], ['linked', 'link']] },
    { name: 'outline, size sm, image media', look: 'image', set: [['variant', 'outline'], ['size', 'sm'], ['src', 'https://photo.test/p.png']], alone: true },
    { name: 'outline, long title', look: 'icon', set: [['variant', 'outline'], ['size', 'default'], ['title', 'A very long project update title that goes on and on until it has to wrap onto a second line']], alone: true },
    { name: 'outline, size xs', look: 'icon', set: [['variant', 'outline'], ['size', 'xs']], alone: true },
    { name: 'outline, size xs, image media', look: 'image', set: [['variant', 'outline'], ['size', 'xs'], ['src', 'https://photo.test/p.png']], alone: true },
  ],
})

// The link form: hover turns the fill ([a]:hover:bg-muted) and focus-visible draws the ring. Core's containers take no link, so the Culm link is laid over the item (the cover): the shot is the cover on the Culm page and the item on the reference.
const LINK = 'main > div > a, main > div > :nth-child(7) > a'
const noOutline = (h: string) => h.replace('</head>', '<style>*:focus-visible{outline:none!important}</style></head>')
// The ring is `focusWithin` on the item, written by the `link` option, as shadcn's is on the item itself: exact. Limit: `:focus-within` also shows on a mouse press on the link, where shadcn's `focus-visible` does not.
test('nova: the link form matches shadcn on hover and focus-visible (the ring is focusWithin)', { timeout: 240_000 }, async () => {
  const { reference, page } = suite.pages()
  const cells = await gate({ reference: noOutline(reference), culm: noOutline(page), selector: LINK, states: ['hover', 'focus-visible'] })
  assert.equal(cells.length, 12)
  assert.deepEqual(fails(cells, () => undefined, 'nova item link'), [])
})
