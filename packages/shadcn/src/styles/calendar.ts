import type { StyleName } from './index.ts'

// shadcn.calendar: the numbers of each style. new-york is new-york-v4 ui/calendar.tsx; nova and rhea are bases/base/ui/calendar.tsx with registry/styles/style-<name>.css (.cn-calendar*), all at c666d3cf. radius-md is 8, radius-lg 10, radius-2xl 18.
// Read on the live site, 2026-12-28: New York (view/new-york-v4) and Nova (the docs page). Nova's live page draws no dropdown box although the pinned style css has one (.cn-calendar-dropdown-root, .cn-calendar-caption-label): the live page is followed. Rhea has no live view, so it is the pinned source.
export type CalendarValues = {
  /** p-3, nova p-2 */
  pad: number
  /** --cell-size */
  cell: number
  /** --cell-radius: today, the ends of a range, the track */
  cellRadius: number
  /** the day button's own corner (Button's rounded-md, -lg, -2xl): a chosen day */
  dayRadius: number
  /** today and the track: bg-accent in New York, bg-muted in Nova and Rhea */
  soft: 'accent' | 'muted'
  /** the alpha of the hover fill in dark (dark:hover:bg-muted/50) */
  ring: 'ring-50' | 'ring-30'
  /** the caption dropdown's box: New York's and Rhea's height and side padding; border colour (null: none) and shadow-xs */
  dropdown: { height: number; left: number; right: number; border: 'input' | 'clear' | null; shadow: boolean }
}

export const calendarValues: Record<StyleName, CalendarValues> = {
  'new-york': { pad: 12, cell: 32, cellRadius: 8, dayRadius: 8, soft: 'accent', ring: 'ring-50', dropdown: { height: 34, left: 8, right: 4, border: 'input', shadow: true } },
  nova: { pad: 8, cell: 28, cellRadius: 8, dayRadius: 10, soft: 'muted', ring: 'ring-50', dropdown: { height: 20, left: 0, right: 0, border: null, shadow: false } },
  rhea: { pad: 12, cell: 32, cellRadius: 18, dayRadius: 18, soft: 'muted', ring: 'ring-30', dropdown: { height: 34, left: 12, right: 8, border: 'clear', shadow: false } },
}
