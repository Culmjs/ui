import { screenSuite, TODO_NEW_PASSWORD, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// New York's signup-04 against packages/base/gate/reference/shadcn/signup-04.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-04', {
  parts: ['email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  set: [['src', PLACEHOLDER]],
  todos: [TODO_NEW_PASSWORD, TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 784, dark: 781 }, 834: { light: 784, dark: 781 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the email input': { 1280: { light: 784, dark: 781 }, 834: { light: 784, dark: 781 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the provider button': { 1280: { light: 0, dark: 4040 }, 834: { light: 0, dark: 3176 }, 700: { light: 0, dark: 3464 }, 390: { light: 0, dark: 2960 } },
    'the screen the sign up link': { 1280: { light: 301, dark: 306 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
