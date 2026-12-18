import { makePlugin } from './index.ts'

/** The kit in shadcn's Rhea style: `import rhea from '@culmjs/ui-shadcn/rhea'`. */
const rhea: ReturnType<typeof makePlugin> = makePlugin('rhea')
export default rhea
