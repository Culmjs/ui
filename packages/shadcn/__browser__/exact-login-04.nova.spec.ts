import { screenSuite } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Nova's login-04 against packages/base/gate/reference/shadcn-nova/login-04.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'login-04', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  pins: {},
})
