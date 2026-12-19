import { screenSuite, TODO_FIELD_LABEL_END } from './exact-style.ts'

// New York's login-01 against packages/base/gate/reference/shadcn/login-01.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'login-01', {
  parts: ['email', 'password', 'submit', 'button', 'forgot', 'prompt'],
  todos: [TODO_FIELD_LABEL_END],
  pins: {},
})
