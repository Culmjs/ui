// The page recipes of the screens (login-01 to login-05, signup-01 to signup-05), kept apart from build-style-reference.ts so the lanes that add pages do not edit the same lines.
// build-style-reference.ts merges `SCREEN_PAGES` into `PAGES`. Types only are imported from it (no cycle at run time).
// The markup is the screen's own (apps/v4/registry/new-york-v4/blocks/<name>, or bases/base/blocks/<name> for Nova and Rhea) over the style's parts: the classes of a part come from `of(<ui component>)`, the classes the screen writes itself are copied from its page.tsx and component.
// The Base screens are the new-york-v4 files with other imports, except signup-02 (its four inputs are `bg-background`) and the icon placeholder of the logo.
import { PHOTO } from '../../shadcn/__browser__/photo.ts'
import { MARKS } from '../../shadcn/src/blocks/marks.ts'
import type { Classes, PageStyle } from './build-style-reference.ts'

type Of = (component: string) => Classes
type Entry = { note: string; from: string; source: string; page: (of: Of, head: string, style: PageStyle) => string }
const PIN = 'c666d3cf934de461faf5ebfb24717cf06ab3bbd5'
const from = (name: string) => `shadcn-ui/ui apps/v4/registry/new-york-v4/blocks/${name} (bases/base/blocks/${name} for nova and rhea) at ${PIN}: each class string of a part from the style's ui component (every cn-* name replaced by its @apply list, merged as cn() merges), the screen's own classes as its source writes them.`

const LUCIDE = 'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
const gallery = (cls: string) => `<svg ${LUCIDE} class="${cls}"><path d="M7 2h10"/><path d="M5 6h14"/><rect width="18" height="12" x="3" y="10" rx="2"/></svg>`
const mark = (name: keyof typeof MARKS) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${MARKS[name]}" fill="currentColor"/></svg>`

/** The pieces of a screen's form: Card, Field, FieldLabel, Input, Button, FieldSeparator and FieldDescription as their sources write them. */
const parts = (of: Of) => {
  const card = of('card')
  const f = of('field')
  const part = (slot: string, inner: string, extra = '') => `<div data-slot="${slot}"${card.attrs(slot)} class="${extra ? card.merge(card.slot(slot), extra) : card.slot(slot)}">${inner}</div>`
  const label = (htmlFor: string, words: string) => `<label data-slot="field-label" for="${htmlFor}" class="${f.merge(of('label').slot('label'), f.slot('field-label', 0))}">${words}</label>`
  const field = (inner: string, extra = '') => `<div role="group" data-slot="field" data-orientation="vertical" class="${extra ? f.merge(f.cva('fieldVariants', { orientation: 'vertical' }), extra) : f.cva('fieldVariants', { orientation: 'vertical' })}">${inner}</div>`
  const group = (inner: string) => `<div data-slot="field-group" class="${f.slot('field-group')}">${inner}</div>`
  const input = (attrs: string, extra = '') => `<input data-slot="input" ${attrs} class="${extra ? of('input').merge(of('input').slot('input'), extra) : of('input').slot('input')}">`
  const button = (variant: string, type: string, inner: string) => `<button data-slot="button" type="${type}" class="${of('button').variant(variant, 'default')}">${inner}</button>`
  const description = (inner: string, extra = 'text-center') => `<p data-slot="field-description" class="${f.merge(f.slot('field-description'), extra)}">${inner}</p>`
  const separator = (words: string, extra = '') =>
    `<div data-slot="field-separator" data-content="true" class="${extra ? f.merge(f.slot('field-separator'), extra) : f.slot('field-separator')}"><div data-slot="separator" role="none" data-orientation="horizontal" data-horizontal class="${f.merge(of('separator').slot('separator'), 'absolute inset-0 top-1/2')}"></div><span class="${f.slot('field-separator-content')}" data-slot="field-separator-content">${words}</span></div>`
  const email = field(`${label('email', 'Email')}${input('id="email" type="email" placeholder="m@example.com" required')}`)
  const forgot = (offset: number) => field(`<div class="flex items-center">${label('password', 'Password')}<a href="#" class="ml-auto text-sm underline-offset-${offset} hover:underline">Forgot your password?</a></div>${input('id="password" type="password" required')}`)
  const terms = description('By clicking continue, you agree to our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.', 'px-6 text-center')
  const logo = `<a href="#" class="flex items-center gap-2 font-medium"><div class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">${gallery('size-4')}</div>Acme Inc.</a>`
  const photo = (show: string) => `<div class="relative hidden bg-muted ${show}:block"><img src="${PHOTO}" alt="Image" class="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"></div>`
  const heading = (gap: number, title: string, words: string, wordsClass: string) => `<div class="flex flex-col items-center gap-${gap} text-center"><h1 class="text-2xl font-bold">${title}</h1><p class="${wordsClass}">${words}</p></div>`
  return { card, f, part, label, field, group, input, button, description, separator, email, forgot, terms, logo, photo, heading }
}
const page = (head: string, cell: string) => `${head}\n<main>\n  <div class="flex flex-col">\n    ${cell.replace(/\n\s*/g, '')}\n  </div>\n</main>\n`

export const login01: Entry = {
  note: `login-01: the card of login-form.tsx in the middle of the page (page.tsx's \`flex min-h-svh w-full items-center justify-center p-6 md:p-10\` around \`w-full max-w-sm\`; the \`flex flex-col gap-6\` of LoginForm holds the card alone). "Forgot your password?" is an <a> at the end of the label's line.
     Children of the column: 1 the screen.`,
  from: from('login-01'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    const card = p.part('card', `${p.part('card-header', `${p.part('card-title', 'Login to your account')}${p.part('card-description', 'Enter your email below to login to your account')}`)}${p.part('card-content', `<form>${p.group(`${p.email}${p.forgot(4)}${p.field(`${p.button('default', 'submit', 'Login')}${p.button('outline', 'button', 'Login with Google')}${p.description('Don&apos;t have an account? <a href="#">Sign up</a>')}`)}`)}</form>`)}`)
    return page(head, `<div class="flex min-h-svh w-full items-center justify-center p-6 md:p-10"><div class="w-full max-w-sm"><div class="flex flex-col gap-6">${card}</div></div></div>`)
  },
}

const twoColumns = (of: Of, form: string) => {
  const p = parts(of)
  return `<div class="grid min-h-svh lg:grid-cols-2"><div class="flex flex-col gap-4 p-6 md:p-10"><div class="flex justify-center gap-2 md:justify-start">${p.logo}</div><div class="flex flex-1 items-center justify-center"><div class="w-full max-w-xs">${form}</div></div></div>${p.photo('lg')}</div>`
}
export const login02: Entry = {
  note: `login-02: the two-column page (a form and a logo on one side, a picture on the other from 1024 px), the form of login-form.tsx with GitHub's mark.
     Children of the column: 1 the screen.`,
  from: from('login-02'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    const form = `<form class="flex flex-col gap-6">${p.group(`${p.heading(1, 'Login to your account', 'Enter your email below to login to your account', 'text-sm text-balance text-muted-foreground')}${p.email}${p.forgot(4)}${p.field(p.button('default', 'submit', 'Login'))}${p.separator('Or continue with')}${p.field(`${p.button('outline', 'button', `${mark('github')}Login with GitHub`)}${p.description('Don&apos;t have an account? <a href="#">Sign up</a>')}`)}`)}</form>`
    return page(head, twoColumns(of, form))
  },
}

const mutedPage = (of: Of, inner: string) => {
  void of
  return `<div class="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10"><div class="flex w-full max-w-sm flex-col gap-6"><a href="#" class="flex items-center gap-2 self-center font-medium"><div class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">${gallery('size-4')}</div>Acme Inc.</a>${inner}</div></div>`
}
export const login03: Entry = {
  note: `login-03: a muted page with a logo, a card with Apple and Google, a separator, the email and password, and the terms.
     Children of the column: 1 the screen.`,
  from: from('login-03'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    const card = p.part('card', `${p.part('card-header', `${p.part('card-title', 'Welcome back', 'text-xl')}${p.part('card-description', 'Login with your Apple or Google account')}`, 'text-center')}${p.part('card-content', `<form>${p.group(`${p.field(`${p.button('outline', 'button', `${mark('apple')}Login with Apple`)}${p.button('outline', 'button', `${mark('google')}Login with Google`)}`)}${p.separator('Or continue with', '*:data-[slot=field-separator-content]:bg-card')}${p.email}${p.forgot(4)}${p.field(`${p.button('default', 'submit', 'Login')}${p.description('Don&apos;t have an account? <a href="#">Sign up</a>')}`)}`)}</form>`)}`)
    return page(head, mutedPage(of, `<div class="flex flex-col gap-6">${card}${p.terms}</div>`))
  },
}

const splitPage = (of: Of, form: string) => {
  const p = parts(of)
  const card = p.part('card', p.part('card-content', `<form class="p-6 md:p-8">${form}</form>${p.photo('md')}`, 'grid p-0 md:grid-cols-2'), 'overflow-hidden p-0')
  return `<div class="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10"><div class="w-full max-w-sm md:max-w-4xl"><div class="flex flex-col gap-6">${card}${p.terms}</div></div></div>`
}
const icons = (p: ReturnType<typeof parts>, verb: string) => p.field(`${p.button('outline', 'button', `${mark('apple')}<span class="sr-only">${verb} with Apple</span>`)}${p.button('outline', 'button', `${mark('google')}<span class="sr-only">${verb} with Google</span>`)}${p.button('outline', 'button', `${mark('meta')}<span class="sr-only">${verb} with Meta</span>`)}`, 'grid grid-cols-3 gap-4')
export const login04: Entry = {
  note: `login-04: a muted page, a card that is a form and a picture (two columns from 768 px), three icon providers, and the terms.
     Children of the column: 1 the screen.`,
  from: from('login-04'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    return page(head, splitPage(of, p.group(`${p.heading(2, 'Welcome back', 'Login to your Acme Inc account', 'text-balance text-muted-foreground')}${p.email}${p.forgot(2)}${p.field(p.button('default', 'submit', 'Login'))}${p.separator('Or continue with', '*:data-[slot=field-separator-content]:bg-card')}${icons(p, 'Login')}${p.description('Don&apos;t have an account? <a href="#">Sign up</a>')}`)))
  },
}

const loginFive = (of: Of, prompt: string, submit: string, verb: string) => {
  const p = parts(of)
  return `<div class="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10"><div class="w-full max-w-sm"><div class="flex flex-col gap-6"><form>${p.group(`<div class="flex flex-col items-center gap-2 text-center"><a href="#" class="flex flex-col items-center gap-2 font-medium"><div class="flex size-8 items-center justify-center rounded-md">${gallery('size-6')}</div><span class="sr-only">Acme Inc.</span></a><h1 class="text-xl font-bold">Welcome to Acme Inc.</h1>${p.description(prompt, '')}</div>${p.email}${p.field(p.button('default', 'submit', submit))}${p.separator('Or')}${p.field(`${p.button('outline', 'button', `${mark('apple')}${verb} with Apple`)}${p.button('outline', 'button', `${mark('google')}${verb} with Google`)}`, 'grid gap-4 sm:grid-cols-2')}`)}</form>${p.terms}</div></div></div>`
}
export const login05: Entry = {
  note: `login-05: the page with a logo, an email, Login, Or, Apple and Google (two columns from 640 px), and the terms.
     Children of the column: 1 the screen.`,
  from: from('login-05'),
  source: 'card',
  page: (of, head) => page(head, loginFive(of, 'Don&apos;t have an account? <a href="#">Sign up</a>', 'Login', 'Continue')),
}

const named = (p: ReturnType<typeof parts>, fill: string) =>
  `${p.field(`${p.label('name', 'Full Name')}${p.input('id="name" type="text" placeholder="John Doe" required', fill)}`)}${p.field(`${p.label('email', 'Email')}${p.input('id="email" type="email" placeholder="m@example.com" required', fill)}${p.description('We&apos;ll use this to contact you. We will not share your email with anyone else.', '')}`)}${p.field(`${p.label('password', 'Password')}${p.input('id="password" type="password" required', fill)}${p.description('Must be at least 8 characters long.', '')}`)}${p.field(`${p.label('confirm-password', 'Confirm Password')}${p.input('id="confirm-password" type="password" required', fill)}${p.description('Please confirm your password.', '')}`)}`
export const signup01: Entry = {
  note: `signup-01: the card of signup-form.tsx in the middle of the page: a name, an email, a password and its confirmation, each with its description, Create Account, Google and Sign in.
     Children of the column: 1 the screen.`,
  from: from('signup-01'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    const card = p.part('card', `${p.part('card-header', `${p.part('card-title', 'Create an account')}${p.part('card-description', 'Enter your information below to create your account')}`)}${p.part('card-content', `<form>${p.group(`${named(p, '')}${p.group(p.field(`${p.button('default', 'submit', 'Create Account')}${p.button('outline', 'button', 'Sign up with Google')}${p.description('Already have an account? <a href="#">Sign in</a>', 'px-6 text-center')}`))}`)}</form>`)}`)
    return page(head, `<div class="flex min-h-svh w-full items-center justify-center p-6 md:p-10"><div class="w-full max-w-sm">${card}</div></div>`)
  },
}
export const signup02: Entry = {
  note: `signup-02: the two-column page with the sign-up form and GitHub's mark. The Base file (Nova and Rhea) draws its four inputs \`bg-background\`; new-york-v4's does not.
     Children of the column: 1 the screen.`,
  from: from('signup-02'),
  source: 'card',
  page: (of, head, style) => {
    const p = parts(of)
    const fill = style === 'new-york' ? '' : 'bg-background'
    const form = `<form class="flex flex-col gap-6">${p.group(`${p.heading(1, 'Create your account', 'Fill in the form below to create your account', 'text-sm text-balance text-muted-foreground')}${named(p, fill)}${p.field(p.button('default', 'submit', 'Create Account'))}${p.separator('Or continue with')}${p.field(`${p.button('outline', 'button', `${mark('github')}Sign up with GitHub`)}${p.description('Already have an account? <a href="#">Sign in</a>', 'px-6 text-center')}`)}`)}</form>`
    return page(head, twoColumns(of, form))
  },
}
const passwords = (p: ReturnType<typeof parts>) => p.field(`${p.field(`${p.field(`${p.label('password', 'Password')}${p.input('id="password" type="password" required')}`)}${p.field(`${p.label('confirm-password', 'Confirm Password')}${p.input('id="confirm-password" type="password" required')}`)}`, 'grid grid-cols-2 gap-4')}${p.description('Must be at least 8 characters long.', '')}`)
export const signup03: Entry = {
  note: `signup-03: a muted page with a logo, a card with a name, an email, a password and its confirmation side by side, and the terms.
     Children of the column: 1 the screen.`,
  from: from('signup-03'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    const card = p.part('card', `${p.part('card-header', `${p.part('card-title', 'Create your account', 'text-xl')}${p.part('card-description', 'Enter your email below to create your account')}`, 'text-center')}${p.part('card-content', `<form>${p.group(`${p.field(`${p.label('name', 'Full Name')}${p.input('id="name" type="text" placeholder="John Doe" required')}`)}${p.email}${passwords(p)}${p.field(`${p.button('default', 'submit', 'Create Account')}${p.description('Already have an account? <a href="#">Sign in</a>')}`)}`)}</form>`)}`)
    return page(head, mutedPage(of, `<div class="flex flex-col gap-6">${card}${p.terms}</div>`))
  },
}
export const signup04: Entry = {
  note: `signup-04: a muted page, a card that is the sign-up form and a picture (two columns from 768 px), three icon providers, and the terms.
     Children of the column: 1 the screen.`,
  from: from('signup-04'),
  source: 'card',
  page: (of, head) => {
    const p = parts(of)
    const email = p.field(`${p.label('email', 'Email')}${p.input('id="email" type="email" placeholder="m@example.com" required')}${p.description('We&apos;ll use this to contact you. We will not share your email with anyone else.', '')}`)
    return page(head, splitPage(of, p.group(`${p.heading(2, 'Create your account', 'Enter your email below to create your account', 'text-sm text-balance text-muted-foreground')}${email}${passwords(p)}${p.field(p.button('default', 'submit', 'Create Account'))}${p.separator('Or continue with', '*:data-[slot=field-separator-content]:bg-card')}${icons(p, 'Sign up')}${p.description('Already have an account? <a href="#">Sign in</a>')}`)))
  },
}
export const signup05: Entry = {
  note: `signup-05: the page with a logo, an email, Create Account, Or, Apple and Google (two columns from 640 px), and the terms.
     Children of the column: 1 the screen.`,
  from: from('signup-05'),
  source: 'card',
  page: (of, head) => page(head, loginFive(of, 'Already have an account? <a href="#">Sign in</a>', 'Create Account', 'Continue')),
}

export const SCREEN_PAGES: Record<string, Entry> = { 'login-01': login01, 'login-02': login02, 'login-03': login03, 'login-04': login04, 'login-05': login05, 'signup-01': signup01, 'signup-02': signup02, 'signup-03': signup03, 'signup-04': signup04, 'signup-05': signup05 }
