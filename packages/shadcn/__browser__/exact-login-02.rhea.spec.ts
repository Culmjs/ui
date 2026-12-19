import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK, TODO_LG_EDGE } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Rhea's login-02 against packages/base/gate/reference/shadcn-rhea/login-02.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'login-02', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK, TODO_LG_EDGE],
  pins: {},
})
