import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '@culmjs/ui-base'
import { compositionSuite, fails } from './exact-style.ts'

// The rhea item against packages/base/gate/reference/shadcn-rhea/item.html: 1 to 3 the variants default, outline and muted at size default with the icon media; 4 outline at size sm; 5 outline with the default media;
// 6 outline with the image media; 7 the link form (outline, no action).
const suite = compositionSuite('rhea', {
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
  ],
})

// The link form: hover turns the fill ([a]:hover:bg-muted) and focus-visible draws the ring. Core's containers take no link, so the Culm link is laid over the item (the cover): the shot is the cover on the Culm page and the item on the reference.
const LINK = 'main > div > a, main > div > :nth-child(7) > a'
const noOutline = (h: string) => h.replace('</head>', '<style>*:focus-visible{outline:none!important}</style></head>')
// The ring is the link's border and shadow laid over the item's own border: the corners, antialiased twice, are over the gate (hover and rest are exact). Pinned from three runs, the same at every width (gap item-link-focus; New York's is 58 and 52).
test.todo('gap item-link-focus: the link form\'s focus-visible ring is on the item itself in shadcn; the Culm ring is on a link laid over the item (core\'s containers take no link), so its border corners are painted over the item\'s own (rhea: 161 light, 155 dark)')
test('rhea: the link form matches shadcn on hover and focus-visible', { timeout: 240_000 }, async () => {
  const { reference, page } = suite.pages()
  const cells = await gate({ reference: noOutline(reference), culm: noOutline(page), selector: LINK, states: ['hover', 'focus-visible'] })
  assert.equal(cells.length, 12)
  assert.deepEqual(fails(cells, (c) => (c.state === 'focus-visible' ? (c.scheme === 'light' ? 161 : 155) : undefined), 'rhea item link'), [])
})
