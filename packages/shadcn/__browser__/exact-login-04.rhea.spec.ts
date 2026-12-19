import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Rhea's login-04 against packages/base/gate/reference/shadcn-rhea/login-04.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'login-04', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK],
  pins: {},
})
