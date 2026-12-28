import { calendar } from './lib/calendar.ts'
import type { Mount } from './types.ts'

const mount: Mount = (el, settings) => calendar(el, settings).off
export default mount
