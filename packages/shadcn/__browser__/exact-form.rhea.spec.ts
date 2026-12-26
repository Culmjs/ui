import { formSuite } from './exact-style.ts'

// Rhea's form: the submit against packages/base/gate/reference/shadcn-rhea/button.html and a failed field with its FieldError against form.html. Exact in every cell.
formSuite('rhea', { errorGap: 12, todos: [] })
