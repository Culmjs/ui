import type { Op } from '@culmjs/core'

// Route (b): the colours a kit block names as {"style": id}. Ids are lowercase with hyphens (camelCase is refused).
// The batch replaces the site's whole colours list, so a site with colours of its own must merge these in by hand.
const colour = (id: string, name: string, value: `#${string}`, darkValue: `#${string}`) => ({
  id,
  name,
  value,
  darkValue,
})

export const tokens: Op[] = [
  {
    op: 'setSiteStyles',
    styles: {
      colors: [
        colour('muted', 'Muted', '#f4f4f5', '#27272a'),
        colour('muted-ink', 'Muted ink', '#71717a', '#a1a1aa'),
        colour('line', 'Line', '#e4e4e7', '#27272a'),
        colour('card', 'Card', '#ffffff', '#18181b'),
        colour('card-ink', 'Card ink', '#18181b', '#fafafa'),
        colour('danger', 'Danger', '#dc2626', '#ef4444'),
        colour('danger-ink', 'Danger ink', '#ffffff', '#fafafa'),
        colour('ring', 'Ring', '#a1a1aa', '#71717a'),
      ],
    },
  },
]
