import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from '../gate/build-style-reference.ts'
import { CHAT_PAGES, EXTRAS } from '../gate/chat-pages.ts'

// The pages of attachment, bubble and message in Nova and Rhea are the New York pages' markup with the style's classes (gate/restyle.ts). Two things must hold for each:
// the markup is the New York page's with the class attributes taken out, and what a part gets beyond its component's classes is what the New York page's examples pass and nothing else.
const src = process.env.SHADCN_SRC && process.env.TAILWIND_MERGE_DIR ? process.env.SHADCN_SRC : undefined
const REF = new URL('../gate/reference/', import.meta.url)
const body = (html: string) => html.replace(/^<!--[\s\S]*?-->\n/, '').replace(/ class="[^"]*"/g, '')

/** The classes the examples pass to a part (`w-full`, `w-64`): read from the New York pages, so a New York class that leaked into the extras (an own `min-w-0` it left behind) would show here. */
const PASSED: Record<string, Record<string, string[]>> = {
  attachment: { attachment: ['w-full'] },
  'attachment-sizes': { attachment: ['w-full'] },
  'attachment-vertical': {},
  'attachment-trigger': { attachment: ['w-full'] },
  'attachment-group': { 'attachment-group': ['w-full'], attachment: ['w-64'] },
  bubble: {},
  'bubble-link': {},
  'bubble-reactions': {},
  'bubble-group': {},
  message: {},
  'message-more': {},
}

test('every page of CHAT_PAGES has its passed classes pinned', () => {
  assert.deepEqual(Object.keys(CHAT_PAGES).sort(), Object.keys(PASSED).sort())
})
for (const style of ['nova', 'rhea'] as const)
  for (const page of Object.keys(PASSED))
    test(`${style} ${page}: the markup is the New York page's, and the parts are passed only ${JSON.stringify(PASSED[page])}`, { skip: src ? false : 'SHADCN_SRC or TAILWIND_MERGE_DIR is not set' }, async () => {
      const { html } = await build(style, page, { src: src! })
      assert.equal(body(html), body(readFileSync(new URL(`shadcn/${page}.html`, REF), 'utf8')))
      assert.deepEqual(EXTRAS[page], PASSED[page])
    })
