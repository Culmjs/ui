import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildReference, openPage, type Page } from '../src/index.ts'

// The generated reference pages of nova and rhea, measured in Chrome.
// Nova: the numbers the live site draws (https://ui.shadcn.com/docs/components/base/button and .../card, computed styles read on 2026-12-17; the page shows Nova).
// Rhea: the numbers its style css gives (registry/styles/style-rhea.css); the site's own pages that show Rhea were not read.
const REF = new URL('../gate/reference/', import.meta.url)
const pageOf = (style: string, component: string) => buildReference(readFileSync(new URL(`shadcn-${style}/${component}.html`, REF), 'utf8'), readFileSync(new URL(`shadcn-${style}/theme.css`, REF), 'utf8'))

async function measure<T>(html: string, run: (page: Page) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'culm-style-ref-'))
  await writeFile(join(dir, 'index.html'), html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 1280, 900)
  try {
    return await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const read = (page: Page, selector: string, props: string[]) =>
  page.eval<Record<string, string>>(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); const cs = getComputedStyle(e); return Object.fromEntries(${JSON.stringify(props)}.map((p) => [p, cs[p]])) })()`)
const nth = (n: number) => `main > div > :nth-child(${n})`
const BUTTON = ['height', 'width', 'paddingLeft', 'borderTopLeftRadius', 'fontSize', 'columnGap', 'borderTopWidth']

// variants are children 1-6 at size default; sizes are children 7-14 (default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg)
const button = {
  nova: {
    default: { height: '32px', paddingLeft: '10px', borderTopLeftRadius: '10px', fontSize: '14px', columnGap: '6px', borderTopWidth: '1px' },
    xs: { height: '24px', paddingLeft: '8px', borderTopLeftRadius: '8px', fontSize: '12px', columnGap: '4px', borderTopWidth: '1px' },
    sm: { height: '28px', paddingLeft: '10px', borderTopLeftRadius: '8px', fontSize: '12.8px', columnGap: '4px', borderTopWidth: '1px' },
    lg: { height: '36px', paddingLeft: '10px', borderTopLeftRadius: '10px', fontSize: '14px', columnGap: '6px', borderTopWidth: '1px' },
  },
  rhea: {
    default: { height: '32px', paddingLeft: '12px', borderTopLeftRadius: '18px', fontSize: '14px', columnGap: '6px', borderTopWidth: '1px' },
    xs: { height: '24px', paddingLeft: '10px', borderTopLeftRadius: '18px', fontSize: '12px', columnGap: '4px', borderTopWidth: '1px' },
    sm: { height: '28px', paddingLeft: '12px', borderTopLeftRadius: '18px', fontSize: '14px', columnGap: '4px', borderTopWidth: '1px' },
    lg: { height: '36px', paddingLeft: '16px', borderTopLeftRadius: '18px', fontSize: '14px', columnGap: '6px', borderTopWidth: '1px' },
  },
} as const
const SIZE_CHILD = { default: 7, xs: 8, sm: 9, lg: 10 }

for (const style of ['nova', 'rhea'] as const) {
  test(`${style} button page: height, padding, radius, type size, gap and border of four sizes`, { timeout: 120_000 }, async () => {
    const html = await pageOf(style, 'button')
    await measure(html, async (page) => {
      for (const [size, want] of Object.entries(button[style])) {
        const got = await read(page, nth(SIZE_CHILD[size as keyof typeof SIZE_CHILD]), BUTTON)
        for (const [k, v] of Object.entries(want)) assert.equal(got[k], v, `${style} ${size} ${k}`)
      }
      // the four icon sizes are squares of 32, 24, 28 and 36
      for (const [child, n] of [[11, 32], [12, 24], [13, 28], [14, 36]] as const) {
        const got = await read(page, nth(child), ['width', 'height'])
        assert.deepEqual(got, { width: `${n}px`, height: `${n}px` }, `${style} icon child ${child}`)
      }
    })
  })
}

// the card: nova is the live page's numbers (default size, with a footer), rhea the style css's
const CARD = {
  nova: {
    card: { paddingTop: '16px', paddingBottom: '0px', paddingLeft: '0px', rowGap: '16px', borderTopLeftRadius: '14px', borderTopWidth: '0px', fontSize: '14px', lineHeight: '20px' },
    ring: /\/ 0\.1\) 0px 0px 0px 1px/,
    header: { paddingLeft: '16px', paddingRight: '16px', rowGap: '4px' },
    title: { fontSize: '16px', fontWeight: '500', lineHeight: '22px' },
    description: { fontSize: '14px', lineHeight: '20px' },
    content: { paddingLeft: '16px', paddingRight: '16px' },
    footer: { paddingTop: '16px', paddingBottom: '16px', paddingLeft: '16px', borderTopWidth: '1px', borderBottomLeftRadius: '14px' },
  },
  rhea: {
    card: { paddingTop: '20px', paddingBottom: '20px', paddingLeft: '0px', rowGap: '20px', borderTopLeftRadius: '24px', borderTopWidth: '0px', fontSize: '14px', lineHeight: '20px' },
    ring: /0px 0px 0px 1px/,
    header: { paddingLeft: '20px', paddingRight: '20px', rowGap: '6px' },
    title: { fontSize: '16px', fontWeight: '500', lineHeight: '24px' },
    description: { fontSize: '14px', lineHeight: '20px' },
    content: { paddingLeft: '20px', paddingRight: '20px' },
    footer: { paddingTop: '0px', paddingBottom: '0px', paddingLeft: '20px', borderTopWidth: '0px', borderBottomLeftRadius: '24px' },
  },
} as const

for (const style of ['nova', 'rhea'] as const) {
  test(`${style} card page: padding, gap, radius, ring, type and the footer`, { timeout: 120_000 }, async () => {
    const html = await pageOf(style, 'card')
    await measure(html, async (page) => {
      const want = CARD[style]
      const first = nth(1)
      const check = async (sel: string, w: Record<string, string>, what: string) => {
        const got = await read(page, sel, Object.keys(w))
        for (const [k, v] of Object.entries(w)) assert.equal(got[k], v, `${style} card ${what} ${k}`)
      }
      await check(first, want.card, 'card')
      assert.match((await read(page, first, ['boxShadow'])).boxShadow, want.ring, `${style} card ring`)
      await check(`${first} [data-slot=card-header]`, want.header, 'header')
      await check(`${first} [data-slot=card-title]`, want.title, 'title')
      await check(`${first} [data-slot=card-description]`, want.description, 'description')
      await check(`${first} [data-slot=card-content]`, want.content, 'content')
      await check(`${first} [data-slot=card-footer]`, want.footer, 'footer')
    })
  })
}
