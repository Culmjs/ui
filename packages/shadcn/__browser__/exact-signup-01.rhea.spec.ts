import { screenSuite } from './exact-style.ts'

// Rhea's signup-01 against packages/base/gate/reference/shadcn-rhea/signup-01.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'signup-01', {
  parts: ['name', 'email', 'password', 'submit', 'button', 'prompt'],
  pins: {},
})
