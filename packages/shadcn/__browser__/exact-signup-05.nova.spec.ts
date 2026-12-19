import { screenSuite, TODO_PROVIDER_LINK } from './exact-style.ts'

// Nova's signup-05 against packages/base/gate/reference/shadcn-nova/signup-05.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'signup-05', {
  parts: ['email', 'submit', 'provider', 'prompt'],
  todos: [TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 792, dark: 799 }, 834: { light: 792, dark: 799 }, 700: { light: 998, dark: 998 }, 390: { light: 998, dark: 998 } },
    'the screen the email input': { 1280: { light: 784, dark: 786 }, 834: { light: 784, dark: 786 }, 700: { light: 990, dark: 983 }, 390: { light: 990, dark: 983 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
