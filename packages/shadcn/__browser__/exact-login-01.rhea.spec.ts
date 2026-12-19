import { screenSuite } from './exact-style.ts'

// Rhea's login-01 against packages/base/gate/reference/shadcn-rhea/login-01.html. Exact but for the placeholder's weight (gap field-control-weight, pinned).
screenSuite('rhea', 'login-01', {
  todos: ["gap style-font: rhea names Inter, and the gate draws both pages in the system stack, so the text widths are not the live site's"],
  parts: [
    { name: 'the email input', sel: 'input[type=email]', states: ['focus-visible'] },
    { name: 'the login button', sel: 'button[type=submit]', states: ['hover', 'focus-visible'] },
    { name: 'the provider button', sel: 'button[type=button]', states: ['hover'] },
    { name: 'the forgot link', sel: 'form a', states: ['hover', 'focus-visible'] },
    { name: 'the sign up link', sel: 'p a', states: ['hover', 'focus-visible'] },
  ],
})
