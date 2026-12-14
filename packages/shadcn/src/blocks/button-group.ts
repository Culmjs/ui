import type { BlockDef, Node, Setting } from '@culmjs/core'
import { buttonStyle, secondary } from './button.ts'

// buttonStyle takes its radius from the look (--s-btn-radius, else --s-radius), which a node cannot read, and an explicit radius overrides it.
// So the joined ends carry a concrete 10 px, the corners of every kit theme, whatever the look's corners.
// Measured alternative, refused: a card-surface root with overflow clip rounds with the look, but clips the buttons' keyboard focus ring (about 5 px of ~500 changed pixels left at an end button).
const R = 10
const radii: NonNullable<NonNullable<Node['style']>['base']>['radius'][] = [[R, 0, 0, R], 0, [0, R, R, 0]]

// A link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
const button = (i: number): Node => ({
  id: `b${i}`,
  kind: 'button',
  name: `Button ${i}`,
  slot: {},
  props: { label: `Button ${i}`, link: { page: '/' } },
  style: {
    base: { ...structuredClone(buttonStyle.base), bg: secondary.bg, color: secondary.color, radius: radii[i - 1] },
    hover: { bg: secondary.hoverBg },
  },
})

const settings = (i: number): Setting[] => [
  { key: `label${i}`, label: `Label ${i}`, type: 'text', actions: [{ do: 'set', path: `b${i}.props.label` }] },
  { key: `link${i}`, label: `Link ${i}`, type: 'link', actions: [{ do: 'set', path: `b${i}.props.link` }] },
]

export const buttonGroup: BlockDef = {
  id: 'shadcn.button-group',
  version: 1,
  name: 'Button group',
  category: 'actions',
  guide:
    'Three joined buttons in a row. Safe in a surface: the profile needs the row and button kinds, and shadcn.button-group in blocks. Settings label1..3 and link1..3. A link is {url}, {page} or {email}, never a bare string. Ends are 10 px round whatever the corners of the look. Links default to the home page: no link is a dead anchor on a site. To give a button an action in a surface, first clear its link with setProps {link: null} (else surface.buttonAction).',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: { id: 'root', kind: 'row', name: 'Button group', slot: {}, style: { base: { gap: 0 }, phone: { direction: 'row' } }, children: [1, 2, 3].map(button) },
    },
  ],
  settings: [1, 2, 3].flatMap(settings),
}
