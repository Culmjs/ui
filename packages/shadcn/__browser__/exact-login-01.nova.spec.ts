import { screenSuite, TODO_FIELD_LABEL_END } from './exact-style.ts'

// Nova's login-01 against packages/base/gate/reference/shadcn-nova/login-01.html, at 1280, 834, 700 and 390 px.
screenSuite('nova', 'login-01', {
  parts: ['email', 'password', 'submit', 'button', 'forgot', 'prompt'],
  todos: [TODO_FIELD_LABEL_END],
  pins: {
    'the screen': { 1280: { light: 784, dark: 785 }, 834: { light: 784, dark: 785 }, 700: { light: 990, dark: 981 }, 390: { light: 990, dark: 981 } },
    'the screen the email input': { 1280: { light: 784, dark: 781 }, 834: { light: 784, dark: 781 }, 700: { light: 990, dark: 977 }, 390: { light: 990, dark: 977 } },
    'the screen the sign up link': { 1280: { light: 335, dark: 342 }, 834: { light: 335, dark: 342 }, 700: { light: 335, dark: 342 }, 390: { light: 335, dark: 342 } },
  },
})
