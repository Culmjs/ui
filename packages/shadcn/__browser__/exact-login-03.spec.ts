import { screenSuite } from './exact-style.ts'

// New York's login-03 against packages/base/gate/reference/shadcn/login-03.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'login-03', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  pins: {},
})
