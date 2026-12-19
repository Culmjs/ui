import { screenSuite, TODO_PROVIDER_LINK } from './exact-style.ts'

// Nova's login-05 against packages/base/gate/reference/shadcn-nova/login-05.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'login-05', {
  parts: ['email', 'submit', 'provider', 'prompt'],
  todos: [TODO_PROVIDER_LINK],
  pins: {},
})
