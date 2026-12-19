import { formSuite } from './exact-style.ts'

// Nova's form: the submit against packages/base/gate/reference/shadcn-nova/button.html and a failed field with its FieldError against form.html. Exact in every cell (the label gap is forced to 4 px on the reference: gap field-label-gap).
formSuite('nova', { errorGap: 8, todos: [] })
