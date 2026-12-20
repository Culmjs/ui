import { screenSuite, TODO_NEW_PASSWORD } from './exact-style.ts'

// Rhea's signup-01 against packages/base/gate/reference/shadcn-rhea/signup-01.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'signup-01', {
  parts: ['name', 'email', 'password', 'submit', 'button', 'prompt'],
  todos: [TODO_NEW_PASSWORD],
  pins: {
    'the screen': { 1280: { light: 1118, dark: 1113 }, 834: { light: 1118, dark: 1113 }, 700: { light: 1420, dark: 1411 }, 390: { light: 1420, dark: 1411 } },
    'the screen the email input': { 1280: { light: 784, dark: 779 }, 834: { light: 784, dark: 779 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the name input': { 1280: { light: 334, dark: 334 }, 834: { light: 334, dark: 334 }, 700: { light: 430, dark: 434 }, 390: { light: 430, dark: 434 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
