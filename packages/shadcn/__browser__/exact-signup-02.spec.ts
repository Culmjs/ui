import { screenSuite, TODO_NEW_PASSWORD, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// New York's signup-02 against packages/base/gate/reference/shadcn/signup-02.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-02', {
  parts: ['name', 'email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  widths: [1280, 1024, 834, 700, 390],
  set: [['src', PLACEHOLDER]],
  todos: [TODO_NEW_PASSWORD, TODO_PROVIDER_LINK],
  pins: {
    'the screen the name input': { 1280: { light: 334, dark: 337 }, 834: { light: 334, dark: 337 }, 700: { light: 432, dark: 433 }, 390: { light: 432, dark: 433 } },
    'the screen': { 1280: { light: 1130, dark: 1132 }, 834: { light: 1130, dark: 1132 }, 700: { light: 1434, dark: 1429 }, 390: { light: 1434, dark: 1429 } },
    'the screen the email input': { 1280: { light: 784, dark: 786 }, 834: { light: 784, dark: 786 }, 700: { light: 990, dark: 983 }, 390: { light: 990, dark: 983 } },
    'the screen the provider button': { 1280: { light: 0, dark: 10837 }, 834: { light: 0, dark: 10836 }, 700: { light: 0, dark: 10836 }, 390: { light: 0, dark: 10836 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
