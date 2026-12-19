import { ATTACHMENT_GAP, ATTACHMENT_TODO, SHIMMER_TODO, attachmentSuite } from './exact-chat.ts'

// Rhea's attachment against packages/base/gate/reference/shadcn-rhea/ (the New York pages' cells, the style's classes).
attachmentSuite('rhea', { gap: ATTACHMENT_GAP('rhea'), todos: [ATTACHMENT_TODO, SHIMMER_TODO] })
