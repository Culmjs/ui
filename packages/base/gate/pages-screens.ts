// The page recipes of the screens (login-01 to login-05, signup-01 to signup-05), kept apart from build-style-reference.ts so the lanes that add pages do not edit the same lines.
// build-style-reference.ts merges `SCREEN_PAGES` into `PAGES`. Types only are imported from it (no cycle at run time).
// The markup is the screen's own (apps/v4/registry/new-york-v4/blocks/<name>, or bases/base/blocks/<name> for Nova and Rhea: the same file but for its imports) over the style's parts: the classes of a part come from `of(<ui component>)`, the classes the screen writes itself are copied from its page.tsx and component.
import type { Classes } from './build-style-reference.ts'

type Of = (component: string) => Classes
type Entry = { note: string; from: string; source: string; page: (of: Of, head: string) => string; css?: string }
const PIN = 'c666d3cf934de461faf5ebfb24717cf06ab3bbd5'
const from = (name: string) => `shadcn-ui/ui apps/v4/registry/new-york-v4/blocks/${name} (bases/base/blocks/${name} for nova and rhea: the same files but for their imports) at ${PIN}: each class string of a part from the style's ui component (every cn-* name replaced by its @apply list, merged as cn() merges), the screen's own classes as its source writes them.`

/** The pieces of a form the screens share: Card, Field, FieldLabel, Input and Button as their source writes them. */
const parts = (of: Of) => {
  const card = of('card')
  const f = of('field')
  const part = (slot: string, inner: string) => `<div data-slot="${slot}"${card.attrs(slot)} class="${card.slot(slot)}">${inner}</div>`
  const label = (htmlFor: string, words: string) => `<label data-slot="field-label" for="${htmlFor}" class="${f.merge(of('label').slot('label'), f.slot('field-label', 0))}">${words}</label>`
  const field = (inner: string) => `<div role="group" data-slot="field" data-orientation="vertical" class="${f.cva('fieldVariants', { orientation: 'vertical' })}">${inner}</div>`
  const group = (inner: string) => `<div data-slot="field-group" class="${f.slot('field-group')}">${inner}</div>`
  const input = (attrs: string) => `<input data-slot="input" ${attrs} class="${of('input').slot('input')}">`
  const button = (variant: string, type: string, words: string) => `<button data-slot="button" type="${type}" class="${of('button').variant(variant, 'default')}">${words}</button>`
  const description = (inner: string) => `<p data-slot="field-description" class="${f.merge(f.slot('field-description'), 'text-center')}">${inner}</p>`
  return { part, label, field, group, input, button, description }
}

export const login01: Entry = {
  from: from('login-01'),
  source: 'card', // the page is read from the ui components; the screen is not a ui file
  note: `login-01: the card of login-form.tsx in the middle of the page (page.tsx's \`flex min-h-svh w-full items-center justify-center p-6 md:p-10\` around \`w-full max-w-sm\`; the \`flex flex-col gap-6\` of LoginForm holds the card alone). "Forgot your password?" is an <a> at the end of the label's line.
     Children of the column: 1 the screen.`,
  page: (of, head) => {
    const p = parts(of)
    const card = p.part(
      'card',
      `
          ${p.part('card-header', `
            ${p.part('card-title', 'Login to your account')}
            ${p.part('card-description', 'Enter your email below to login to your account')}
          `)}
          ${p.part('card-content', `
            <form>
              ${p.group(
                `${p.field(`${p.label('email', 'Email')}${p.input('id="email" type="email" placeholder="m@example.com" required')}`)}${p.field(`<div class="flex items-center">${p.label('password', 'Password')}<a href="#" class="ml-auto inline-block text-sm underline-offset-4 hover:underline">Forgot your password?</a></div>${p.input('id="password" type="password" required')}`)}${p.field(`${p.button('default', 'submit', 'Login')}${p.button('outline', 'button', 'Login with Google')}${p.description('Don&apos;t have an account? <a href="#">Sign up</a>')}`)}`,
              )}
            </form>
          `)}
        `,
    )
    return `${head}
<main>
  <div class="flex flex-col">
    <div class="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div class="w-full max-w-sm">
        <div class="flex flex-col gap-6">
          ${card}
        </div>
      </div>
    </div>
  </div>
</main>
`
  },
}

export const SCREEN_PAGES: Record<string, Entry> = { 'login-01': login01 }
