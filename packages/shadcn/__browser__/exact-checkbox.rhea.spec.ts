import { checkboxSuite } from './exact-tick.ts'

checkboxSuite('rhea', { todos: ['gap checkbox-transition-shadow: shadcn\'s checkbox is `transition-shadow`, so only the focus ring eases and the fill and border change at once; core\'s `transition.what` takes none of its own for a shadow, so the kit writes `all` 150 ms and the fill fades (style-opening.spec.ts asserts the fade)', 'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec'] })
