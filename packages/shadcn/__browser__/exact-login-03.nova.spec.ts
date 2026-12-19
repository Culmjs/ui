import { screenSuite } from './exact-style.ts'

// Nova's login-03 against packages/base/gate/reference/shadcn-nova/login-03.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'login-03', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  pins: {},
})
