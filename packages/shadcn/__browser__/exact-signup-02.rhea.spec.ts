import { screenSuite, TODO_NEW_PASSWORD, TODO_PROVIDER_LINK } from './exact-style.ts'
import { PLACEHOLDER } from './photo.ts'

// Rhea's signup-02 against packages/base/gate/reference/shadcn-rhea/signup-02.html, at 1280, 834, 700 and 390 px.
// A chosen difference (the owner, 2026-12-27): shadcn's four fields are invisible here and the kit draws Rhea's own input (`signup02InputFill`, src/styles/screens.ts). The pins of the screen and of the three inputs
// are those fields; that they are seen, and are Rhea's input as on signup-01, is asserted by signup-02-fields.spec.ts.
screenSuite('rhea', 'signup-02', {
  parts: ['name', 'email', 'password', 'submit', 'provider', 'prompt'],
  photo: true,
  widths: [1280, 1024, 834, 700, 390],
  set: [['src', PLACEHOLDER]],
  todos: [TODO_NEW_PASSWORD, TODO_PROVIDER_LINK],
  pins: {
    'the screen': { 1280: { light: 40039, dark: 40081 }, 1024: { light: 40039, dark: 40081 }, 834: { light: 40039, dark: 40081 }, 700: { light: 39997, dark: 40046 }, 390: { light: 39997, dark: 40046 } },
    'the screen the email input': { 1280: { light: 9968, dark: 9981 }, 1024: { light: 9968, dark: 9981 }, 834: { light: 9968, dark: 9981 }, 700: { light: 9951, dark: 9964 }, 390: { light: 9951, dark: 9964 } },
    'the screen the name input': { 1280: { light: 9370, dark: 9371 }, 1024: { light: 9370, dark: 9371 }, 834: { light: 9370, dark: 9371 }, 700: { light: 9345, dark: 9351 }, 390: { light: 9345, dark: 9353 } },
    'the screen the password input': { 1280: { light: 9420, dark: 10046 }, 1024: { light: 9422, dark: 10046 }, 834: { light: 9422, dark: 10046 }, 700: { light: 9422, dark: 10046 }, 390: { light: 9422, dark: 10046 } },
    'the screen the sign up link': { 1280: { light: 290, dark: 298 }, 1024: { light: 290, dark: 298 }, 834: { light: 290, dark: 298 }, 700: { light: 290, dark: 298 }, 390: { light: 290, dark: 298 } },
  },
})
