import { screenSuite } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// New York's signup-02 against packages/base/gate/reference/shadcn/signup-02.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-02', {
  parts: ['name', 'email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  pins: {},
})
