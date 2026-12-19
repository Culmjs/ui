import { screenSuite, TODO_NEW_PASSWORD, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// New York's signup-04 against packages/base/gate/reference/shadcn/signup-04.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-04', {
  parts: ['email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  todos: [TODO_NEW_PASSWORD, TODO_PROVIDER_LINK],
  pins: {},
})
