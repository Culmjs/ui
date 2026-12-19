import { screenSuite, TODO_NEW_PASSWORD, TODO_PROVIDER_LINK, TODO_LG_EDGE } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Rhea's signup-02 against packages/base/gate/reference/shadcn-rhea/signup-02.html, at 1280, 834, 700 and 390 px.
screenSuite('rhea', 'signup-02', {
  parts: ['name', 'email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  set: [['src', PLACEHOLDER]],
  todos: [TODO_NEW_PASSWORD, TODO_PROVIDER_LINK, TODO_LG_EDGE],
  pins: {
    'the screen the name input': { 1280: { light: 334, dark: 339 }, 834: { light: 334, dark: 339 }, 700: { light: 432, dark: 435 }, 390: { light: 432, dark: 435 } },
    'the screen': { 1280: { light: 1130, dark: 1134 }, 834: { light: 1130, dark: 1134 }, 700: { light: 1434, dark: 1431 }, 390: { light: 1434, dark: 1431 } },
    'the screen the email input': { 1280: { light: 784, dark: 783 }, 834: { light: 784, dark: 783 }, 700: { light: 990, dark: 984 }, 390: { light: 990, dark: 984 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
