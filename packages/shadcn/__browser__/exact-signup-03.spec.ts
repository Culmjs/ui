import { screenSuite, TODO_NEW_PASSWORD } from './exact-style.ts'

// New York's signup-03 against packages/base/gate/reference/shadcn/signup-03.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-03', {
  parts: ['name', 'email', 'password', 'submit', 'prompt'],
  todos: [TODO_NEW_PASSWORD],
  pins: {
    'the screen the name input': { 1280: { light: 334, dark: 335 }, 834: { light: 334, dark: 335 }, 700: { light: 432, dark: 431 }, 390: { light: 432, dark: 431 } },
    'the screen': { 1280: { light: 1130, dark: 1128 }, 834: { light: 1130, dark: 1128 }, 700: { light: 1434, dark: 1420 }, 390: { light: 1434, dark: 1420 } },
    'the screen the email input': { 1280: { light: 784, dark: 781 }, 834: { light: 784, dark: 781 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
