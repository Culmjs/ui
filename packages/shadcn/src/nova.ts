import { makePlugin } from './index.ts'

/** The kit in shadcn's Nova style: `import nova from '@culmjs/ui-shadcn/nova'`. */
const nova: ReturnType<typeof makePlugin> = makePlugin('nova')
export default nova
