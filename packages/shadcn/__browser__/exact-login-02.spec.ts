import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK, TODO_LG_EDGE } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// New York's login-02 against packages/base/gate/reference/shadcn/login-02.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'login-02', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  photo: true,
  set: [['image', PLACEHOLDER]],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK, TODO_LG_EDGE],
  pins: {},
})
