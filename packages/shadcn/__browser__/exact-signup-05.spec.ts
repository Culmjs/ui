import { screenSuite, TODO_PROVIDER_LINK } from './exact-style.ts'

// New York's signup-05 against packages/base/gate/reference/shadcn/signup-05.html, at 1280, 834, 700 and 390 px.
screenSuite('new-york', 'signup-05', {
  parts: ['email', 'submit', 'provider5', 'prompt'],
  todos: [TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 845, dark: 839 }, 834: { light: 845, dark: 839 }, 700: { light: 1051, dark: 1038 }, 390: { light: 998, dark: 990 } },
    'the screen the email input': { 1280: { light: 784, dark: 783 }, 834: { light: 784, dark: 783 }, 700: { light: 990, dark: 982 }, 390: { light: 990, dark: 982 } },
    'the screen the provider button': { 1280: { light: 53, dark: 5934 }, 834: { light: 53, dark: 5934 }, 700: { light: 53, dark: 5934 }, 390: { light: 0, dark: 11603 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
