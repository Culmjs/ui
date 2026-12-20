import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK } from './exact-style.ts'

// Rhea's login-03 against packages/base/gate/reference/shadcn-rhea/login-03.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'login-03', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 796, dark: 791 }, 834: { light: 796, dark: 791 }, 700: { light: 1002, dark: 989 }, 390: { light: 1002, dark: 989 } },
    'the screen the email input': { 1280: { light: 784, dark: 779 }, 834: { light: 784, dark: 779 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the sign up link': { 1280: { light: 335, dark: 342 }, 834: { light: 335, dark: 342 }, 700: { light: 335, dark: 342 }, 390: { light: 335, dark: 342 } },
  },
})
