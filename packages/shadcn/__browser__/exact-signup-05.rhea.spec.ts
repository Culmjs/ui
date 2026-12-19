import { screenSuite } from './exact-style.ts'

// Rhea's signup-05 against packages/base/gate/reference/shadcn-rhea/signup-05.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'signup-05', {
  parts: ['email', 'submit', 'provider', 'prompt'],
  pins: {},
})
