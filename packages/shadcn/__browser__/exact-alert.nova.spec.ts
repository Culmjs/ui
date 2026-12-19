import { alertSuite } from './exact-s1.ts'

// Nova's alert against packages/base/gate/reference/shadcn-nova/alert.html.
alertSuite('nova', { todos: [
  "gap alert-action: Base's AlertAction (an absolute button at the top right, has-data-[slot=alert-action]:pr-18 on the alert) is not in the kit's alert: it has no action slot, in any style; the page has no such cell",
  "gap text-pretty: the description's md:text-pretty (768 px and up) is drawn as the browser's default wrap: core has no text-wrap: pretty (text-balance below 768 px is the md layer's balance)",
] })
