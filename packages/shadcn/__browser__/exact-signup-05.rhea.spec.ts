import { screenSuite, TODO_PROVIDER_LINK } from './exact-style.ts'

// Rhea's signup-05 against packages/base/gate/reference/shadcn-rhea/signup-05.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'signup-05', {
  parts: ['email', 'submit', 'provider5', 'prompt'],
  todos: [TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 792, dark: 791 }, 834: { light: 792, dark: 791 }, 700: { light: 998, dark: 993 }, 390: { light: 998, dark: 993 } },
    'the screen the email input': { 1280: { light: 784, dark: 783 }, 834: { light: 784, dark: 783 }, 700: { light: 990, dark: 985 }, 390: { light: 990, dark: 985 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
