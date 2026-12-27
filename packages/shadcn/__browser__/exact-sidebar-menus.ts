import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { refPage } from './exact-sidebar.ts'
import { diff, probe } from './sidebar-text.ts'

// The open menus of a sidebar screen beside shadcn's own (reference/<style>/<name>-user-menu.html and -project-menu.html: a DropdownMenuContent; sidebar-10's popover: its PopoverContent), after a real click on the opener, light and dark.
// The pixel gate cannot compare a floating panel: the 6 px round it is the page behind it, which is not the same page (a menu in the kit is over the sidebar). So the panel is compared by what it is made of: its box (width, height, radius, fill, border, shadow, padding) and every text and icon in it (colour, size, weight, line height, and where it is in the panel, within 1.5 px).
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const BOX = (sel: string) => `(() => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }); const col = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data].join(','); }; const e = document.querySelector(${JSON.stringify(sel)}); const b = e.getBoundingClientRect(); const s = getComputedStyle(e); const shadow = s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^()]*\\))/).map((l) => { const m = l.trim().match(/^(.*?\\))\\s+(.*)$/); return { c: col(m[1]).split(',').map(Number), at: m[2] } }).filter((l) => l.c[3] > 0 && /[1-9]/.test(l.at)); return { shadow, w: Math.round(b.width * 2) / 2, h: Math.round(b.height * 2) / 2, radius: s.borderTopLeftRadius, bg: col(s.backgroundColor), border: s.borderTopWidth + ' ' + col(s.borderTopColor), pad: s.paddingTop + ' ' + s.paddingLeft }})()`
export function sidebarMenusSuite(style: StyleName, block: string, name: string, menus: { label: string; ref: string; opener: string; /** the reference page's element (default: a dropdown menu's content) */ refSel?: string }[]) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let page: string
  const refs: Record<string, string> = {}
  before(async () => {
    for (const m of menus) refs[m.ref] = await refPage(style, m.ref)
    const site = emptySite('Ada', look)
    site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
    const r = insertBlock(registry, block, 'default', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    site.pages[0].root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    page = compiled.html
  })
  async function open(html: string, fn: (p: Page) => Promise<void>) {
    const dir = await mkdtemp(join(tmpdir(), 'culm-menu-'))
    await writeFile(join(dir, 'p.html'), html)
    const p = await openPage(pathToFileURL(join(dir, 'p.html')).href, 1280, 900)
    try {
      await wait(400)
      await fn(p)
    } finally {
      await p.close()
      await rm(dir, { recursive: true, force: true })
    }
  }
  for (const m of menus)
    test(`${style} ${block}: the ${m.label} menu has shadcn's box, texts, icons and places (light and dark)`, { timeout: 300_000 }, async () => {
      const refSel = m.refSel ?? '[data-slot=dropdown-menu-content]'
      const want: Record<string, { box: unknown; items: unknown[] }> = {}
      await open(refs[m.ref], async (p) => {
        for (const s of ['light', 'dark'] as const) {
          await p.setScheme(s)
          await wait(400)
          want[s] = { box: await p.eval(BOX(refSel)), items: await p.eval(probe(refSel)) }
        }
      })
      const faults: string[] = []
      await open(page, async (p) => {
        const r = await p.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(m.opener)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        await p.hover(r.x, r.y)
        await p.click(r.x, r.y)
        await p.hover(1, 1)
        await wait(900)
        for (const s of ['light', 'dark'] as const) {
          await p.setScheme(s)
          await wait(400)
          const sel = '[popover]:popover-open'
          const box = await p.eval<Record<string, unknown>>(BOX(sel))
          const wantBox = want[s].box as Record<string, unknown>
          // the shadow's layers (the ring is one of them): the same geometry, and each colour within the canvas's rounding of a translucent one
          const [ws, gs] = [wantBox.shadow, box.shadow] as { c: number[]; at: string }[][]
          // layers of one geometry are one edge: rhea's dark ring is drawn as two (sidebar-screens.ts), so where the counts differ they are compared as laid over the panel's fill
          const ground = String(wantBox.bg).split(',').map(Number)
          const laid = (ls: { c: number[] }[]) => ls.reduceRight((under, { c }) => under.map((u, j) => u + ((c[j] - u) * c[3]) / 255), ground.slice(0, 3))
          const same = (at: string) => {
            const [w, g] = [ws, gs].map((ls) => ls.filter((l) => l.at === at))
            if (w.length === 1 && g.length === 1) return w[0].c.every((v, j) => Math.abs(v - g[0].c[j]) <= (j === 3 ? 2 : 14))
            return w.length > 0 && g.length > 0 && laid(w).every((v, j) => Math.abs(v - laid(g)[j]) <= 2)
          }
          if (![...ws, ...gs].every((l) => same(l.at))) faults.push(`${m.ref} ${s}: panel shadow ${JSON.stringify(gs)} for ${JSON.stringify(ws)}`)
          for (const k of Object.keys(wantBox).filter((k) => k !== 'shadow')) {
            const a = wantBox[k]
            const b = box[k]
            // a translucent colour (the dark border, 10% white) comes back from the canvas with its rgb rounded by its alpha: compare it by alpha
            // a border of 0 px (Base draws the panel's edge as a ring) has no colour to compare
            if (k === 'border' && String(a).startsWith('0px') && String(b).startsWith('0px')) continue
            const same = (x: unknown, y: unknown) => (typeof x === 'string' && /,\d{1,2}$/.test(x) ? String(x).split(',').slice(-1)[0] === String(y).split(',').slice(-1)[0] : x === y)
            if (typeof a === 'number' ? Math.abs(a - (b as number)) > 0.5 : !same(a, b)) faults.push(`${m.ref} ${s}: panel ${k} ${JSON.stringify(b)} for ${JSON.stringify(a)}`)
          }
          for (const f of diff(want[s].items as never, await p.eval(probe(sel)), { positions: true })) faults.push(`${m.ref} ${s}: ${f}`)
        }
      })
      assert.deepEqual(faults, [])
    })
}
