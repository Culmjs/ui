import { screenSuite, TODO_NEW_PASSWORD } from './exact-style.ts'

// New York's signup-03 against packages/base/gate/reference/shadcn/signup-03.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-03', {
  parts: ['name', 'email', 'password', 'submit', 'prompt'],
  todos: [TODO_NEW_PASSWORD],
  pins: {},
})
