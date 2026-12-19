import { ATTACHMENT_GAP, ATTACHMENT_TODO, SHIMMER_TODO, attachmentSuite } from './exact-chat.ts'

// Nova's attachment against packages/base/gate/reference/shadcn-nova/ (the New York pages' cells, the style's classes).
attachmentSuite('nova', { gap: ATTACHMENT_GAP('nova'), todos: [ATTACHMENT_TODO, SHIMMER_TODO] })
