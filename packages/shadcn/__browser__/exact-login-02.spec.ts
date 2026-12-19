import { screenSuite, TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// New York's login-02 against packages/base/gate/reference/shadcn/login-02.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'login-02', {
  parts: ['email', 'password', 'submit', 'provider', 'forgot', 'prompt'],
  photo: true,
  widths: [1280, 1024, 834, 700, 390],
  set: [['src', PLACEHOLDER]],
  todos: [TODO_FIELD_LABEL_END, TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 796, dark: 795 }, 1024: { light: 796, dark: 795 }, 834: { light: 796, dark: 795 }, 700: { light: 1002, dark: 994 }, 390: { light: 1002, dark: 994 } },
    'the screen the email input': { 1280: { light: 784, dark: 783 }, 1024: { light: 784, dark: 783 }, 834: { light: 784, dark: 783 }, 700: { light: 990, dark: 982 }, 390: { light: 990, dark: 982 } },
    'the screen the provider button': { 1280: { light: 0, dark: 10880 }, 1024: { light: 0, dark: 10878 }, 834: { light: 0, dark: 10878 }, 700: { light: 0, dark: 10878 }, 390: { light: 0, dark: 10878 } },
    'the screen the sign up link': { 1280: { light: 335, dark: 342 }, 1024: { light: 335, dark: 342 }, 834: { light: 335, dark: 342 }, 700: { light: 335, dark: 342 }, 390: { light: 335, dark: 342 } },
  },
})
