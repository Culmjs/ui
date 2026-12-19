import { screenSuite } from './exact-style.ts'

// New York's signup-01 against packages/base/gate/reference/shadcn/signup-01.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-01', {
  parts: ['name', 'email', 'password', 'submit', 'button', 'prompt'],
  pins: {},
})
