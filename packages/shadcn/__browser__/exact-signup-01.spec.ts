import { screenSuite, TODO_NEW_PASSWORD } from './exact-style.ts'

// New York's signup-01 against packages/base/gate/reference/shadcn/signup-01.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-01', {
  parts: ['name', 'email', 'password', 'submit', 'button', 'prompt'],
  todos: [TODO_NEW_PASSWORD],
  pins: {
    'the screen the name input': { 1280: { light: 334, dark: 335 }, 834: { light: 334, dark: 335 }, 700: { light: 432, dark: 431 }, 390: { light: 432, dark: 431 } },
    'the screen': { 1280: { light: 1118, dark: 1116 }, 834: { light: 1118, dark: 1116 }, 700: { light: 1422, dark: 1408 }, 390: { light: 1422, dark: 1408 } },
    'the screen the email input': { 1280: { light: 784, dark: 781 }, 834: { light: 784, dark: 781 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the provider button': { 1280: { light: 0, dark: 11431 }, 834: { light: 0, dark: 11431 }, 700: { light: 0, dark: 11431 }, 390: { light: 0, dark: 9919 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
