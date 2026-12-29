// What a query keeps. Command: the letters in order, as cmdk's filter finds them (it also ranks and reorders by score; this keeps the written order). Combobox: the words as typed, as Base UI's.
// Base UI compares with a collator that ignores accents and punctuation: "nuxt js" finds Nuxt.js, "zur" Zürich
export const plain = (s: string) => s.normalize('NFD').replace(/[\p{M}\p{P}\s]/gu, '').toLocaleLowerCase()

export const contains = (text: string, query: string) => plain(text).includes(plain(query))

// accents and punctuation ignored here too: "zur" finds Zürich
export const inOrder = (text: string, query: string) => {
  const t = plain(text)
  let at = 0
  for (const ch of plain(query)) {
    at = t.indexOf(ch, at) + 1
    if (!at) return false
  }
  return true
}
