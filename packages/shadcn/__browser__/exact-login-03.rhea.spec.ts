import { screenSuite } from './exact-style.ts'

// Rhea's login-03 against packages/base/gate/reference/shadcn-rhea/login-03.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'login-03', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  pins: {},
})
