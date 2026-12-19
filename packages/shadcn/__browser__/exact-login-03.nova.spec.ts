import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK } from './exact-style.ts'

// Nova's login-03 against packages/base/gate/reference/shadcn-nova/login-03.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'login-03', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK],
  pins: {},
})
