// The one colour rule: a block names a core colour (COLOURS), a `shadcn-*` palette style, a DANGER value or a DESTRUCTIVE_TINT value. No other style reference, no other literal.
export const COLOURS: readonly string[] = [
  'brand',
  'ink',
  'bg',
  'muted',
  'line',
  'accent',
  'on-accent',
  'deep',
  'on-deep',
  'accentSoft',
]

// Core has no danger colour; white on either reads at 4.5 or more in both schemes.
export const DANGER = { bg: '#dc2626', hover: '#b91c1c', ink: '#ffffff' } as const
