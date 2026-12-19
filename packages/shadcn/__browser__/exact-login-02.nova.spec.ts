import { screenSuite } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Nova's login-02 against packages/base/gate/reference/shadcn-nova/login-02.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'login-02', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  pins: {},
})
