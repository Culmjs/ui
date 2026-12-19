import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK } from './exact-style.ts'

// New York's login-03 against packages/base/gate/reference/shadcn/login-03.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'login-03', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 796, dark: 793 }, 834: { light: 796, dark: 793 }, 700: { light: 1002, dark: 989 }, 390: { light: 1002, dark: 989 } },
    'the screen the email input': { 1280: { light: 784, dark: 781 }, 834: { light: 784, dark: 781 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the provider button': { 1280: { light: 0, dark: 11392 }, 834: { light: 0, dark: 11392 }, 700: { light: 0, dark: 11392 }, 390: { light: 0, dark: 9880 } },
    'the screen the sign up link': { 1280: { light: 335, dark: 342 }, 834: { light: 335, dark: 342 }, 700: { light: 335, dark: 342 }, 390: { light: 335, dark: 342 } },
  },
})
