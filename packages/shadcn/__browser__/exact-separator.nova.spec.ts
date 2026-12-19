import { separatorSuite } from './exact-style.ts'

// Nova's separator against packages/base/gate/reference/shadcn-nova/separator.html. The class string has no cn-* rule, so the pixels are New York's.
separatorSuite('nova', {
  todos: ["gap separator-self-stretch: Base's vertical separator is `data-vertical:self-stretch` (it fills a row that has no height of its own); a block cannot set its own root's slot, and `FlowSlot.align` (which writes align-self) belongs to the placement, so core needs a style-level align-self or a block-owned root slot; the kit's vertical separator takes `height: fill` (100% of the parent) and needs a parent with a height, as the h-5 row of this page and of shadcn's docs (a bare row gives it 0 px)"],
})
