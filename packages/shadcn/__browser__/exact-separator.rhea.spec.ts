import { separatorSuite } from './exact-style.ts'

// Rhea's separator against packages/base/gate/reference/shadcn-rhea/separator.html. The class string has no cn-* rule, so the pixels are New York's.
separatorSuite('rhea', {
  todos: ["gap separator-self-stretch: Base's vertical separator is `data-vertical:self-stretch` (it fills a row that has no height of its own); core has no align-self decl, so the kit's vertical separator takes `height: fill` (100% of the parent) and needs a parent with a height, as the h-5 row of this page and of shadcn's docs (a bare row gives it 0 px)"],
})
