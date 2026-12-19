import { screenSuite, TODO_PROVIDER_LINK } from './exact-style.ts'

// New York's login-05 against packages/base/gate/reference/shadcn/login-05.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'login-05', {
  parts: ['email', 'submit', 'provider', 'prompt'],
  todos: [TODO_PROVIDER_LINK],
  pins: {},
})
