import { screenSuite, TODO_NEW_PASSWORD, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Rhea's signup-04 against packages/base/gate/reference/shadcn-rhea/signup-04.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'signup-04', {
  parts: ['email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  set: [['src', PLACEHOLDER]],
  todos: [TODO_NEW_PASSWORD, TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 784, dark: 779 }, 834: { light: 784, dark: 779 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the email input': { 1280: { light: 784, dark: 779 }, 834: { light: 784, dark: 779 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 301, dark: 306 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
