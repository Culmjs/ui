import { screenGap, screenSuite } from './exact-style.ts'

// New York's login-01 against packages/base/gate/reference/shadcn/login-01.html.
// The provider button is the outline button: its dark hover fill (dark:hover:bg-input/50) is the button's gap dark-after-state (exact-button.spec.ts), pinned here at the screen's count.
screenSuite('new-york', 'login-01', {
  gap: screenGap({ 'the screen the provider button': { dark: 11485 } }),
  todos: ["gap dark-after-state: the outline button's dark hover fill is set in core's dark layer, which is written after the hover layer (the login-01 provider button in New York, dark, hover: pinned at 11,485 px)"],
  parts: [
    { name: 'the email input', sel: 'input[type=email]', states: ['focus-visible'] },
    { name: 'the login button', sel: 'button[type=submit]', states: ['hover', 'focus-visible'] },
    { name: 'the provider button', sel: 'button[type=button]', states: ['hover'] },
    { name: 'the forgot link', sel: 'form a', states: ['hover', 'focus-visible'] },
    { name: 'the sign up link', sel: 'p a', states: ['hover', 'focus-visible'] },
  ],
})
