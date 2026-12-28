import { calendar } from './lib/calendar.ts'

// shortcut: the foundation's `Mount` type (islands/types.ts) arrives with the merge
const mount = (el: HTMLElement, settings: Record<string, unknown>) => calendar(el, settings).off
export default mount
