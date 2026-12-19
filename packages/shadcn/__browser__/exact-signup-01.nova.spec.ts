import { screenSuite, TODO_NEW_PASSWORD } from './exact-style.ts'

// Nova's signup-01 against packages/base/gate/reference/shadcn-nova/signup-01.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'signup-01', {
  parts: ['name', 'email', 'password', 'submit', 'button', 'prompt'],
  todos: [TODO_NEW_PASSWORD],
  pins: {},
})
